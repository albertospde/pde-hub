import { createClient } from "jsr:@supabase/supabase-js@2";

// ============================================================
// rpn-terne-sync v1 — terne Agente/Editore/Libreria tra RPN (pannello admin Django) e Supabase
//   GET  /rpn-terne-sync/test    -> verifica login al pannello admin RPN
//   GET  /rpn-terne-sync/export  -> scarica l'export completo delle terne (xlsx) da RPN
//   POST /rpn-terne-sync/upload  -> carica un file terne su RPN (SOVRASCRIVE tutte le terne RPN)
// Il parsing dell'xlsx e il riallineamento di agente_cliente_editore avvengono nel browser
// (GiroManager) tramite le RPC terne_sync_*: l'xlsx sviluppa ~66MB di XML, troppo per la CPU di una edge function.
// Solo amministratori (user_profiles.ruolo = admin oppure rpn_credentials.role = amministratore).
// ============================================================

const RPN_BASE = "https://pde-rpn.feltrinelli.it";
const ADMIN_PREFERITO = "SIMOLA.A";

const SECTIGO_OV_R36_INTERMEDIATE_PEM = `-----BEGIN CERTIFICATE-----
MIIGTDCCBDSgAwIBAgIQLBo8dulD3d3/GRsxiQrtcTANBgkqhkiG9w0BAQwFADBf
MQswCQYDVQQGEwJHQjEYMBYGA1UEChMPU2VjdGlnbyBMaW1pdGVkMTYwNAYDVQQD
Ey1TZWN0aWdvIFB1YmxpYyBTZXJ2ZXIgQXV0aGVudGljYXRpb24gUm9vdCBSNDYw
HhcNMjEwMzIyMDAwMDAwWhcNMzYwMzIxMjM1OTU5WjBgMQswCQYDVQQGEwJHQjEY
MBYGA1UEChMPU2VjdGlnbyBMaW1pdGVkMTcwNQYDVQQDEy5TZWN0aWdvIFB1Ymxp
YyBTZXJ2ZXIgQXV0aGVudGljYXRpb24gQ0EgT1YgUjM2MIIBojANBgkqhkiG9w0B
AQEFAAOCAY8AMIIBigKCAYEApkMtJ3R06jo0fceI0M52B7K+TyMeGcv2BQ5AVc3j
lYt76TvHIu/nNe22W/RJXX9rWUD/2GE6GF5x0V4bsY7K3IeJ8E7+KzG/TGboySfD
u+F52jqQBbY62ofhYjMeiAbLI02+FqwHeM8uIrUtcX8b2RCxF358TB0NHVccAXZc
FYgZndZCeXxjuca7pJJ20LLUnXtgXcjAE1vY4WvbReW0W6mkeZyNGdmpTcFs5Y+s
yy6LtE5Zocji9J9NlNnReox2RWVyEXpA1ChZ4gqN+ZpVSIQ0HBorVFbBKyhdZyEX
gZgNSNtBRwxqwIzJePJhYd4ZUhO1vk+/uP3nwDk0p95q/j7naXNCSvESnrHPypaB
WRK066nKfPRPi9m9kIOhMdYfS8giFRTcdgL24Ycilj7ecAK9Trh0VbjwouJ4WH+x
bt47u68ZFCD/ac55I0DNHkCpaPruj6e9Rmr7K46wZDAYXuEAqB7tGG/jd6JAA+H2
O44CV98NRsU213f1kScIZntNAgMBAAGjggGBMIIBfTAfBgNVHSMEGDAWgBRWc1hk
lfmSGrASKgRieaFAFYghSTAdBgNVHQ4EFgQU42Z0u3BojSxdTg6mSo+bNyKcgpIw
DgYDVR0PAQH/BAQDAgGGMBIGA1UdEwEB/wQIMAYBAf8CAQAwHQYDVR0lBBYwFAYI
KwYBBQUHAwEGCCsGAQUFBwMCMBsGA1UdIAQUMBIwBgYEVR0gADAIBgZngQwBAgIw
VAYDVR0fBE0wSzBJoEegRYZDaHR0cDovL2NybC5zZWN0aWdvLmNvbS9TZWN0aWdv
UHVibGljU2VydmVyQXV0aGVudGljYXRpb25Sb290UjQ2LmNybDCBhAYIKwYBBQUH
AQEEeDB2ME8GCCsGAQUFBzAChkNodHRwOi8vY3J0LnNlY3RpZ28uY29tL1NlY3Rp
Z29QdWJsaWNTZXJ2ZXJBdXRoZW50aWNhdGlvblJvb3RSNDYucDdjMCMGCCsGAQUF
BzABhhdodHRwOi8vb2NzcC5zZWN0aWdvLmNvbTANBgkqhkiG9w0BAQwFAAOCAgEA
BZXWDHWC3cubb/e1I1kzi8lPFiK/ZUoH09ufmVOrc5ObYH/XKkWUexSPqRkwKFKr
7r8OuG+p7VNB8rifX6uopqKAgsvZtZsq7iAFw04To6vNcxeBt1Eush3cQ4b8nbQR
MQLChgEAqwhuXp9P48T4QEBSksYav7+aFjNySsLYlPzNqVM3RNwvBdvp6vgDtGwc
xlKQZVuuNVIaoYyls8swhxDeSHKpRdxRauTLZ+pl+wGvy0pnrLEJGSz9mOEmfbod
e/XopR2NGqaHJ6bIjyxPu6UtyQGI26En7UAEozACrHz06Nx2jTAY9E6NeB6XuobE
wLK025ZRmvglcURG1BrV24tGHHTgxCe8M3oGlpUSMTKQ2dkgljZVYt+gKdFtWELZ
MuRdi+X3XsrR8LFz+aLUiDRfQqhmw3RxjIyVKvvu9UPYY1nsvxYmFnUSeM+2q1z/
iPUry+xDY9MC6+IhleKT094VKdFVp7LXH42+wvU+17lRolQ2mK2N/nBLVBwaIhib
QXw4VYKwB86Bc6eS6iqsc94KEgD/U4VsjmgfhK+Xp4NM+VYzTTa3QeV3p8xOM0cw
q1p8oZFA+OBcz3FYWpDIe5j0NWKlw9hXsTyPY/HeZUV59akskSOSRSmDfe8wJDPX
58uB9/7lud0G3x0pxQAcffP0ayKavNwDTw4UfJ34cEw=
-----END CERTIFICATE-----`;

