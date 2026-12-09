// Edge function "ou-titoli" (BookUp → Ordini Urgenti + Consultazione titoli) — v2.
// Separata da rpn-sync. Ricerca titoli Messaggerie per titolo/autore/EAN con le
// utenze condivise pde / pde_service (funziona anche per gli agenti) e restituisce
// per ogni titolo: anagrafica, disponibilità (magazzini 11+21), stato articolo,
// stato vendita e risposta editore.
// v2: modalità { eans: [...] } → solo stati (vendita/articolo/risposta editore)
// per una lista di EAN, senza disponibilità (usata da Consultazione titoli).
import { createClient } from "jsr:@supabase/supabase-js@2";

const MELI_API_BASE = "https://api.messaggerielibri.it";
const MELI_AUTH_BASE = "https://auth.messaggerielibri.it";
const MELI_WWW_BASE = "https://www.messaggerielibri.it";
const ACCOUNT_IDS = ["pde", "pde_service"];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}
function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}
async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Header Authorization mancante");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}
function decodeHtmlEntities(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

class CookieJar {
  private cookies = new Map<string, string>();
  applyResponse(res: Response) {
    const anyHeaders = res.headers as unknown as { getSetCookie?: () => string[] };
    const setCookies = typeof anyHeaders.getSetCookie === "function" ? anyHeaders.getSetCookie() : [];
    for (const sc of setCookies) {
      const pair = sc.split(";")[0];
      const idx = pair.indexOf("=");
      if (idx > -1) {
        const name = pair.slice(0, idx).trim();
        const value = pair.slice(idx + 1).trim();
        if (name) this.cookies.set(name, value);
      }
    }
  }
  header(): string {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

// Login MELI (stessa procedura di condizioni-librai / rpn-sync)
async function meliLoginToJar(username: string, password: string): Promise<CookieJar> {
  const jar = new CookieJar();
  let res = await fetch(MELI_WWW_BASE, { headers: { Cookie: jar.header() } });
  jar.applyResponse(res);
  const homeAnonHtml = await res.text();
  const homeTokenMatch = homeAnonHtml.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  const ufprtMatch = homeAnonHtml.match(/name="ufprt"[^>]*value="([^"]+)"/);
  if (!homeTokenMatch) throw new Error("MELI login: token anti-forgery non trovato nella home page anonima");
  const accediForm = new FormData();
  accediForm.append("__RequestVerificationToken", homeTokenMatch[1]);
  if (ufprtMatch) accediForm.append("ufprt", ufprtMatch[1]);
  res = await fetch(MELI_WWW_BASE, { method: "POST", headers: { Cookie: jar.header() }, body: accediForm, redirect: "manual" });
  jar.applyResponse(res);
  let location = res.headers.get("location");
  if (!location) throw new Error(`MELI login: il pulsante ACCEDI non ha restituito un redirect (status ${res.status})`);
  if (location.startsWith("/")) location = MELI_AUTH_BASE + location;
  res = await fetch(location, { headers: { Cookie: jar.header() } });
  jar.applyResponse(res);
  const html = await res.text();
  const tokenMatch = html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  const returnUrlMatch = html.match(/name="ReturnUrl"[^>]*value="([^"]*)"/);
  if (!tokenMatch) throw new Error("MELI login: token anti-forgery non trovato nella pagina di login");
  const returnUrl = returnUrlMatch ? decodeHtmlEntities(returnUrlMatch[1]) : new URL(location).searchParams.get("ReturnUrl") || "";
  const loginBody = new URLSearchParams({ Username: username, Password: password, ReturnUrl: returnUrl, __RequestVerificationToken: tokenMatch[1] });
  res = await fetch(`${MELI_AUTH_BASE}/Account/Login`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() }, body: loginBody, redirect: "manual" });
  jar.applyResponse(res);
  if (res.status !== 302) throw new Error(`MELI login: credenziali rifiutate o pagina cambiata (status ${res.status})`);
  location = res.headers.get("location");
  if (!location) throw new Error("MELI login: nessun redirect dopo l'invio delle credenziali");
  if (location.startsWith("/")) location = MELI_AUTH_BASE + location;
  res = await fetch(location, { headers: { Cookie: jar.header() }, redirect: "manual" });
  jar.applyResponse(res);
  let callbackHops = 0;
  while ((res.status === 302 || res.status === 301) && callbackHops < 5) {
    let next = res.headers.get("location");
    if (!next) break;
    if (next.startsWith("/")) next = MELI_AUTH_BASE + next;
    res = await fetch(next, { headers: { Cookie: jar.header() }, redirect: "manual" });
    jar.applyResponse(res);
    callbackHops++;
  }
  const callbackHtml = await res.text();
  const formActionMatch = callbackHtml.match(/<form[^>]*action=["']([^"']+)["']/i);
  if (!formActionMatch) throw new Error(`MELI login: form di callback OIDC non trovato (status ${res.status})`);
  const formAction = decodeHtmlEntities(formActionMatch[1]);
  const hiddenInputs: Record<string, string> = {};
  const inputRegex = /<input[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = inputRegex.exec(callbackHtml))) {
    const tag = m[0];
    if (!/type=["']hidden["']/i.test(tag)) continue;
    const nameM = tag.match(/name=["']([^"']+)["']/i);
    const valueM = tag.match(/value=["']([^"']*)["']/i);
    if (nameM) hiddenInputs[nameM[1]] = valueM ? decodeHtmlEntities(valueM[1]) : "";
  }
  res = await fetch(formAction, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() }, body: new URLSearchParams(hiddenInputs), redirect: "manual" });
  jar.applyResponse(res);
  let hops = 0;
  while ((res.status === 302 || res.status === 301) && hops < 5) {
    let next = res.headers.get("location");
    if (!next) break;
    if (next.startsWith("/")) next = MELI_WWW_BASE + next;
    res = await fetch(next, { headers: { Cookie: jar.header() }, redirect: "manual" });
    jar.applyResponse(res);
    hops++;
  }
  await res.text().catch(() => "");
  if (!jar.header()) throw new Error("MELI login: nessun cookie di sessione ottenuto");
  return jar;
}
async function meliLoginSession(username: string, password: string): Promise<{ jar: CookieJar; antiforgery: string }> {
  const jar = await meliLoginToJar(username, password);
  const homeRes = await fetch(MELI_WWW_BASE, { headers: { Cookie: jar.header() } });
  jar.applyResponse(homeRes);
  const homeHtml = await homeRes.text();
  const tokenMatch = homeHtml.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  if (!tokenMatch || !homeHtml.includes("Disconnetti")) throw new Error(`MELI login: home page non autenticata (status ${homeRes.status})`);
  return { jar, antiforgery: tokenMatch[1] };
}
async function meliGetScopedToken(jar: CookieJar, antiforgery: string, scope: string): Promise<string> {
  const tokenRes = await fetch(`${MELI_WWW_BASE}/umbraco/identity/token/GetToken?scope=${encodeURIComponent(scope)}`, {
    headers: { Cookie: jar.header(), RequestVerificationToken: antiforgery, Accept: "application/json" },
  });
  jar.applyResponse(tokenRes);
  const tokenText = await tokenRes.text();
  if (!tokenRes.ok) throw new Error(`MELI GetToken (scope ${scope}) fallito (status ${tokenRes.status}): ${tokenText.slice(0, 300)}`);
  const tokenData = JSON.parse(tokenText);
  if (!tokenData.access_token) throw new Error(`MELI GetToken (scope ${scope}): risposta senza access_token`);
  return tokenData.access_token;
}
function decodeJwtExpMs(token: string): number | null {
  try { const p = JSON.parse(atob(token.split(".")[1])); return p.exp ? p.exp * 1000 : null; } catch (_e) { return null; }
}

