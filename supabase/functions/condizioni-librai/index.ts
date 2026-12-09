// Edge function "condizioni-librai" (BookUp → Condizioni librai) — v3.
// Separata da rpn-sync. In UNA richiesta: per ogni editore (anagrafica
// ranking_editori) sceglie un titolo Messaggerie in stato 1-1 del suo codice
// fornitore (ricerca nativa search=&vendor=<cod>&articleStatus=1&articleSaleStatus=1,
// su entrambe le utenze pde / pde_service), lo tiene in cache 7 giorni
// (condizioni_librai_campioni_cache) e calcola sconto/pagamento del cliente
// con SalesConditions, un solo login per utenza. I titoli campione non
// vengono restituiti al client.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MELI_API_BASE = "https://api.messaggerielibri.it";
const MELI_AUTH_BASE = "https://auth.messaggerielibri.it";
const MELI_WWW_BASE = "https://www.messaggerielibri.it";
const RIFORNIMENTO_ACCOUNT_IDS = ["pde", "pde_service"];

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

async function getRole(userId: string): Promise<string | null> {
  const { data } = await adminClient().from("rpn_credentials").select("role").eq("user_id", userId).maybeSingle();
  return data?.role ?? null;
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

async function meliLoginToJar(username: string, password: string): Promise<CookieJar> {
  const jar = new CookieJar();
  const meliFetchRaw = (u: string, init: RequestInit = {}) => fetch(u, init);
  let res = await meliFetchRaw(MELI_WWW_BASE, { headers: { Cookie: jar.header() } });
  jar.applyResponse(res);
  const homeAnonHtml = await res.text();
  const homeTokenMatch = homeAnonHtml.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  const ufprtMatch = homeAnonHtml.match(/name="ufprt"[^>]*value="([^"]+)"/);
  if (!homeTokenMatch) throw new Error("MELI login: token anti-forgery non trovato nella home page anonima");
  const accediForm = new FormData();
  accediForm.append("__RequestVerificationToken", homeTokenMatch[1]);
  if (ufprtMatch) accediForm.append("ufprt", ufprtMatch[1]);
  res = await meliFetchRaw(MELI_WWW_BASE, { method: "POST", headers: { Cookie: jar.header() }, body: accediForm, redirect: "manual" });
  jar.applyResponse(res);
  let location = res.headers.get("location");
  if (!location) throw new Error(`MELI login: il pulsante ACCEDI non ha restituito un redirect (status ${res.status})`);
  if (location.startsWith("/")) location = MELI_AUTH_BASE + location;
  res = await meliFetchRaw(location, { headers: { Cookie: jar.header() } });
  jar.applyResponse(res);
  const html = await res.text();
  const tokenMatch = html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  const returnUrlMatch = html.match(/name="ReturnUrl"[^>]*value="([^"]*)"/);
  if (!tokenMatch) throw new Error("MELI login: token anti-forgery non trovato nella pagina di login");
  const returnUrl = returnUrlMatch ? decodeHtmlEntities(returnUrlMatch[1]) : new URL(location).searchParams.get("ReturnUrl") || "";
  const loginBody = new URLSearchParams({ Username: username, Password: password, ReturnUrl: returnUrl, __RequestVerificationToken: tokenMatch[1] });
  res = await meliFetchRaw(`${MELI_AUTH_BASE}/Account/Login`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() }, body: loginBody, redirect: "manual" });
  jar.applyResponse(res);
  if (res.status !== 302) throw new Error(`MELI login: credenziali rifiutate o pagina cambiata (status ${res.status})`);
  location = res.headers.get("location");
  if (!location) throw new Error("MELI login: nessun redirect dopo l'invio delle credenziali");
  if (location.startsWith("/")) location = MELI_AUTH_BASE + location;
  res = await meliFetchRaw(location, { headers: { Cookie: jar.header() }, redirect: "manual" });
  jar.applyResponse(res);
  let callbackHops = 0;
  while ((res.status === 302 || res.status === 301) && callbackHops < 5) {
    let next = res.headers.get("location");
    if (!next) break;
    if (next.startsWith("/")) next = MELI_AUTH_BASE + next;
    res = await meliFetchRaw(next, { headers: { Cookie: jar.header() }, redirect: "manual" });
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
  res = await meliFetchRaw(formAction, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() }, body: new URLSearchParams(hiddenInputs), redirect: "manual" });
  jar.applyResponse(res);
  let hops = 0;
  while ((res.status === 302 || res.status === 301) && hops < 5) {
    let next = res.headers.get("location");
    if (!next) break;
    if (next.startsWith("/")) next = MELI_WWW_BASE + next;
    res = await meliFetchRaw(next, { headers: { Cookie: jar.header() }, redirect: "manual" });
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

async function getRifornimentoAccount(accountId: string): Promise<{ username: string; password: string }> {
  const { data, error } = await adminClient().from("rifornimento_accounts").select("username, password").eq("id", accountId).maybeSingle();
  if (error) throw new Error("Errore lettura rifornimento_accounts: " + error.message);
  if (!data) throw new Error(`Sotto-utenza rifornimento "${accountId}" non trovata`);
  return data;
}

function padCustomerCode(code: string): string {
  return code.replace(/\D/g, "").padStart(10, "0");
}

type RifSession = { jar: CookieJar; antiforgery: string; orderToken: string; tokenExpiresAt: number };
const _rifSessionCache = new Map<string, RifSession>();
const _rifSessionInFlight = new Map<string, Promise<RifSession>>();

function decodeJwtExpMs(token: string): number | null {
  try { const p = JSON.parse(atob(token.split(".")[1])); return p.exp ? p.exp * 1000 : null; } catch (_e) { return null; }
}

async function getRifSession(accountId: string): Promise<RifSession> {
  const cached = _rifSessionCache.get(accountId);
  if (cached && cached.tokenExpiresAt - 60_000 > Date.now()) return cached;
  const inFlight = _rifSessionInFlight.get(accountId);
  if (inFlight) return inFlight;
  const promise = (async () => {
    const acct = await getRifornimentoAccount(accountId);
    const { jar, antiforgery } = await meliLoginSession(acct.username, acct.password);
    const orderToken = await meliGetScopedToken(jar, antiforgery, "order_api_scope");
    const session: RifSession = { jar, antiforgery, orderToken, tokenExpiresAt: decodeJwtExpMs(orderToken) ?? (Date.now() + 5 * 60_000) };
    _rifSessionCache.set(accountId, session);
    return session;
  })();
  _rifSessionInFlight.set(accountId, promise);
  try { return await promise; } finally { _rifSessionInFlight.delete(accountId); }
}

function invalidateRifSession(accountId: string) { _rifSessionCache.delete(accountId); }

// SalesConditions: max 100 EAN per chiamata; se qualche EAN non è di competenza
// dell'utenza risponde 400 con gli indici (Eans[i]): li togliamo e riproviamo.
async function salesConditionsRaw(accountId: string, customerCode: string, eans: string[]) {
  const send = async (session: RifSession) => {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 45_000);
    try {
      const r = await fetch(`${MELI_API_BASE}/ordini/SalesConditions`, {
        method: "POST", signal: ctl.signal,
        headers: { Authorization: `Bearer ${session.orderToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ customerCode: padCustomerCode(customerCode), documentType: "restock", eans }),
      });
      const text = await r.text();
      let parsed: any = null;
      try { parsed = JSON.parse(text); } catch (_e) { /* non JSON */ }
      return { status: r.status, parsed, text };
    } finally { clearTimeout(to); }
  };
  let session = await getRifSession(accountId);
  let res = await send(session);
  if (res.status === 401 || res.status === 403) { invalidateRifSession(accountId); session = await getRifSession(accountId); res = await send(session); }
  return res;
}

async function condizioniBulk(accountId: string, customerCode: string, eans: string[]): Promise<Record<string, any>> {
  const out: Record<string, any> = {};
  for (let i = 0; i < eans.length; i += 100) {
    let batch = eans.slice(i, i + 100);
    for (let attempt = 0; attempt < 3 && batch.length; attempt++) {
      const r = await salesConditionsRaw(accountId, customerCode, batch);
      if (r.status === 200 && Array.isArray(r.parsed)) { for (const c of r.parsed) if (c?.ean) out[String(c.ean)] = c; break; }
      if (r.status === 400 && Array.isArray(r.parsed)) {
        const bad = new Set<number>();
        for (const e of r.parsed) { const m = String(e?.propertyName ?? "").match(/^Eans\[(\d+)\]$/); if (m) bad.add(Number(m[1])); }
        if (!bad.size) throw new Error(`SalesConditions 400: ${r.text.slice(0, 200)}`);
        batch = batch.filter((_e, idx) => !bad.has(idx));
        continue;
      }
      throw new Error(`SalesConditions ${r.status}: ${r.text.slice(0, 200)}`);
    }
  }
  return out;
}

// ---------- Titoli campione in stato 1-1 (cache su Supabase) ----------
type Editore = { editore_nome: string; codice_editore: string | null; eans: string[] };
type Campione = { ean: string; account: string };
const CACHE_OK_DAYS = 7;       // campione valido: ricontrollato dopo 7 giorni
const CACHE_MISS_HOURS = 24;   // nessun campione trovato: si riprova dopo 24 ore

const _titleTok = new Map<string, { token: string; exp: number }>();
async function titleToken(acc: string): Promise<string> {
  const c = _titleTok.get(acc);
  if (c && c.exp - 60_000 > Date.now()) return c.token;
  const s = await getRifSession(acc);
  const token = await meliGetScopedToken(s.jar, s.antiforgery, "title_api_scope");
  _titleTok.set(acc, { token, exp: decodeJwtExpMs(token) ?? Date.now() + 5 * 60_000 });
  return token;
}

async function searchTitles(acc: string, query: string): Promise<any[]> {
  const tok = await titleToken(acc);
  const r = await fetch(`${MELI_API_BASE}/titoli/title?${query}&pageIndex=1`, { headers: { Authorization: `Bearer ${tok}` } });
  if (r.status === 401 || r.status === 403) { _titleTok.delete(acc); return []; }
  const d = await r.json().catch(() => ({}));
  return Array.isArray(d?.titles) ? d.titles : [];
}

// Titolo in stato 1-1, vendibile (no IVA Z, prezzo > 0, no materiale promozionale).
function titoloOk(t: any): boolean {
  if (!t?.ean) return false;
  if (String(t.articleStatus?.code) !== "1" || String(t.articleSaleStatus?.code) !== "1") return false;
  if (t.vat?.code === "Z") return false;
  if (!t.price || Number(t.price) <= 0) return false;
  const sc = String(t.editorialSeries?.code ?? "").toUpperCase();
  const sd = String(t.editorialSeries?.description ?? "").toUpperCase();
  if (sc === "MATPUB" || sd.includes("PROMOZIONALE") || sd.includes("PUBBLICITARIO")) return false;
  return true;
}

async function trovaCampione(ed: Editore): Promise<Campione | null> {
  const codice = String(ed.codice_editore ?? "").trim();
  if (codice) {
    for (const acc of RIFORNIMENTO_ACCOUNT_IDS) {
      const titles = await searchTitles(acc, `search=&vendor=${encodeURIComponent(codice)}&articleStatus=1&articleSaleStatus=1`);
      const hit = titles.find(titoloOk);
      if (hit) return { ean: String(hit.ean), account: acc };
    }
  }
  // Ripiego: titoli dell'editore in GiroManager, verificati per EAN (stato 1-1).
  for (const ean of (ed.eans || []).slice(0, 4)) {
    for (const acc of RIFORNIMENTO_ACCOUNT_IDS) {
      const titles = await searchTitles(acc, `search=${encodeURIComponent(ean)}`);
      const hit = titles.find((t) => String(t.ean) === String(ean) && titoloOk(t));
      if (hit) return { ean: String(hit.ean), account: acc };
    }
  }
  return null;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

async function caricaEditori(): Promise<Editore[]> {
  const { data, error } = await adminClient().rpc("get_condizioni_librai_campioni");
  if (error) throw new Error("Lettura editori: " + error.message);
  return (data || []).map((r: any) => ({ editore_nome: r.editore_nome, codice_editore: r.codice_editore, eans: r.eans || [] }));
}

// editore_nome → { ean, account } (solo titoli 1-1), aggiornando la cache dove serve.
async function ensureCampioni(editori: Editore[]): Promise<Map<string, Campione>> {
  const admin = adminClient();
  const { data: cache } = await admin.from("condizioni_librai_campioni_cache").select("editore_nome, ean, account, checked_at");
  const byNome = new Map<string, any>((cache || []).map((r: any) => [r.editore_nome, r]));
  const now = Date.now();
  const daFare = editori.filter((ed) => {
    const c = byNome.get(ed.editore_nome);
    if (!c) return true;
    const age = now - new Date(c.checked_at).getTime();
    return c.ean ? age > CACHE_OK_DAYS * 86_400_000 : age > CACHE_MISS_HOURS * 3_600_000;
  });
  if (daFare.length) {
    const trovati = await mapLimit(daFare, 6, async (ed) => { try { return { ed, c: await trovaCampione(ed) }; } catch (_e) { return { ed, c: undefined }; } });
    const upsert = trovati.filter((x) => x.c !== undefined).map((x) => ({
      editore_nome: x.ed.editore_nome, codice_editore: x.ed.codice_editore,
      ean: x.c ? x.c.ean : null, account: x.c ? x.c.account : null, checked_at: new Date().toISOString(),
    }));
    if (upsert.length) await admin.from("condizioni_librai_campioni_cache").upsert(upsert);
    for (const u of upsert) byNome.set(u.editore_nome, u);
  }
  const out = new Map<string, Campione>();
  for (const ed of editori) {
    const c = byNome.get(ed.editore_nome);
    if (c?.ean) out.set(ed.editore_nome, { ean: c.ean, account: c.account || RIFORNIMENTO_ACCOUNT_IDS[0] });
  }
  return out;
}

async function condizioniPerCliente(customerCode: string) {
  const editori = await caricaEditori();
  const campioni = await ensureCampioni(editori);
  const perAcc = new Map<string, Set<string>>();
  for (const c of campioni.values()) {
    if (!perAcc.has(c.account)) perAcc.set(c.account, new Set());
    perAcc.get(c.account)!.add(c.ean);
  }
  const errors: string[] = [];
  const found: Record<string, any> = {};
  const parti = await Promise.all([...perAcc.entries()].map(async ([acc, set]) => {
    try { return await condizioniBulk(acc, customerCode, [...set]); }
    catch (e) { errors.push(`${acc}: ${e instanceof Error ? e.message : String(e)}`); return {}; }
  }));
  for (const m of parti) Object.assign(found, m);
  const results: Record<string, { sconto: number | null; pagamento: string | null }> = {};
  for (const [nome, c] of campioni) {
    const x = found[c.ean];
    if (x) results[nome] = { sconto: x.occasionalDiscountPercentage ?? null, pagamento: x.termsOfPaymentCode ?? null };
  }
  return { editori: editori.map((e) => e.editore_nome), results, errors };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const user = await requireUser(req);
    if (req.method !== "POST") return jsonResponse({ error: "Metodo non supportato" }, 405);
    if ((await getRole(user.id)) !== "amministratore") return jsonResponse({ error: "FORBIDDEN" }, 403);
    const body = await req.json().catch(() => ({}));
    const customerCode = String(body.customerCode ?? "");
    if (!customerCode) return jsonResponse({ error: "customerCode è obbligatorio" }, 400);
    return jsonResponse(await condizioniPerCliente(customerCode));
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
