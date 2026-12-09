// rifornimento-order-id — recupera il N° ORDINE INTERNO Messaggerie a partire
// dal BatchID restituito da /ordini/order (invio ordini di rifornimento).
// Separata da rpn-sync per non toccare la funzione in produzione.
// Endpoint Messaggerie: GET www.messaggerielibri.it/Umbraco/Api/ReservationApi/GetOrderId?batchId=
// richiede l'header anti-forgery RequestVerificationToken (senza → sempre 400).
// Verificato 2026-09-24: batchId 6375024 → 7466963 = N_ORDINE_INTERNO in Consultazione ordini.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MELI_AUTH_BASE = "https://auth.messaggerielibri.it";
const MELI_WWW_BASE = "https://www.messaggerielibri.it";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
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
  if (!location) throw new Error(`MELI login: ACCEDI senza redirect (status ${res.status})`);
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
  if (res.status !== 302) throw new Error(`MELI login: credenziali rifiutate (status ${res.status})`);
  location = res.headers.get("location");
  if (!location) throw new Error("MELI login: nessun redirect dopo credenziali");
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
  if (!formActionMatch) throw new Error(`MELI login: form callback OIDC non trovato (status ${res.status})`);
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
  return jar;
}

type Sess = { jar: CookieJar; antiforgery: string; ts: number };
const SESSION_TTL_MS = 15 * 60_000;
const _sessions = new Map<string, Sess>();
const _inFlight = new Map<string, Promise<Sess>>();

async function newSession(accountId: string): Promise<Sess> {
  const { data, error } = await adminClient().from("rifornimento_accounts").select("username, password").eq("id", accountId).maybeSingle();
  if (error) throw new Error("Errore lettura rifornimento_accounts: " + error.message);
  if (!data) throw new Error(`Sotto-utenza rifornimento "${accountId}" non trovata`);
  const jar = await meliLoginToJar(data.username, data.password);
  const homeRes = await fetch(MELI_WWW_BASE, { headers: { Cookie: jar.header() } });
  jar.applyResponse(homeRes);
  const homeHtml = await homeRes.text();
  const tokenMatch = homeHtml.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  if (!tokenMatch || !homeHtml.includes("Disconnetti")) throw new Error("MELI login: home page non autenticata");
  return { jar, antiforgery: tokenMatch[1], ts: Date.now() };
}

async function getSession(accountId: string, forceNew = false): Promise<Sess> {
  const cached = _sessions.get(accountId);
  if (!forceNew && cached && Date.now() - cached.ts < SESSION_TTL_MS) return cached;
  const inflight = _inFlight.get(accountId);
  if (inflight) return inflight;
  const p = newSession(accountId)
    .then((s) => { _sessions.set(accountId, s); return s; })
    .finally(() => _inFlight.delete(accountId));
  _inFlight.set(accountId, p);
  return p;
}

async function getOrderId(accountId: string, batchId: number): Promise<string | null> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const s = await getSession(accountId, attempt > 1);
    const res = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/ReservationApi/GetOrderId?batchId=${batchId}`, {
      headers: { Cookie: s.jar.header(), Accept: "application/json, text/plain, */*", RequestVerificationToken: s.antiforgery },
    });
    const text = (await res.text()).trim().replace(/^"|"$/g, "");
    if (res.ok) return text && /^[A-Za-z0-9]+$/.test(text) && text !== "0" ? text : null;
    // 400/401/403 con sessione in cache: probabilmente scaduta → un nuovo login e riprova
    if (attempt === 1 && (res.status === 400 || res.status === 401 || res.status === 403)) {
      _sessions.delete(accountId);
      continue;
    }
    throw new Error(`GetOrderId batch ${batchId}: status ${res.status} ${text.slice(0, 150)}`);
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const user = await requireUser(req);
    const { data: cred } = await adminClient().from("rpn_credentials").select("role").eq("user_id", user.id).maybeSingle();
    if (cred?.role !== "amministratore") return jsonResponse({ error: "FORBIDDEN" }, 403);
    const body = await req.json().catch(() => ({}));
    const items: Array<{ account: string; batchId: number }> = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return jsonResponse({ error: "items (array di {account, batchId}) è obbligatorio" }, 400);
    if (items.length > 200) return jsonResponse({ error: "massimo 200 batch per chiamata" }, 400);
    const results: Array<{ account: string; batchId: number; orderNumber: string | null; error?: string }> = new Array(items.length);
    let idx = 0;
    async function worker() {
      while (idx < items.length) {
        const i = idx++;
        const it = items[i];
        const batchId = Number(it?.batchId);
        if (!it?.account || !Number.isFinite(batchId)) { results[i] = { account: it?.account, batchId, orderNumber: null, error: "dati mancanti" }; continue; }
        try {
          results[i] = { account: it.account, batchId, orderNumber: await getOrderId(it.account, batchId) };
        } catch (e) {
          results[i] = { account: it.account, batchId, orderNumber: null, error: e instanceof Error ? e.message : String(e) };
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, items.length) }, worker));
    return jsonResponse({ results });
  } catch (e) {
    return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