// Token titoli per utenza, in cache finché valido
const _tok = new Map<string, { token: string; exp: number }>();
const _inFlight = new Map<string, Promise<string>>();
async function titleToken(acc: string): Promise<string> {
  const c = _tok.get(acc);
  if (c && c.exp - 60_000 > Date.now()) return c.token;
  const f = _inFlight.get(acc);
  if (f) return f;
  const p = (async () => {
    const { data, error } = await adminClient().from("rifornimento_accounts").select("username, password").eq("id", acc).maybeSingle();
    if (error || !data) throw new Error(`Utenza Messaggerie "${acc}" non trovata`);
    const s = await meliLoginSession(data.username, data.password);
    const token = await meliGetScopedToken(s.jar, s.antiforgery, "title_api_scope");
    _tok.set(acc, { token, exp: decodeJwtExpMs(token) ?? Date.now() + 5 * 60_000 });
    return token;
  })();
  _inFlight.set(acc, p);
  try { return await p; } finally { _inFlight.delete(acc); }
}
async function meliGet(acc: string, path: string): Promise<any> {
  let tok = await titleToken(acc);
  let r = await fetch(`${MELI_API_BASE}${path}`, { headers: { Authorization: `Bearer ${tok}` } });
  if (r.status === 401 || r.status === 403) {
    _tok.delete(acc);
    tok = await titleToken(acc);
    r = await fetch(`${MELI_API_BASE}${path}`, { headers: { Authorization: `Bearer ${tok}` } });
  }
  if (!r.ok) throw new Error(`MELI ${path.split("?")[0]} ${r.status}`);
  return r.json().catch(() => ({}));
}