let _client: Deno.HttpClient | null = null;
function httpClient(): Deno.HttpClient {
  if (!_client) _client = Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] });
  return _client;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "content-disposition, x-rpn-account",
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
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}

async function isAdmin(userId: string): Promise<boolean> {
  const admin = adminClient();
  const [{ data: up }, { data: rc }] = await Promise.all([
    admin.from("user_profiles").select("ruolo").eq("id", userId).maybeSingle(),
    admin.from("rpn_credentials").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  return String(up?.ruolo ?? "").toLowerCase() === "admin" || rc?.role === "amministratore";
}

// Credenziali per il pannello admin: prima quelle dell'utente stesso (se amministratore RPN), poi SIMOLA.A.
async function candidateCredentials(userId: string): Promise<{ username: string; password: string }[]> {
  const admin = adminClient();
  const out: { username: string; password: string }[] = [];
  const { data: own } = await admin.from("rpn_credentials").select("rpn_username, rpn_password, role").eq("user_id", userId).maybeSingle();
  if (own?.role === "amministratore" && own.rpn_username && own.rpn_password) out.push({ username: own.rpn_username, password: own.rpn_password });
  const { data: pref } = await admin.from("rpn_credentials").select("rpn_username, rpn_password").eq("rpn_username", ADMIN_PREFERITO).maybeSingle();
  if (pref?.rpn_username && pref.rpn_password && !out.some((c) => c.username === pref.rpn_username)) out.push({ username: pref.rpn_username, password: pref.rpn_password });
  return out;
}

class CookieJar {
  private cookies = new Map<string, string>();
  apply(res: Response) {
    const h = res.headers as unknown as { getSetCookie?: () => string[] };
    for (const sc of (typeof h.getSetCookie === "function" ? h.getSetCookie() : [])) {
      const pair = sc.split(";")[0];
      const i = pair.indexOf("=");
      if (i > 0) this.cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  }
  get(name: string) { return this.cookies.get(name); }
  header() { return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; "); }
}

function rpnFetch(jar: CookieJar, path: string, init: RequestInit = {}) {
  return fetch(`${RPN_BASE}${path}`, {
    redirect: "manual",
    ...init,
    headers: { Cookie: jar.header(), ...(init.headers || {}) },
    client: httpClient(),
  } as RequestInit);
}

function csrfFromHtml(html: string): string | null {
  const m = html.match(/name=["']csrfmiddlewaretoken["'][^>]*value=["']([^"']+)["']/) || html.match(/value=["']([^"']+)["'][^>]*name=["']csrfmiddlewaretoken["']/);
  return m ? m[1] : null;
}

function htmlText(s: string) { return s.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim(); }

async function djangoLogin(username: string, password: string): Promise<CookieJar> {
  const jar = new CookieJar();
  const loginPath = "/admin/login/?next=/admin/";
  let res = await rpnFetch(jar, loginPath);
  jar.apply(res);
  const html = await res.text();
  const token = csrfFromHtml(html);
  if (!token) throw new Error(`Pannello RPN: token CSRF non trovato nella pagina di login (status ${res.status})`);
  res = await rpnFetch(jar, loginPath, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: `${RPN_BASE}${loginPath}`, Origin: RPN_BASE },
    body: new URLSearchParams({ csrfmiddlewaretoken: token, username, password, next: "/admin/" }),
  });
  jar.apply(res);
  if (res.status !== 302 || !jar.get("sessionid")) {
    const body = await res.text().catch(() => "");
    const err = body.match(/class="errornote"[^>]*>([\s\S]*?)<\/p>/);
    throw new Error(`Login pannello RPN rifiutato per ${username} (status ${res.status})${err ? ": " + htmlText(err[1]) : ""}`);
  }
  await res.body?.cancel();
  return jar;
}

async function loginAny(userId: string): Promise<{ jar: CookieJar; account: string }> {
  const creds = await candidateCredentials(userId);
  if (!creds.length) throw new Error("Nessuna credenziale RPN amministratore disponibile");
  const errs: string[] = [];
  for (const c of creds) {
    try { return { jar: await djangoLogin(c.username, c.password), account: c.username }; }
    catch (e) { errs.push(e instanceof Error ? e.message : String(e)); }
  }
  throw new Error(errs.join(" | "));
}

async function readMessages(jar: CookieJar, location: string | null): Promise<{ success: string[]; errors: string[] }> {
  if (!location) return { success: [], errors: [] };
  const path = location.startsWith("http") ? new URL(location).pathname + new URL(location).search : location;
  const res = await rpnFetch(jar, path);
  jar.apply(res);
  const html = await res.text();
  const success: string[] = [], errors: string[] = [];
  for (const m of html.matchAll(/<li class="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g)) {
    if (!/success|info|warning|error/.test(m[1])) continue;
    (/error/.test(m[1]) ? errors : success).push(htmlText(m[2]));
  }
  return { success, errors };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const user = await requireUser(req);
    if (!(await isAdmin(user.id))) return jsonResponse({ error: "FORBIDDEN", message: "Funzione riservata agli amministratori" }, 403);
    const route = new URL(req.url).pathname.replace(/^\/rpn-terne-sync\/?/, "").split("/").filter(Boolean)[0] || "";

    if (route === "test" && req.method === "GET") {
      const { account } = await loginAny(user.id);
      return jsonResponse({ ok: true, account });
    }

    if (route === "export" && req.method === "GET") {
      const { jar, account } = await loginAny(user.id);
      const res = await rpnFetch(jar, "/admin/terne/agentassociation/export-all/");
      const ct = res.headers.get("content-type") || "";
      if (res.status !== 200 || !ct.includes("spreadsheet")) {
        const t = await res.text().catch(() => "");
        throw new Error(`Export terne RPN fallito (status ${res.status}, ${ct}): ${htmlText(t).slice(0, 200)}`);
      }
      return new Response(res.body, {
        status: 200,
        headers: { ...CORS_HEADERS, "Content-Type": ct, "Content-Disposition": 'attachment; filename="terne_rpn.xlsx"', "x-rpn-account": account },
      });
    }

    if (route === "upload" && req.method === "POST") {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File) || !file.size) return jsonResponse({ error: "File mancante (campo 'file')" }, 400);
      if (!/\.xlsx$/i.test(file.name)) return jsonResponse({ error: "Il file deve essere .xlsx" }, 400);
      const { jar, account } = await loginAny(user.id);
      const addPath = "/admin/terne/agentassociation/add/";
      let res = await rpnFetch(jar, addPath);
      jar.apply(res);
      const token = csrfFromHtml(await res.text());
      if (!token) throw new Error(`Pagina di caricamento terne non accessibile (status ${res.status})`);
      const out = new FormData();
      out.append("csrfmiddlewaretoken", token);
      out.append("carica", file, file.name);
      out.append("_save", "Save");
      const t0 = Date.now();
      res = await rpnFetch(jar, addPath, { method: "POST", headers: { Referer: `${RPN_BASE}${addPath}`, Origin: RPN_BASE }, body: out });
      jar.apply(res);
      const ms = Date.now() - t0;
      console.log(`[UPLOAD TERNE] account=${account} user=${user.id} file=${file.name} bytes=${file.size} status=${res.status} ms=${ms}`);
      if (res.status === 302) {
        const msgs = await readMessages(jar, res.headers.get("location"));
        if (msgs.errors.length) return jsonResponse({ ok: false, account, error: msgs.errors.join(" | "), messages: msgs }, 422);
        return jsonResponse({ ok: true, account, ms, messages: msgs });
      }
      const html = await res.text().catch(() => "");
      const errs = [...html.matchAll(/class="(?:errornote|errorlist[^"]*)"[^>]*>([\s\S]*?)<\/(?:p|ul)>/g)].map((m) => htmlText(m[1])).filter(Boolean);
      return jsonResponse({ ok: false, account, error: errs.join(" | ") || `RPN ha risposto ${res.status} senza conferma`, ms }, 422);
    }

    return jsonResponse({ error: "Rotta non trovata" }, 404);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("rpn-terne-sync errore:", msg);
    return jsonResponse({ error: msg }, 500);
  }
});