const desc = (v: any): string => (v == null ? "" : typeof v === "object" ? String(v.description ?? v.descrizione ?? v.code ?? "") : String(v));
// "Risposta editore": Messaggerie non la espone con un nome fisso nelle varie versioni API.
// Cerchiamo un campo il cui nome parli di risposta/editore (anche annidato di un livello).
function rispostaEditore(t: any): string {
  const re = /(publisher.?(response|answer|reply)|(response|answer|reply).?publisher|risposta|editorresponse|vendor.?(response|answer))/i;
  for (const [k, v] of Object.entries(t || {})) {
    if (re.test(k)) { const d = desc(v); if (d) return d; }
  }
  for (const [k, v] of Object.entries(t || {})) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) {
        if (re.test(k2) || (re.test(k) && /desc/i.test(k2))) { const d = desc(v2); if (d) return d; }
      }
    }
  }
  return "";
}
function mapTitle(t: any) {
  return {
    ean: String(t.ean ?? ""),
    title: t.title ?? t.bibliographicTitle ?? "",
    author: t.author ?? t.bibliographicAuthor ?? "",
    publisher: desc(t.publisher) || desc(t.vendor),
    vendorCode: typeof t.vendor === "object" ? String(t.vendor?.code ?? "") : "",
    vendor: desc(t.vendor),
    series: desc(t.editorialSeries),
    price: t.price ?? null,
    launchDate: t.launchDate ?? "",
    articleStatus: desc(t.articleStatus),
    articleStatusCode: String(t.articleStatus?.code ?? ""),
    saleStatus: desc(t.articleSaleStatus),
    saleStatusCode: String(t.articleSaleStatus?.code ?? ""),
    publisherResponse: rispostaEditore(t),
  };
}
async function availability(acc: string, ean: string): Promise<number | null> {
  try {
    const d = await meliGet(acc, `/titoli/Title/${encodeURIComponent(ean)}/availability`);
    const rows = Array.isArray(d) ? d : (d.rows ?? d.availability ?? []);
    if (!rows.length) return 0;
    const norm = (v: unknown) => String(v ?? "").trim().replace(/^0+(?=\d)/, "");
    const disp = (r: any) => (Number(r.unrestrictedUseStockQuantity) || 0) - (Number(r.committedQuantity) || 0) - (Number(r.bookedQuantity) || 0);
    const m = rows.filter((r: any) => ["11", "21"].includes(norm(r.plant?.code ?? r.plant?.description)));
    return (m.length ? m : rows).reduce((s: number, r: any) => s + disp(r), 0);
  } catch (_e) { return null; }
}

let _loggedKeys = false;
async function cerca(query: string, limit: number) {
  const q = query.trim();
  let titles: any[] = [];
  let acc = ACCOUNT_IDS[0];
  for (const a of ACCOUNT_IDS) {
    try {
      const d = await meliGet(a, `/titoli/title?search=${encodeURIComponent(q)}&pageIndex=1`);
      titles = Array.isArray(d?.titles) ? d.titles : [];
      acc = a;
      if (titles.length) break;
    } catch (_e) { /* utenza successiva */ }
  }
  if (!_loggedKeys && titles[0]) { _loggedKeys = true; console.log("[ou-titoli] chiavi titolo MELI:", JSON.stringify(titles[0]).slice(0, 1500)); }
  // Ricerca per EAN: prima il match esatto
  if (/^\d{13}$/.test(q)) titles.sort((a, b) => (String(b.ean) === q ? 1 : 0) - (String(a.ean) === q ? 1 : 0));
  const mapped = titles.slice(0, limit).map(mapTitle);
  const disp = await Promise.all(mapped.map((t) => (t.ean ? availability(acc, t.ean) : Promise.resolve(null))));
  return mapped.map((t, i) => ({ ...t, availability: disp[i] }));
}

// v2: solo stati per una lista di EAN (niente disponibilità, concorrenza limitata)
let _loggedNonStd = false;
async function statiPerEan(eans: string[]) {
  const out: Record<string, unknown> = {};
  let i = 0;
  async function worker() {
    while (i < eans.length) {
      const ean = eans[i++];
      for (const a of ACCOUNT_IDS) {
        try {
          const d = await meliGet(a, `/titoli/title?search=${encodeURIComponent(ean)}&pageIndex=1`);
          const list = Array.isArray(d?.titles) ? d.titles : [];
          const t = list.find((x: any) => String(x.ean) === ean);
          if (!t) continue;
          const m = mapTitle(t);
          if (!_loggedNonStd && (m.articleStatusCode !== "1" || m.saleStatusCode !== "1")) {
            _loggedNonStd = true;
            console.log("[ou-titoli] titolo con stato non standard:", JSON.stringify(t).slice(0, 2000));
          }
          out[ean] = {
            saleStatus: m.saleStatus, saleStatusCode: m.saleStatusCode,
            articleStatus: m.articleStatus, articleStatusCode: m.articleStatusCode,
            publisherResponse: m.publisherResponse,
          };
          break;
        } catch (_e) { /* utenza successiva */ }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, eans.length) }, worker));
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    await requireUser(req);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    if (Array.isArray(body.eans)) {
      const eans = [...new Set(body.eans.map((e: unknown) => String(e ?? "").trim()).filter((e: string) => /^\d{10,13}$/.test(e)))].slice(0, 60) as string[];
      return jsonResponse({ stati: await statiPerEan(eans) });
    }
    const url = new URL(req.url);
    const query = String(body.query ?? url.searchParams.get("query") ?? "").trim();
    const limit = Math.min(Number(body.limit ?? url.searchParams.get("limit") ?? 12) || 12, 25);
    if (query.length < 3) return jsonResponse({ error: "Scrivi almeno 3 caratteri" }, 400);
    return jsonResponse({ titles: await cerca(query, limit) });
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
