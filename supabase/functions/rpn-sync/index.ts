import { createClient } from "jsr:@supabase/supabase-js@2";

const RPN_API_BASE = "https://pde-rpn.feltrinelli.it/api";
const MELI_API_BASE = "https://api.messaggerielibri.it";
const MELI_AUTH_BASE = "https://auth.messaggerielibri.it";
const MELI_WWW_BASE = "https://www.messaggerielibri.it";
const MELI_POC_BASE = "https://poc.messaggerielibri.it";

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

let _rpnHttpClient: Deno.HttpClient | null = null;
function rpnHttpClient(): Deno.HttpClient {
  if (!_rpnHttpClient) {
    _rpnHttpClient = Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] });
  }
  return _rpnHttpClient;
}

function rpnRawFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${RPN_API_BASE}${path}`, { ...init, client: rpnHttpClient() } as RequestInit);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function adminClient() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, serviceKey);
}

async function rpnLoginWithCredentials(username: string, password: string): Promise<{ access: string; refresh: string | null }> {
  const res = await rpnRawFetch(`/account/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Login RPN fallito (${res.status}): ${text}`);
  }
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  const refresh = data.refresh ?? data.refreshToken ?? null;
  if (!access) throw new Error("Login RPN: risposta senza campo access/token riconoscibile: " + JSON.stringify(data));
  return { access, refresh };
}

async function rpnRefresh(refreshToken: string): Promise<{ access: string; refresh: string | null }> {
  const res = await rpnRawFetch(`/account/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Refresh RPN fallito (${res.status}): ${text}`);
  }
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  const refresh = data.refresh ?? data.refreshToken ?? refreshToken;
  if (!access) throw new Error("Refresh RPN: risposta senza campo access riconoscibile: " + JSON.stringify(data));
  return { access, refresh };
}

function decodeRpnRole(accessToken: string): string | null {
  try {
    const payload = JSON.parse(atob(accessToken.split(".")[1]));
    return payload?.user?.role ?? null;
  } catch (_e) {
    return null;
  }
}

async function getStoredCredentials(userId: string) {
  const admin = adminClient();
  const { data, error } = await admin
    .from("rpn_credentials")
    .select("access_token, refresh_token, expires_at, role, rpn_username, rpn_password, refreshing_until, login_backoff_until")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Errore lettura rpn_credentials: " + error.message);
  return data;
}

async function storeCredentials(userId: string, username: string | null, access: string, refresh: string | null, password?: string) {
  const admin = adminClient();
  let expiresAt: string | null = null;
  try {
    const payload = JSON.parse(atob(access.split(".")[1]));
    if (payload.exp) expiresAt = new Date(payload.exp * 1000).toISOString();
  } catch (_e) { /* ignore */ }
  const row: Record<string, unknown> = {
    user_id: userId,
    access_token: access,
    refresh_token: refresh,
    expires_at: expiresAt,
    role: decodeRpnRole(access),
    refreshing_until: null,
    login_backoff_until: null,
    updated_at: new Date().toISOString(),
  };
  if (username) row.rpn_username = username;
  if (password) row.rpn_password = password;
  await admin.from("rpn_credentials").upsert(row);
}

async function clearCredentials(userId: string) {
  const admin = adminClient();
  await admin.from("rpn_credentials").delete().eq("user_id", userId);
}

async function tryAcquireRefreshLock(userId: string): Promise<boolean> {
  const admin = adminClient();
  const until = new Date(Date.now() + 20_000).toISOString();
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("rpn_credentials")
    .update({ refreshing_until: until })
    .eq("user_id", userId)
    .or(`refreshing_until.is.null,refreshing_until.lt.${nowIso}`)
    .select("user_id");
  if (error) throw new Error("Errore acquisizione lock rpn_credentials: " + error.message);
  return !!(data && data.length);
}

async function waitForFreshToken(userId: string, previousAccessToken: string | null, maxWaitMs = 12_000): Promise<string | null> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise((r) => setTimeout(r, 500));
    const stored = await getStoredCredentials(userId);
    if (!stored) return null;
    const stillLocked = stored.refreshing_until && new Date(stored.refreshing_until).getTime() > Date.now();
    const gotNewToken = stored.access_token && stored.access_token !== previousAccessToken;
    if (gotNewToken) return stored.access_token as string;
    if (!stillLocked) return null;
  }
  return null;
}

const _rpnTokenInFlight = new Map<string, Promise<string>>();

async function getRpnTokenForUser(userId: string): Promise<string> {
  const existing = _rpnTokenInFlight.get(userId);
  if (existing) return existing;

  const promise = getRpnTokenForUserUncached(userId).finally(() => {
    _rpnTokenInFlight.delete(userId);
  });
  _rpnTokenInFlight.set(userId, promise);
  return promise;
}

async function getRpnTokenForUserUncached(userId: string): Promise<string> {
  const stored = await getStoredCredentials(userId);
  if (!stored) {
    throw new Error("RPN_NOT_CONNECTED");
  }
  const row = stored as any;
  const expiresSoon = !stored.access_token || (stored.expires_at && new Date(stored.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return stored.access_token;

  if (row.login_backoff_until && new Date(row.login_backoff_until).getTime() > Date.now()) {
    throw new Error("RPN_NOT_CONNECTED");
  }

  const gotLock = await tryAcquireRefreshLock(userId);
  if (!gotLock) {
    const fresh = await waitForFreshToken(userId, row.access_token ?? null);
    if (fresh) return fresh;
    await tryAcquireRefreshLock(userId);
  }

  try {
    if (row.refresh_token) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const { access, refresh } = await rpnRefresh(row.refresh_token);
          await storeCredentials(userId, null, access, refresh);
          return access;
        } catch (e) {
          console.error(`RPN refresh tentativo ${attempt}/2 fallito per user ${userId}:`, e instanceof Error ? e.message : String(e));
          if (attempt < 2) await new Promise((r) => setTimeout(r, 400));
        }
      }
    }

    if (row.rpn_username && row.rpn_password) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const { access, refresh } = await rpnLoginWithCredentials(row.rpn_username, row.rpn_password);
          await storeCredentials(userId, row.rpn_username, access, refresh, row.rpn_password);
          return access;
        } catch (e) {
          console.error(`RPN re-login automatico tentativo ${attempt}/2 fallito per user ${userId}:`, e instanceof Error ? e.message : String(e));
          if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
        }
      }
      await setLoginBackoff(userId);
      throw new Error("RPN_NOT_CONNECTED");
    }

    await setLoginBackoff(userId);
    throw new Error("RPN_NOT_CONNECTED");
  } finally {
    const admin = adminClient();
    await admin.from("rpn_credentials").update({ refreshing_until: null }).eq("user_id", userId);
  }
}

async function setLoginBackoff(userId: string, ms = 5 * 60_000) {
  const admin = adminClient();
  const until = new Date(Date.now() + ms).toISOString();
  await admin.from("rpn_credentials").update({ login_backoff_until: until }).eq("user_id", userId);
}

async function rpnFetchAsUser(userId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getRpnTokenForUser(userId);
  return rpnRawFetch(path, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
  });
}

function extractPageItems(data: any): any[] {
  if (Array.isArray(data)) return data;
  return data.results ?? data.set ?? data.data ?? [];
}

async function rpnFetchAllPagesAsUser(userId: string, path: string): Promise<unknown[]> {
  const token = await getRpnTokenForUser(userId);
  let url: string | null = `${RPN_API_BASE}${path}`;
  const all: unknown[] = [];
  let guard = 0;
  while (url && guard < 100) {
    guard++;
    const res: Response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      client: rpnHttpClient(),
    } as RequestInit);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Errore RPN (${res.status}) su ${url}: ${text}`);
    }
    const data = await res.json();
    all.push(...extractPageItems(data));
    url = Array.isArray(data) ? null : (data.next || null);
  }
  return all;
}

async function rpnFetchAllClienti(userId: string): Promise<any[]> {
  const token = await getRpnTokenForUser(userId);
  const fetchPage = async (page: number) => {
    const res = await fetch(`${RPN_API_BASE}/clienti/?page=${page}`, {
      headers: { Authorization: `Bearer ${token}` },
      client: rpnHttpClient(),
    } as RequestInit);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Errore RPN (${res.status}) su /clienti/?page=${page}: ${text}`);
    }
    return res.json();
  };

  const first = await fetchPage(1);
  const results: any[] = Array.isArray(first.results) ? first.results.slice() : [];
  const pageSize = results.length || 50;
  const totalPages = Math.max(1, Math.ceil((first.count ?? results.length) / pageSize));

  const CONCURRENCY = 8;
  const remaining: number[] = [];
  for (let p = 2; p <= totalPages; p++) remaining.push(p);
  for (let i = 0; i < remaining.length; i += CONCURRENCY) {
    const batch = remaining.slice(i, i + CONCURRENCY);
    const pages = await Promise.all(batch.map((p) => fetchPage(p).catch(() => ({ results: [] }))));
    for (const pg of pages) if (Array.isArray(pg.results)) results.push(...pg.results);
  }
  return results;
}

function rowMatchesClient(row: any, libreriaCode: string): boolean {
  const candidates = [
    row.clientCode, row.libraryCode, row.codiceCliente, row.clienteCode, row.code, row.cliente_code,
    row.cliente?.code, row.cliente?.codice, row.libreria?.code,
  ];
  return candidates.some((c) => c !== undefined && c !== null && String(c) === String(libreriaCode));
}

async function rpnFetchPagesUntilClientMatch(userId: string, path: string, libreriaCode: string, maxPages = 60): Promise<unknown[]> {
  const token = await getRpnTokenForUser(userId);
  let url: string | null = `${RPN_API_BASE}${path}`;
  let guard = 0;
  while (url && guard < maxPages) {
    guard++;
    const res: Response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      client: rpnHttpClient(),
    } as RequestInit);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Errore RPN (${res.status}) su ${url}: ${text}`);
    }
    const data = await res.json();
    const pageResults = extractPageItems(data);
    const found = pageResults.filter((r: any) => rowMatchesClient(r, libreriaCode));
    if (found.length) return found;
    url = Array.isArray(data) ? null : (data.next || null);
  }
  return [];
}

async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Header Authorization mancante");

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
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

let _lastLoginDiag: { finalStatus: number; finalUrl: string; hops: number; loggedInAtEnd: boolean } | null = null;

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
  res = await meliFetchRaw(MELI_WWW_BASE, {
    method: "POST",
    headers: { Cookie: jar.header() },
    body: accediForm,
    redirect: "manual",
  });
  jar.applyResponse(res);
  let location = res.headers.get("location");
  if (!location) throw new Error(`MELI login: il pulsante ACCEDI non ha restituito un redirect (status ${res.status})`);
  if (location.startsWith("/")) location = MELI_AUTH_BASE + location;

  res = await meliFetchRaw(location, { headers: { Cookie: jar.header() } });
  jar.applyResponse(res);
  const html = await res.text();
  const tokenMatch = html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  const returnUrlMatch = html.match(/name="ReturnUrl"[^>]*value="([^"]*)"/);
  if (!tokenMatch) throw new Error("MELI login: token anti-forgery non trovato nella pagina di login (struttura pagina cambiata?)");
  const verificationToken = tokenMatch[1];
  const returnUrl = returnUrlMatch ? decodeHtmlEntities(returnUrlMatch[1]) : new URL(location).searchParams.get("ReturnUrl") || "";

  const loginBody = new URLSearchParams({
    Username: username,
    Password: password,
    ReturnUrl: returnUrl,
    __RequestVerificationToken: verificationToken,
  });
  res = await meliFetchRaw(`${MELI_AUTH_BASE}/Account/Login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
    body: loginBody,
    redirect: "manual",
  });
  jar.applyResponse(res);
  if (res.status !== 302) {
    throw new Error(`MELI login: credenziali rifiutate o pagina cambiata (status ${res.status})`);
  }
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
  if (!formActionMatch) {
    const snippet = callbackHtml.replace(/\s+/g, " ").trim().slice(0, 400);
    throw new Error(`MELI login: form di callback OIDC non trovato (status ${res.status}). HTML: ${snippet}`);
  }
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

  res = await meliFetchRaw(formAction, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
    body: new URLSearchParams(hiddenInputs),
    redirect: "manual",
  });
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

  const finalBody = await res.text().catch(() => "");
  _lastLoginDiag = {
    finalStatus: res.status,
    finalUrl: res.url,
    hops,
    loggedInAtEnd: finalBody.includes("Disconnetti"),
  };

  const cookieHeader = jar.header();
  if (!cookieHeader) throw new Error("MELI login: nessun cookie di sessione ottenuto al termine del flusso");
  return jar;
}

async function meliLoginSession(username: string, password: string): Promise<{ jar: CookieJar; antiforgery: string }> {
  const jar = await meliLoginToJar(username, password);

  const homeRes = await fetch(MELI_WWW_BASE, { headers: { Cookie: jar.header() } });
  jar.applyResponse(homeRes);
  const homeHtml = await homeRes.text();
  const isLoggedIn = homeHtml.includes("Disconnetti");
  const tokenMatch = homeHtml.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/);
  if (!tokenMatch) {
    const snippet = homeHtml.replace(/\s+/g, " ").trim().slice(0, 400);
    throw new Error(`MELI login: token anti-forgery non trovato nella home page (status ${homeRes.status}, loggato: ${isLoggedIn}). HTML: ${snippet}`);
  }
  if (!isLoggedIn) {
    const cookieNames = jar.header().split(";").map((c) => c.trim().split("=")[0]).filter(Boolean);
    throw new Error(`MELI login: la home page non risulta autenticata con i cookie ottenuti (status ${homeRes.status}, url finale: ${homeRes.url}, cookie raccolti: [${cookieNames.join(", ")}]). Diagnostica login: ${JSON.stringify(_lastLoginDiag)}`);
  }
  return { jar, antiforgery: tokenMatch[1] };
}

async function meliGetScopedToken(jar: CookieJar, antiforgery: string, scope: string): Promise<string> {
  const tokenRes = await fetch(`${MELI_WWW_BASE}/umbraco/identity/token/GetToken?scope=${encodeURIComponent(scope)}`, {
    headers: { Cookie: jar.header(), RequestVerificationToken: antiforgery, Accept: "application/json" },
  });
  jar.applyResponse(tokenRes);
  const tokenText = await tokenRes.text();
  if (!tokenRes.ok) {
    throw new Error(`MELI GetToken (scope ${scope}) fallito (status ${tokenRes.status}): ${tokenText.slice(0, 300)}`);
  }
  const tokenData = JSON.parse(tokenText);
  if (!tokenData.access_token) throw new Error(`MELI GetToken (scope ${scope}): risposta senza access_token: ` + tokenText.slice(0, 300));
  return tokenData.access_token;
}

// --- Verifica Ordini (poc.messaggerielibri.it): SSO cookie-based, riusa la
// sessione MELI ottenuta con meliLoginSession per ottenere anche la sessione
// sul sotto-dominio poc, che espone /api/riepilogo-ssrm e /api/riepilogo-totali.
// --- Verifica Ordini (poc.messaggerielibri.it): login SAML SP-initiated
// contro Keycloak (kc.messaggerie.it, realm Tableau), completamente separato
// dal login MELI classico. Stesse credenziali (RPPSV01/Petauro2025).
let _lastPocSamlDiag: { afterPostStatus: number; afterPostUrl: string; hadSamlResponseForm: boolean; finalStatus: number; finalUrl: string } | null = null;

function attrValue(tag: string, name: string): string | null {
  const re = new RegExp(name + "\\s*=\\s*['\"]([^'\"]*)['\"]", "i");
  const m = tag.match(re);
  return m ? m[1] : null;
}

function hasPasswordField(html: string): boolean {
  return /<input[^>]*type\s*=\s*['"]password['"]/i.test(html);
}

function findFormAction(html: string): string | null {
  const m = html.match(/<form[^>]*action\s*=\s*['"]([^'"]+)['"]/i);
  return m ? m[1] : null;
}

function extractHiddenInputs(html: string): Record<string, string> {
  const hiddenInputs: Record<string, string> = {};
  const inputRegex = /<input[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = inputRegex.exec(html))) {
    const tag = m[0];
    if (!/type\s*=\s*['"]hidden['"]/i.test(tag)) continue;
    const name = attrValue(tag, "name");
    if (name) hiddenInputs[name] = attrValue(tag, "value") ?? "";
  }
  return hiddenInputs;
}

function resolveUrl(raw: string, baseUrl: string): string {
  return raw.startsWith("/") ? new URL(raw, baseUrl).toString() : raw;
}

async function pocLoginViaSaml(username: string, password: string): Promise<CookieJar> {
  const jar = new CookieJar();
  const fetchRaw = (u: string, init: RequestInit = {}) => fetch(u, init);

  // Step 1: avvia il login SAML SP-initiated
  let res = await fetchRaw(`${MELI_POC_BASE}/auth/saml/login`, { headers: { Cookie: jar.header() }, redirect: "manual" });
  jar.applyResponse(res);
  let location = res.headers.get("location");
  if (!location) {
    const text = await res.text().catch(() => "");
    throw new Error(`POC SAML login: nessun redirect da /auth/saml/login (status ${res.status}): ${text.slice(0, 300)}`);
  }

  // Segue redirect e form intermedi (es. SAMLRequest/RelayState auto-submit)
  // fino a raggiungere il vero form di login (contiene un campo password).
  let hops = 0;
  while (hops < 10) {
    if (res.status === 302 || res.status === 301 || res.status === 303) {
      const next = res.headers.get("location");
      if (!next) break;
      const target = resolveUrl(next, res.url || `${MELI_POC_BASE}/`);
      res = await fetchRaw(target, { headers: { Cookie: jar.header() }, redirect: "manual" });
      jar.applyResponse(res);
      hops++;
      continue;
    }
    if (res.status === 200) {
      const html = await res.text();
      if (hasPasswordField(html)) {
        (res as any)._cachedHtml = html;
        break;
      }
      const actionRaw = findFormAction(html);
      if (actionRaw) {
        const actionUrl = resolveUrl(decodeHtmlEntities(actionRaw), res.url || `${MELI_POC_BASE}/`);
        const hiddenInputs = extractHiddenInputs(html);
        res = await fetchRaw(actionUrl, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
          body: new URLSearchParams(hiddenInputs),
          redirect: "manual",
        });
        jar.applyResponse(res);
        hops++;
        continue;
      }
      // Nessun form da sottomettere: potremmo già essere autenticati (200 senza form)
      (res as any)._cachedHtml = html;
      break;
    }
    break;
  }
  if (res.status !== 200) {
    const text = await res.text().catch(() => "");
    throw new Error(`POC SAML login: pagina di login non raggiunta (status ${res.status}, hops ${hops}): ${text.slice(0, 300)}`);
  }

  const loginHtml: string = (res as any)._cachedHtml ?? await res.text();
  const loginPageUrl = res.url || "";
  const formActionRawFound = findFormAction(loginHtml);
  if (!formActionRawFound) {
    throw new Error(`POC SAML login: form di login non trovato. HTML: ${loginHtml.replace(/\s+/g, " ").trim().slice(0, 300)}`);
  }
  const formAction = resolveUrl(decodeHtmlEntities(formActionRawFound), loginPageUrl || `${MELI_POC_BASE}/`);

  const loginHiddenInputs = extractHiddenInputs(loginHtml);
  // decode entities in hidden input values
  for (const k of Object.keys(loginHiddenInputs)) loginHiddenInputs[k] = decodeHtmlEntities(loginHiddenInputs[k]);

  const cookiesBeforePost = jar.header().split(";").map((c) => c.trim().split("=")[0]).filter(Boolean);
  const isAspNetLoginForm = "__RequestVerificationToken" in loginHiddenInputs;
  let loginBody: URLSearchParams;
  let returnUrlUsed = "";
  if (isAspNetLoginForm) {
    // Form ASP.NET Identity (auth.messaggerielibri.it), lo stesso usato dal login MELI classico
    returnUrlUsed = loginHiddenInputs["ReturnUrl"] ?? (() => { try { return new URL(loginPageUrl).searchParams.get("ReturnUrl") || ""; } catch { return ""; } })();
    loginBody = new URLSearchParams({
      ...loginHiddenInputs,
      Username: username,
      Password: password,
      ReturnUrl: returnUrlUsed,
    });
  } else {
    loginBody = new URLSearchParams({ ...loginHiddenInputs, username, password });
  }
  res = await fetchRaw(formAction, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
    body: loginBody,
    redirect: "manual",
  });
  jar.applyResponse(res);
  if (res.status !== 302 && res.status !== 200) {
    const text = await res.text().catch(() => "");
    throw new Error(`POC SAML login: credenziali rifiutate o pagina cambiata (status ${res.status}). loginPageUrl=${loginPageUrl} formAction=${formAction} isAspNetLoginForm=${isAspNetLoginForm} hiddenKeys=[${Object.keys(loginHiddenInputs).join(",")}] cookiesBeforePost=[${cookiesBeforePost.join(",")}]: ${text.slice(0, 300)}`);
  }

  // Segue eventuali redirect dopo il login (Keycloak <-> auth.messaggerielibri.it <-> poc ACS),
  // inclusi eventuali form intermedi con submit automatico (pattern OIDC/SAML hidden-form-post).
  let totalHops = 0;
  let hadSamlResponseForm = false;
  let lastHtml = "";
  while (totalHops < 15) {
    if (res.status === 302 || res.status === 301 || res.status === 303) {
      const next = res.headers.get("location");
      if (!next) break;
      const nextUrl = resolveUrl(next, res.url || formAction);
      res = await fetchRaw(nextUrl, { headers: { Cookie: jar.header() }, redirect: "manual" });
      jar.applyResponse(res);
      totalHops++;
      continue;
    }
    if (res.status === 200) {
      const html = await res.text();
      lastHtml = html;
      const isLoginForm = hasPasswordField(html);
      const actionRaw = findFormAction(html);
      if (!isLoginForm && actionRaw) {
        hadSamlResponseForm = hadSamlResponseForm || /SAMLResponse/i.test(html);
        const formAction2 = resolveUrl(decodeHtmlEntities(actionRaw), res.url || `${MELI_POC_BASE}/`);
        const hiddenInputs = extractHiddenInputs(html);
        for (const k of Object.keys(hiddenInputs)) hiddenInputs[k] = decodeHtmlEntities(hiddenInputs[k]);
        res = await fetchRaw(formAction2, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.header() },
          body: new URLSearchParams(hiddenInputs),
          redirect: "manual",
        });
        jar.applyResponse(res);
        totalHops++;
        continue;
      }
    }
    break;
  }

  // Se siamo tornati su un form di login (credenziali rifiutate o campo mancante),
  // proviamo a estrarre un messaggio di errore di validazione per capire il motivo.
  let validationError = "";
  if (lastHtml && hasPasswordField(lastHtml)) {
    const errMatch = lastHtml.match(/validation-summary-errors[^>]*>([\s\S]{0,300}?)<\/div>/i)
      || lastHtml.match(/field-validation-error[^>]*>([\s\S]{0,150}?)<\/span>/i)
      || lastHtml.match(/alert-danger[^>]*>([\s\S]{0,300}?)<\/div>/i);
    if (errMatch) validationError = errMatch[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  }

  _lastPocSamlDiag = {
    afterPostStatus: res.status,
    afterPostUrl: res.url || "",
    hadSamlResponseForm,
    finalStatus: res.status,
    finalUrl: res.url || "",
    validationError,
    isAspNetLoginForm,
    returnUrlUsed,
    originalHiddenKeys: Object.keys(loginHiddenInputs),
    finalHtmlSnippet: lastHtml ? lastHtml.replace(/\s+/g, " ").trim().slice(0, 600) : "",
  } as any;

  return jar;
}


async function pocGetSessionJar(username: string, password: string): Promise<CookieJar> {
  const jar = await pocLoginViaSaml(username, password);
  const res = await fetch(`${MELI_POC_BASE}/api/me`, { headers: { Cookie: jar.header() } });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const cookieNames = jar.header().split(";").map((c) => c.trim().split("=")[0]).filter(Boolean);
    throw new Error(`POC login: sessione non ottenuta dopo login SAML (status ${res.status}, cookie: [${cookieNames.join(", ")}]): ${text.slice(0, 300)} | SAML_DIAG: ${JSON.stringify(_lastPocSamlDiag)}`);
  }
  return jar;
}

async function pocFetchTotali(username: string, password: string, filterModel: unknown, periodPreset?: string): Promise<unknown> {
  const jar = await pocGetSessionJar(username, password);
  const res = await fetch(`${MELI_POC_BASE}/api/riepilogo-totali`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jar.header() },
    body: JSON.stringify({ filterModel: filterModel || {}, periodPreset: periodPreset || "all", pubPreset: "all", searchMode: false }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`riepilogo-totali fallito (status ${res.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("riepilogo-totali: risposta non JSON: " + text.slice(0, 300));
  }
}

async function pocFetchRighe(
  username: string,
  password: string,
  startRow: number,
  endRow: number,
  filterModel: unknown,
  sortModel: unknown,
  periodPreset?: string,
): Promise<unknown> {
  const jar = await pocGetSessionJar(username, password);
  const res = await fetch(`${MELI_POC_BASE}/api/riepilogo-ssrm`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jar.header() },
    body: JSON.stringify({
      startRow, endRow,
      filterModel: filterModel || {},
      sortModel: sortModel || [{ sort: "desc", type: "default", colId: "DATA_E_ORA" }],
      periodPreset: periodPreset || "all",
      pubPreset: "all",
      searchMode: false,
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`riepilogo-ssrm fallito (status ${res.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("riepilogo-ssrm: risposta non JSON: " + text.slice(0, 300));
  }
}

async function pocFetchFilterValues(username: string, password: string, field: string, search: string): Promise<unknown> {
  const jar = await pocGetSessionJar(username, password);
  const res = await fetch(`${MELI_POC_BASE}/api/filters/values`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jar.header() },
    body: JSON.stringify({ field, search: search || "" }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`filters/values fallito (status ${res.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("filters/values: risposta non JSON: " + text.slice(0, 300));
  }
}

async function pocFetchDettaglioOrdine(username: string, password: string, nOrdine: string): Promise<unknown> {
  const jar = await pocGetSessionJar(username, password);
  const res = await fetch(`${MELI_POC_BASE}/api/dettaglio/${encodeURIComponent(nOrdine)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: jar.header() },
    body: JSON.stringify({}),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`dettaglio ordine fallito (status ${res.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("dettaglio ordine: risposta non JSON: " + text.slice(0, 300));
  }
}

async function meliLoginV4(username: string, password: string): Promise<{ access: string; refresh: string | null; expiresIn: number }> {
  const { jar, antiforgery } = await meliLoginSession(username, password);
  const tokenRes = await fetch(`${MELI_WWW_BASE}/umbraco/identity/token/GetToken?scope=title_api_scope`, {
    headers: { Cookie: jar.header(), RequestVerificationToken: antiforgery, Accept: "application/json" },
  });
  jar.applyResponse(tokenRes);
  const tokenText = await tokenRes.text();
  if (!tokenRes.ok) {
    throw new Error(`MELI loginV4: GetToken fallito (status ${tokenRes.status}): ${tokenText.slice(0, 300)}`);
  }
  const tokenData = JSON.parse(tokenText);
  if (!tokenData.access_token) throw new Error("MELI loginV4: risposta senza access_token: " + tokenText.slice(0, 300));

  return { access: tokenData.access_token, refresh: null, expiresIn: tokenData.expires_in ?? 3600 };
}

async function storeMeliToken(userId: string, username: string, access: string, refresh: string | null, expiresIn: number, password?: string) {
  const admin = adminClient();
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  const row: Record<string, unknown> = {
    user_id: userId,
    meli_username: username,
    access_token: access,
    refresh_token: refresh,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  };
  if (password) row.meli_password = password;
  await admin.from("meli_credentials").upsert(row);
}

const _meliTokenInFlight = new Map<string, Promise<string>>();

async function getMeliAccessToken(userId: string): Promise<string> {
  const existing = _meliTokenInFlight.get(userId);
  if (existing) return existing;

  const promise = getMeliAccessTokenUncached(userId).finally(() => {
    _meliTokenInFlight.delete(userId);
  });
  _meliTokenInFlight.set(userId, promise);
  return promise;
}

async function getMeliAccessTokenUncached(userId: string): Promise<string> {
  const stored = await getStoredMeliCredentials(userId);
  if (!stored) throw new Error("MELI_NOT_CONNECTED");
  const row = stored as any;

  const expiresSoon = !row.access_token || (row.expires_at && new Date(row.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return row.access_token;

  if (row.meli_username && row.meli_password) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const { access, refresh, expiresIn } = await meliLoginV4(row.meli_username, row.meli_password);
        await storeMeliToken(userId, row.meli_username, access, refresh, expiresIn);
        return access;
      } catch (e) {
        console.error(`MELI re-login automatico tentativo ${attempt}/2 fallito per user ${userId}:`, e instanceof Error ? e.message : String(e));
        if (attempt < 2) await new Promise((r) => setTimeout(r, 800));
      }
    }
    throw new Error("MELI_NOT_CONNECTED");
  }

  throw new Error("MELI_NOT_CONNECTED");
}

async function getStoredMeliCredentials(userId: string) {
  const admin = adminClient();
  const { data, error } = await admin
    .from("meli_credentials")
    .select("meli_username, meli_password, cookie_header, access_token, refresh_token, expires_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Errore lettura meli_credentials: " + error.message);
  return data;
}

async function clearMeliCredentials(userId: string) {
  const admin = adminClient();
  await admin.from("meli_credentials").delete().eq("user_id", userId);
}

async function getRifornimentoAccount(accountId: string): Promise<{ username: string; password: string }> {
  const admin = adminClient();
  const { data, error } = await admin
    .from("rifornimento_accounts")
    .select("username, password")
    .eq("id", accountId)
    .maybeSingle();
  if (error) throw new Error("Errore lettura rifornimento_accounts: " + error.message);
  if (!data) throw new Error(`Sotto-utenza rifornimento "${accountId}" non trovata`);
  return data;
}

function padCustomerCode(code: string): string {
  const digits = code.replace(/\D/g, "");
  return digits.padStart(10, "0");
}

async function rifornimentoCustomerDetails(accountId: string, customerCode: string): Promise<unknown> {
  const acct = await getRifornimentoAccount(accountId);
  const { jar } = await meliLoginSession(acct.username, acct.password);
  const code = padCustomerCode(customerCode);
  const r = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/InserimentoOrdiniApi/GetCustomerDetails?customerCode=${code}`, {
    headers: { Cookie: jar.header() },
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`GetCustomerDetails fallito (status ${r.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("GetCustomerDetails: risposta non JSON: " + text.slice(0, 300));
  }
}

async function rifornimentoCustomerSearch(accountId: string, customerName: string, city: string): Promise<unknown> {
  const acct = await getRifornimentoAccount(accountId);
  const { jar } = await meliLoginSession(acct.username, acct.password);
  const params = new URLSearchParams();
  if (customerName) params.set("customerName", customerName);
  if (city) params.set("city", city);
  const r = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/InserimentoOrdiniApi/GetCustomers?${params}`, {
    headers: { Cookie: jar.header() },
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`GetCustomers fallito (status ${r.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("GetCustomers: risposta non JSON: " + text.slice(0, 300));
  }
}

async function rifornimentoSalesConditions(accountId: string, customerCode: string, documentType: string, eans: string[]): Promise<unknown> {
  const trySend = async (session: RifSession) => {
    const r = await fetch(`${MELI_API_BASE}/ordini/SalesConditions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.orderToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ customerCode: padCustomerCode(customerCode), documentType, eans }),
    });
    return { r, text: await r.text() };
  };
  let session = await getRifSession(accountId);
  let { r, text } = await trySend(session);
  if (r.status === 401 || r.status === 403) {
    invalidateRifSession(accountId);
    session = await getRifSession(accountId);
    ({ r, text } = await trySend(session));
  }
  if (!r.ok) throw new Error(`SalesConditions fallito (status ${r.status}): ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch (_e) {
    throw new Error("SalesConditions: risposta non JSON: " + text.slice(0, 300));
  }
}

const RIFORNIMENTO_ACCOUNT_IDS = ["pde", "pde_service"];

type RifSession = { jar: CookieJar; antiforgery: string; orderToken: string; tokenExpiresAt: number };
const _rifSessionCache = new Map<string, RifSession>();
const _rifSessionInFlight = new Map<string, Promise<RifSession>>();

function decodeJwtExpMs(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp ? payload.exp * 1000 : null;
  } catch (_e) {
    return null;
  }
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
    const exp = decodeJwtExpMs(orderToken);
    const session: RifSession = { jar, antiforgery, orderToken, tokenExpiresAt: exp ?? (Date.now() + 5 * 60_000) };
    _rifSessionCache.set(accountId, session);
    return session;
  })();
  _rifSessionInFlight.set(accountId, promise);
  try {
    return await promise;
  } finally {
    _rifSessionInFlight.delete(accountId);
  }
}

function invalidateRifSession(accountId: string) {
  _rifSessionCache.delete(accountId);
}

async function meliSearchTitlesRaw(userId: string, query: string, pageIndex = 1): Promise<any[]> {
  const r = await meliFetchAsUser(userId, `/titoli/title?search=${encodeURIComponent(query)}&pageIndex=${pageIndex}`);
  const data = await r.json().catch(() => ({}));
  return Array.isArray(data.titles) ? data.titles : [];
}

async function condizioniLibraiFindSampleTitle(userId: string, editore: string): Promise<{ ean: string; title: string; editoreCodice: string } | null> {
  const normalizedTarget = normalizeEditore(editore);
  for (let page = 1; page <= 4; page++) {
    const titles = await meliSearchTitlesRaw(userId, editore, page);
    if (!titles.length) break;
    for (const t of titles) {
      const vendorDes = normalizeEditore(t.vendor?.description ?? "");
      if (vendorDes !== normalizedTarget) continue;
      if (t.articleSaleStatus?.code !== "1" || t.articleStatus?.code !== "1") continue;
      if (t.vat?.code === "Z") continue;
      if (!t.price || Number(t.price) <= 0) continue;
      const seriesCode = (t.editorialSeries?.code ?? "").toUpperCase();
      const seriesDes = (t.editorialSeries?.description ?? "").toUpperCase();
      if (seriesCode === "MATPUB" || seriesDes.includes("PROMOZIONALE") || seriesDes.includes("PUBBLICITARIO")) continue;
      if (!t.ean) continue;
      return { ean: t.ean, title: t.title ?? t.bibliographicTitle ?? "", editoreCodice: t.vendor?.code ?? "" };
    }
  }
  return null;
}

async function condizioniLibraiVerifica(
  userId: string,
  accountId: string,
  customerCode: string,
  editore: string,
): Promise<{
  editoreCodice: string; ean: string; title: string;
  sconto: number | null; dilazione: string | null;
} | null> {
  const sample = await condizioniLibraiFindSampleTitle(userId, editore);
  if (!sample) return null;
  const data: any = await rifornimentoSalesConditions(accountId, customerCode, "restock", [sample.ean]);
  const conditions = Array.isArray(data) ? data : (data?.conditions ?? data?.items ?? []);
  const match: any = Array.isArray(conditions) ? conditions.find((c: any) => String(c.ean) === String(sample.ean)) : null;
  return {
    editoreCodice: sample.editoreCodice,
    ean: sample.ean,
    title: sample.title,
    sconto: match?.occasionalDiscountPercentage ?? null,
    dilazione: match?.termsOfPaymentCode ?? null,
  };
}

function normalizeEditore(editore: string): string {
  return editore.trim().toUpperCase().replace(/\s+/g, " ");
}

async function getEditoreRouting(editori: string[]): Promise<Record<string, { account: string; status: string }>> {
  const admin = adminClient();
  const normalized = editori.map(normalizeEditore).filter(Boolean);
  if (!normalized.length) return {};
  const { data, error } = await admin
    .from("rifornimento_editore_routing")
    .select("editore, account, status")
    .in("editore", normalized);
  if (error) throw new Error("Errore lettura rifornimento_editore_routing: " + error.message);
  const out: Record<string, { account: string; status: string }> = {};
  for (const row of data || []) out[row.editore] = { account: row.account, status: row.status };
  return out;
}

async function saveEditoreRouting(editore: string, account: string, status: string) {
  const admin = adminClient();
  await admin.from("rifornimento_editore_routing").upsert({
    editore: normalizeEditore(editore),
    account,
    status,
    updated_at: new Date().toISOString(),
  });
}

async function probeEditoreRouting(editore: string, ean: string, customerCode: string, documentType: string) {
  const attempts: { account: string; ok: boolean; error?: string }[] = [];
  for (const accountId of RIFORNIMENTO_ACCOUNT_IDS) {
    try {
      const data: any = await rifornimentoSalesConditions(accountId, customerCode, documentType, [ean]);
      const conditions = Array.isArray(data) ? data : (data?.conditions ?? data?.items ?? []);
      const match = Array.isArray(conditions) ? conditions.find((c: any) => String(c.ean) === String(ean)) : null;
      const hasRealData = !!match && (match.occasionalDiscountPercentage !== undefined || match.termsOfPaymentCode !== undefined);
      attempts.push({ account: accountId, ok: hasRealData });
    } catch (e) {
      attempts.push({ account: accountId, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
  const winners = attempts.filter((a) => a.ok);
  if (winners.length === 1) {
    await saveEditoreRouting(editore, winners[0].account, "resolved");
    return { editore, account: winners[0].account, status: "resolved" };
  }
  if (winners.length === 0) {
    return { editore, account: null, status: "not_found", detail: attempts };
  }
  return { editore, account: null, status: "ambiguous", detail: attempts };
}

type RifornimentoOrderItem = { ean: string; quantity: number; notes?: string; discount?: number; paymentTerm?: string };
type RifornimentoDestination = {
  companyName?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  province?: string;
  country?: string;
  phone?: string;
  email?: string;
};

// Dopo l'invio a /ordini/order (che accetta il lotto in modo ASINCRONO e
// restituisce solo un batchId), interroghiamo GetOrderId sul sito
// www.messaggerielibri.it (stessa sessione a cookie già in RifSession.jar,
// niente login aggiuntivo) per recuperare il VERO numero ordine — lo stesso
// che compare nel popup dell'inserimento manuale sul portale. L'elaborazione
// del batch può richiedere fino a diverse decine di secondi: ritentiamo con
// backoff fino a ~45s invece di aspettarci una risposta subito pronta (un
// tentativo singolo e immediato o una finestra troppo breve falliva sempre,
// non perché la rotta non esistesse).
async function fetchRealOrderNumber(session: RifSession, batchId: number, maxAttempts = 16, delayMs = 3000): Promise<string | null> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/ReservationApi/GetOrderId?batchId=${batchId}`, {
        headers: { Cookie: session.jar.header(), Accept: "application/json, text/plain, */*" },
      });
      if (res.ok) {
        const text = (await res.text()).trim();
        if (text && /^\d+$/.test(text)) return text;
      }
    } catch (_e) {
      // riprova al prossimo tentativo
    }
    if (attempt < maxAttempts) await new Promise((r) => setTimeout(r, delayMs));
  }
  return null;
}

async function rifornimentoSubmitOrder(
  accountId: string,
  customerCode: string,
  documentType: string,
  orderReference: string | null | undefined,
  notes: string,
  items: RifornimentoOrderItem[],
  destination?: RifornimentoDestination | null,
): Promise<{ batchId: number; orderNumber: string | null }> {
  if (!items.length) throw new Error("L'ordine deve contenere almeno un titolo");

  const recipient = destination && destination.companyName && destination.address
    ? {
        companyName: destination.companyName,
        address: destination.address,
        city: destination.city || "",
        postalCode: destination.postalCode || "",
        province: destination.province || "",
        country: destination.country || "IT",
        phone: destination.phone || "",
        email: destination.email || "",
      }
    : null;

  const payload = [{
    header: {
      orderNumber: orderReference && orderReference.trim() !== "" ? orderReference : null,
      customerCode: padCustomerCode(customerCode),
      recipient,
      documentType,
      notes: notes || "",
    },
    items: items.map((it) => ({
      eanCode: it.ean,
      quantity: it.quantity,
      booking: "true",
      notes: it.notes || "",
      ...(it.discount ? { discount: it.discount } : {}),
      ...(it.paymentTerm ? { paymentTerm: it.paymentTerm } : {}),
    })),
  }];

  const trySubmit = async (session: RifSession) => {
    const res = await fetch(`${MELI_API_BASE}/ordini/order`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.orderToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    return { res, text };
  };

  let session = await getRifSession(accountId);
  let { res: orderRes, text: orderText } = await trySubmit(session);

  if (orderRes.status === 401 || orderRes.status === 403) {
    invalidateRifSession(accountId);
    session = await getRifSession(accountId);
    ({ res: orderRes, text: orderText } = await trySubmit(session));
  }

  console.log(`[ORDER SUBMIT] account=${accountId} customerCode=${padCustomerCode(customerCode)} documentType=${documentType} orderNumber=${payload[0].header.orderNumber ?? "(nessuno)"} items=${JSON.stringify(payload[0].items)} httpStatus=${orderRes.status} rawResponse=${orderText.slice(0, 200)}`);

  if (!orderRes.ok) throw new Error(`Invio ordine fallito (status ${orderRes.status}): ${orderText.slice(0, 400)}`);
  const batchId = Number(orderText.trim());
  if (!Number.isFinite(batchId)) throw new Error("Invio ordine: risposta inattesa (atteso un batchId numerico): " + orderText.slice(0, 200));

  // Non aspettiamo più qui in modo bloccante: il batch processing lato
  // Messaggerie può richiedere secondi o decine di secondi anche quando
  // account e payload sono identici a quelli usati dal portale (verificato
  // con test reali) — è una caratteristica del canale di integrazione, non
  // qualcosa che dipende dai nostri parametri. Restituiamo subito il
  // batchId; il chiamante fa polling su "rifornimento-order-status" per
  // recuperare il numero ordine reale senza bloccare l'utente.
  return { batchId, orderNumber: null };
}

async function meliFetchAsUser(userId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getMeliAccessToken(userId);
  let res: Response;
  try {
    res = await fetch(`${MELI_API_BASE}${path}`, {
      ...init,
      headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
    });
  } catch (e) {
    throw new Error(`MELI_FETCH_FAILED su ${path}: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (res.status === 401 || res.status === 403) {
    const bodySnippet = await res.text().then((t) => t.replace(/\s+/g, " ").trim().slice(0, 300)).catch(() => "");
    throw new Error(`MELI_NOT_CONNECTED (status ${res.status} su ${path}): ${bodySnippet}`);
  }
  return res;
}

async function fetchAvailabilityTotal(userId: string, ean: string): Promise<number | null> {
  try {
    const res = await meliFetchAsUser(userId, `/titoli/Title/${encodeURIComponent(ean)}/availability`);
    const data = await res.json().catch(() => null);
    if (!data) return null;
    const rows = Array.isArray(data) ? data : (data.rows ?? data.availability ?? []);
    if (!Array.isArray(rows) || !rows.length) return 0;
    const normalizePlant = (v: unknown) => String(v ?? "").trim().replace(/^0+(?=\d)/, "");
    const plants11o21 = new Set(["11", "21"]);
    const rowNet = (r: any) => {
      const giacenza = Number(r.unrestrictedUseStockQuantity) || 0;
      const impegnato = Number(r.committedQuantity) || 0;
      const prenotato = Number(r.bookedQuantity) || 0;
      return giacenza - impegnato - prenotato;
    };
    const plantCode = (r: any) => normalizePlant(r.plant?.code ?? r.plant?.description ?? r.plant);
    const matched = rows.filter((r: any) => plants11o21.has(plantCode(r)));
    if (matched.length) return matched.reduce((s: number, r: any) => s + rowNet(r), 0);
    return rows.reduce((s: number, r: any) => s + rowNet(r), 0);
  } catch (_e) {
    return null;
  }
}

async function attachAvailability(userId: string, titles: { ean: string }[], limit = 30, concurrency = 5): Promise<Map<string, number | null>> {
  const out = new Map<string, number | null>();
  const subset = titles.slice(0, limit).filter((t) => t.ean);
  for (let i = 0; i < subset.length; i += concurrency) {
    const batch = subset.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((t) => fetchAvailabilityTotal(userId, t.ean)));
    batch.forEach((t, idx) => out.set(t.ean, results[idx]));
  }
  return out;
}

async function monitorCarichiFetchExcel(accountId: string, params: URLSearchParams): Promise<{ base64: string; filename: string }> {
  const acct = await getRifornimentoAccount(accountId);
  const { jar } = await meliLoginSession(acct.username, acct.password);
  const res = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/LoadExcelApi/GetLoadExcel?${params.toString()}`, {
    headers: { Cookie: jar.header() },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`GetLoadExcel fallito (status ${res.status}): ${text.slice(0, 300)}`);
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  let binary = "";
  const CHUNK = 8192;
  for (let i = 0; i < buf.length; i += CHUNK) binary += String.fromCharCode(...buf.subarray(i, i + CHUNK));
  const base64 = btoa(binary);
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return { base64, filename: match ? match[1] : "monitor-carichi.xlsx" };
}

async function monitorCarichiFetchBinders(accountId: string): Promise<unknown> {
  const acct = await getRifornimentoAccount(accountId);
  const { jar } = await meliLoginSession(acct.username, acct.password);
  const res = await fetch(`${MELI_WWW_BASE}/Umbraco/Api/LoadApi/GetBinders`, { headers: { Cookie: jar.header() } });
  const text = await res.text();
  if (!res.ok) throw new Error(`GetBinders fallito (status ${res.status}): ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch (_e) { throw new Error("GetBinders: risposta non JSON: " + text.slice(0, 300)); }
}

async function monitorCarichiTryAccounts<T>(fn: (accountId: string) => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (const accountId of RIFORNIMENTO_ACCOUNT_IDS) {
    try {
      return await fn(accountId);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const user = await requireUser(req);

    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/rpn-sync\/?/, "").split("/").filter(Boolean);
    const route = parts[0] || "";

    if (route === "connect" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const { username, password } = body;
      if (!username || !password) {
        return jsonResponse({ error: "username e password sono obbligatori" }, 400);
      }
      const { access, refresh } = await rpnLoginWithCredentials(username, password);
      await storeCredentials(user.id, username, access, refresh, password);
      return jsonResponse({ connected: true, username, role: decodeRpnRole(access) });
    }

    if (route === "connect-status" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (!stored || (!stored.access_token && !(stored as any).rpn_password)) {
        return jsonResponse({ connected: false, role: null });
      }
      try {
        await getRpnTokenForUser(user.id);
        const fresh = await getStoredCredentials(user.id);
        return jsonResponse({ connected: true, role: fresh?.role ?? null });
      } catch (_e) {
        return jsonResponse({ connected: false, role: stored.role ?? null });
      }
    }

    if (route === "disconnect" && req.method === "POST") {
      await clearCredentials(user.id);
      return jsonResponse({ connected: false });
    }

    const withRpnErrorHandling = async (fn: () => Promise<Response>) => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof Error && e.message === "RPN_NOT_CONNECTED") {
          return jsonResponse({ error: "RPN_NOT_CONNECTED", message: "Account RPN non collegato o token scaduto: ricollega il tuo account RPN in Prenota." }, 428);
        }
        throw e;
      }
    };

    if (route === "giro-cedola-list" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const r = await rpnFetchAsUser(user.id, "/prenotazione/titolo-tab/giro-cedola-list/");
        const data = await r.json();
        return jsonResponse(data, r.status);
      });
    }

    if (route === "cedola-extra-list" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const r = await rpnFetchAsUser(user.id, "/prenotazione/titolo-tab/cedola-extra-list/");
        const data = await r.json();
        return jsonResponse(data, r.status);
      });
    }

    if (route === "cedola-extra-storico" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        let page = 1;
        let all: any[] = [];
        let guard = 0;
        while (guard < 20) {
          guard++;
          const r = await rpnFetchAsUser(user.id, `/prenotazione/le-mie-prenotazione/cedola?page=${page}&page_size=50`);
          const data = await r.json().catch(() => ({}));
          if (!r.ok) return jsonResponse(data, r.status);
          const items = Array.isArray(data) ? data : (data.results ?? data.set ?? []);
          all = all.concat(items);
          const hasNext = !Array.isArray(data) && !!data.next;
          if (!hasNext || !items.length) break;
          page++;
        }
        const senzaGiro = all.filter((c: any) => !(c.giro ?? c.giroVendita ?? c.giro_vendita ?? c.Giro ?? c.giroId));
        const normalized = senzaGiro.map((c: any) => ({
          id: c.id ?? c.Id ?? c.cedolaId,
          nome: c.nome ?? c.name ?? c.Nome ?? String(c.id ?? c.Id ?? ""),
          stato: c.stato ?? c.Stato ?? c.status ?? "",
        }));
        return jsonResponse({ cedole: normalized, raw_sample: all[0] ?? null });
      });
    }

    if (route === "cedole-per-ean" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const ean = url.searchParams.get("ean");
        if (!ean) return jsonResponse({ error: "ean è obbligatorio" }, 400);
        const r = await rpnFetchAsUser(user.id, `/prenotazione/le-mie-prenotazione/cedola?page=1&page_size=50&ean=${encodeURIComponent(ean)}`);
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return jsonResponse(data, r.status);
        const items = Array.isArray(data) ? data : (data.results ?? data.set ?? []);
        const normalized = items.map((c: any) => {
          const giroField = c.giro ?? c.giroVendita ?? c.giro_vendita ?? c.Giro ?? c.giroId;
          let giroId: unknown = null;
          let giroNome: string | null = null;
          if (giroField !== undefined && giroField !== null) {
            if (typeof giroField === "object") {
              giroId = giroField.id ?? giroField.Id ?? giroField.pk ?? null;
              giroNome = giroField.nome ?? giroField.name ?? giroField.Nome ?? null;
            } else {
              giroId = giroField;
              giroNome = c.giroNome ?? c.giro_nome ?? c.GiroNome ?? null;
            }
          }
          return {
            id: c.id ?? c.Id ?? c.cedolaId,
            nome: c.nome ?? c.name ?? c.Nome ?? String(c.id ?? c.Id ?? ""),
            stato: c.stato ?? c.Stato ?? c.status ?? "",
            giroId,
            giroNome,
            cedolaExtra: giroId === null,
          };
        });
        return jsonResponse({ cedole: normalized, raw_sample: items[0] ?? null });
      });
    }

    if (route === "giro-cedola-storico-agente" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        let page = 1;
        let all: any[] = [];
        let guard = 0;
        while (guard < 20) {
          guard++;
          const r = await rpnFetchAsUser(user.id, `/prenotazione/le-mie-prenotazione/cedola?page=${page}&page_size=50`);
          const data = await r.json().catch(() => ({}));
          if (!r.ok) return jsonResponse(data, r.status);
          const items = Array.isArray(data) ? data : (data.results ?? data.set ?? []);
          all = all.concat(items);
          const hasNext = !Array.isArray(data) && !!data.next;
          if (!hasNext || !items.length) break;
          page++;
        }
        const giriMap = new Map<string, { id: unknown; nome: string; cedolaSet: { id: unknown; nome: string; stato: string }[] }>();
        for (const c of all) {
          const giroField = c.giro ?? c.giroVendita ?? c.giro_vendita ?? c.Giro ?? c.giroId;
          if (giroField === undefined || giroField === null) continue;
          let giroId: unknown;
          let giroNome: string;
          if (typeof giroField === "object") {
            giroId = giroField.id ?? giroField.Id ?? giroField.pk;
            giroNome = giroField.nome ?? giroField.name ?? giroField.Nome ?? String(giroId ?? "");
          } else {
            giroId = giroField;
            giroNome = c.giroNome ?? c.giro_nome ?? c.GiroNome ?? String(giroId);
          }
          const key = String(giroId);
          if (!giriMap.has(key)) giriMap.set(key, { id: giroId, nome: giroNome, cedolaSet: [] });
          giriMap.get(key)!.cedolaSet.push({
            id: c.id ?? c.Id ?? c.cedolaId,
            nome: c.nome ?? c.name ?? c.Nome ?? String(c.id ?? c.Id ?? ""),
            stato: c.stato ?? c.Stato ?? c.status ?? "",
          });
        }
        const giri = Array.from(giriMap.values());
        return jsonResponse({ giri, raw_sample: all[0] ?? null });
      });
    }

    if (route === "agenti" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const stored = await getStoredCredentials(user.id);
        if (stored?.role !== "amministratore") {
          return jsonResponse({ error: "FORBIDDEN", message: "Funzione riservata agli account RPN con ruolo amministratore." }, 403);
        }
        const clienti = await rpnFetchAllClienti(user.id);
        const nomi = new Set<string>();
        for (const c of clienti) {
          for (const a of (c.agenti || [])) {
            if (a?.name) nomi.add(a.name);
          }
        }
        const agenti = Array.from(nomi).sort((a, b) => a.localeCompare(b));
        return jsonResponse({ agenti });
      });
    }

    if (route === "giri-tutti" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const r = await rpnFetchAsUser(user.id, "/giro-vendita/");
        const data = await r.json();
        return jsonResponse(data, r.status);
      });
    }

    if (route === "giro-details" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const giroId = url.searchParams.get("giroId");
        if (!giroId) return jsonResponse({ error: "giroId è obbligatorio" }, 400);
        const r = await rpnFetchAsUser(user.id, `/giro-vendita/${giroId}/`);
        const data = await r.json();
        return jsonResponse(data, r.status);
      });
    }

    if (route === "all-titoli" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const [giroRes, extraRes] = await Promise.all([
          rpnFetchAsUser(user.id, "/prenotazione/titolo-tab/giro-cedola-list/"),
          rpnFetchAsUser(user.id, "/prenotazione/titolo-tab/cedola-extra-list/"),
        ]);
        const giroList = await giroRes.json();
        const extraList = await extraRes.json();

        type CedolaRef = { id: number; nome: string; giroId: number | null; giroNome: string | null; cedolaExtra: boolean; numeroTitoli: number };
        const cedole: CedolaRef[] = [];
        for (const g of giroList) {
          for (const c of (g.cedolaSet || [])) {
            cedole.push({ id: c.id, nome: c.nome, giroId: g.id, giroNome: g.nome, cedolaExtra: false, numeroTitoli: c.numeroTitoli ?? 0 });
          }
        }
        for (const c of extraList) {
          cedole.push({ id: c.id, nome: c.nome, giroId: null, giroNome: null, cedolaExtra: true, numeroTitoli: c.numeroTitoli ?? 0 });
        }

        const CONCURRENCY = 4;
        const cedoleConTitoli = cedole.filter(c => c.numeroTitoli > 0);
        const titoli: unknown[] = [];
        for (let i = 0; i < cedoleConTitoli.length; i += CONCURRENCY) {
          const batch = cedoleConTitoli.slice(i, i + CONCURRENCY);
          const results = await Promise.all(batch.map(async (c) => {
            try {
              const items = await rpnFetchAllPagesAsUser(user.id, `/prenotazione/titolo-tab/${c.id}/titolo/?`);
              return items.map((t: any) => ({
                id: t.id ?? t.titolo_id ?? t.pk,
                ean: t.ean || t.Ean || "",
                titolo: t.titolo || t.Titolo || "",
                autore: t.autore || t.Autore || "Nessuno",
                editore: t.editore || t.Editore || "",
                prezzo: Number(t.prezzo ?? t.Prezzo ?? 0),
                cedolaId: c.id,
                cedolaNome: c.nome,
                giroId: c.giroId,
                giroNome: c.giroNome,
                cedolaExtra: c.cedolaExtra,
              }));
            } catch (_e) {
              return [];
            }
          }));
          for (const r of results) titoli.push(...r);
        }

        return jsonResponse({ cedole, titoli });
      });
    }

    if (route === "librerie" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const q = url.searchParams.get("query") || "";
        const param = /^\d+$/.test(q.trim()) ? "code" : "name";
        const r = await rpnFetchAsUser(user.id, `/prenotazione/libreria/?${param}=${encodeURIComponent(q)}`);
        const data = await r.json();
        return jsonResponse(data, r.status);
      });
    }

    if (route === "titoli" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const cedolaId = parts[1];
        if (!cedolaId) return jsonResponse({ error: "cedolaId mancante nell'URL" }, 400);
        const all = await rpnFetchAllPagesAsUser(user.id, `/prenotazione/titolo-tab/${cedolaId}/titolo/?`);
        return jsonResponse({ results: all });
      });
    }

    if (route === "prenotazioni-per-titolo" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const cedolaId = url.searchParams.get("cedolaId");
        const ean = url.searchParams.get("ean");
        const libreria = url.searchParams.get("libreria");
        if (!cedolaId || !ean) return jsonResponse({ error: "cedolaId e ean sono obbligatori" }, 400);
        const path = `/prenotazione/le-mie-prenotazione/${cedolaId}/${ean}/?page_size=200`;
        const all = libreria
          ? await rpnFetchPagesUntilClientMatch(user.id, path, libreria)
          : await rpnFetchAllPagesAsUser(user.id, path);
        return jsonResponse({ results: all });
      });
    }

    if (route === "prenotazioni-cedola-aggregato" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const cedola = url.searchParams.get("cedola");
        if (!cedola) return jsonResponse({ error: "cedola è obbligatoria" }, 400);
        const all = await rpnFetchAllPagesAsUser(user.id, `/prenotazione/le-mie-prenotazione/cedola/${cedola}/details/?page_size=200`);
        return jsonResponse({ results: all });
      });
    }

    if (route === "prenotazione" && req.method === "POST") {
      return withRpnErrorHandling(async () => {
        const libreriaId = parts[1];
        if (!libreriaId) return jsonResponse({ error: "libreriaId mancante nell'URL (/rpn-sync/prenotazione/:libreriaId)" }, 400);
        const body = await req.json();
        const r = await rpnFetchAsUser(user.id, `/prenotazione/book-by-library/${libreriaId}/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await r.json().catch(() => ({}));
        return jsonResponse(data, r.status);
      });
    }

    if (route === "upload-prenotazioni" && req.method === "POST") {
      return withRpnErrorHandling(async () => {
        const confirmed = url.searchParams.get("confirmed") === "true";
        const incomingForm = await req.formData();
        const file = incomingForm.get("file") ?? incomingForm.get("csv_file");
        if (!file) return jsonResponse({ error: "File mancante (campo 'file' nel form-data)" }, 400);

        const token = await getRpnTokenForUser(user.id);
        const outgoingForm = new FormData();
        outgoingForm.append("csv_file", file as File);

        const r = await fetch(`${RPN_API_BASE}/prenotazione/upload-prenotazioni/upload/?confirmed=${confirmed}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: outgoingForm,
          client: rpnHttpClient(),
        } as RequestInit);
        const data = await r.json().catch(() => ({}));
        return jsonResponse(data, r.status);
      });
    }

    if (route === "rifornimento-accounts" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const stored = await getStoredCredentials(user.id);
        if (stored?.role !== "amministratore") {
          return jsonResponse({ error: "FORBIDDEN", message: "Funzione riservata agli account RPN con ruolo amministratore." }, 403);
        }
        const admin = adminClient();
        const { data, error } = await admin
          .from("rifornimento_accounts")
          .select("id, display_name, username, updated_at")
          .order("display_name");
        if (error) throw new Error("Errore lettura rifornimento_accounts: " + error.message);
        return jsonResponse({ accounts: data || [] });
      });
    }

    if (route === "rifornimento-accounts" && req.method === "POST") {
      return withRpnErrorHandling(async () => {
        const stored = await getStoredCredentials(user.id);
        if (stored?.role !== "amministratore") {
          return jsonResponse({ error: "FORBIDDEN", message: "Funzione riservata agli account RPN con ruolo amministratore." }, 403);
        }
        const body = await req.json().catch(() => ({}));
        const { id, displayName, username, password } = body;
        if (!id || !displayName || !username || !password) {
          return jsonResponse({ error: "id, displayName, username e password sono obbligatori" }, 400);
        }
        const admin = adminClient();
        const { error } = await admin.from("rifornimento_accounts").upsert({
          id, display_name: displayName, username, password,
          updated_at: new Date().toISOString(), updated_by: user.id,
        });
        if (error) throw new Error("Errore salvataggio rifornimento_accounts: " + error.message);
        return jsonResponse({ saved: true });
      });
    }

    if (route === "rifornimento-accounts" && req.method === "DELETE") {
      return withRpnErrorHandling(async () => {
        const stored = await getStoredCredentials(user.id);
        if (stored?.role !== "amministratore") {
          return jsonResponse({ error: "FORBIDDEN", message: "Funzione riservata agli account RPN con ruolo amministratore." }, 403);
        }
        const id = parts[1];
        if (!id) return jsonResponse({ error: "id mancante nell'URL" }, 400);
        const admin = adminClient();
        const { error } = await admin.from("rifornimento_accounts").delete().eq("id", id);
        if (error) throw new Error("Errore eliminazione rifornimento_accounts: " + error.message);
        return jsonResponse({ deleted: true });
      });
    }

    if (route === "rifornimento-cliente" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const accountId = url.searchParams.get("account");
      const customerCode = url.searchParams.get("customerCode");
      if (!accountId || !customerCode) {
        return jsonResponse({ error: "account e customerCode sono obbligatori" }, 400);
      }
      try {
        const data = await rifornimentoCustomerDetails(accountId, customerCode);
        return jsonResponse({ cliente: data });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-clienti-search" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const accountId = url.searchParams.get("account");
      const customerName = url.searchParams.get("customerName") || "";
      const city = url.searchParams.get("city") || "";
      if (!accountId || (!customerName && !city)) {
        return jsonResponse({ error: "account e almeno uno tra customerName/city sono obbligatori" }, 400);
      }
      try {
        const data = await rifornimentoCustomerSearch(accountId, customerName, city);
        return jsonResponse({ clienti: data });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-sales-conditions" && req.method === "POST") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const { account, customerCode, documentType, eans } = body;
      if (!account || !customerCode || !documentType || !Array.isArray(eans) || !eans.length) {
        return jsonResponse({ error: "account, customerCode, documentType e eans (non vuoto) sono obbligatori" }, 400);
      }
      try {
        const data = await rifornimentoSalesConditions(account, customerCode, documentType, eans);
        return jsonResponse({ conditions: data });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-order-status" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const account = url.searchParams.get("account");
      const batchIdParam = url.searchParams.get("batchId");
      const batchId = batchIdParam ? Number(batchIdParam) : NaN;
      if (!account || !Number.isFinite(batchId)) {
        return jsonResponse({ error: "account e batchId sono obbligatori" }, 400);
      }
      try {
        const session = await getRifSession(account);
        // Un solo tentativo, senza attesa: è il frontend a richiamare questa
        // rotta a intervalli (polling), non ha senso ritentare qui dentro.
        const orderNumber = await fetchRealOrderNumber(session, batchId, 1, 0);
        return jsonResponse({ orderNumber });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-order" && req.method === "POST") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const { account, customerCode, documentType, orderReference, notes, items, destination } = body;
      if (!account || !customerCode || !documentType || !Array.isArray(items) || !items.length) {
        return jsonResponse({ error: "account, customerCode, documentType e items (non vuoto) sono obbligatori" }, 400);
      }
      try {
        const result = await rifornimentoSubmitOrder(account, customerCode, documentType, orderReference, notes || "", items, destination || null);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-order-batch" && req.method === "POST") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const orders = body.orders;
      if (!Array.isArray(orders) || !orders.length) {
        return jsonResponse({ error: "orders (array non vuoto) è obbligatorio" }, 400);
      }
      if (orders.length > 100) {
        return jsonResponse({ error: "massimo 100 ordini per chiamata (dividi in blocchi più piccoli)" }, 400);
      }
      const results: Array<{ ok: boolean; batchId?: number; orderNumber?: string | null; error?: string }> = new Array(orders.length);
      const BATCH_CONCURRENCY = 8;
      let idx = 0;
      async function worker() {
        while (idx < orders.length) {
          const i = idx++;
          const o = orders[i];
          if (!o || !o.account || !o.customerCode || !o.documentType || !Array.isArray(o.items) || !o.items.length) {
            results[i] = { ok: false, error: "Ordine con dati mancanti (account/customerCode/documentType/items)" };
            continue;
          }
          try {
            const result = await rifornimentoSubmitOrder(o.account, o.customerCode, o.documentType, o.orderReference, o.notes || "", o.items, o.destination || null);
            results[i] = { ok: true, batchId: result.batchId, orderNumber: result.orderNumber };
          } catch (e) {
            results[i] = { ok: false, error: e instanceof Error ? e.message : String(e) };
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(BATCH_CONCURRENCY, orders.length) }, worker));
      return jsonResponse({ results });
    }

    if (route === "rifornimento-editore-routing" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const editoriParam = url.searchParams.get("editori") || "";
      const editori = editoriParam.split(",").map((e) => e.trim()).filter(Boolean);
      if (!editori.length) return jsonResponse({ routing: {} });
      try {
        const routing = await getEditoreRouting(editori);
        return jsonResponse({ routing });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "rifornimento-editore-probe" && req.method === "POST") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const { editore, ean, customerCode, documentType } = body;
      if (!editore || !ean || !customerCode || !documentType) {
        return jsonResponse({ error: "editore, ean, customerCode e documentType sono obbligatori" }, 400);
      }
      try {
        const result = await probeEditoreRouting(editore, ean, customerCode, documentType);
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "condizioni-librai-editori" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      try {
        const admin = adminClient();
        const { data, error } = await admin
          .from("rifornimento_editore_routing")
          .select("editore, account")
          .eq("status", "resolved")
          .order("editore");
        if (error) throw new Error("Errore lettura editori: " + error.message);
        return jsonResponse({ editori: data || [] });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "condizioni-librai-verifica" && req.method === "POST") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") {
        return jsonResponse({ error: "FORBIDDEN" }, 403);
      }
      const body = await req.json().catch(() => ({}));
      const { editore, account, customerCode } = body;
      if (!editore || !account || !customerCode) {
        return jsonResponse({ error: "editore, account e customerCode sono obbligatori" }, 400);
      }
      try {
        const result = await condizioniLibraiVerifica(user.id, account, customerCode, editore);
        return jsonResponse({ result });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "meli-connect" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const { username, password } = body;
      if (!username || !password) {
        return jsonResponse({ error: "username e password sono obbligatori" }, 400);
      }
      try {
        const { access, refresh, expiresIn } = await meliLoginV4(username, password);
        await storeMeliToken(user.id, username, access, refresh, expiresIn, password);
        return jsonResponse({ connected: true, username });
      } catch (e) {
        console.error("MELI login (GetToken) fallito:", e instanceof Error ? e.message : String(e));
        return jsonResponse({ error: "MELI_LOGIN_FAILED", message: e instanceof Error ? e.message : String(e) }, 401);
      }
    }

    if (route === "meli-connect-status" && req.method === "GET") {
      const stored = await getStoredMeliCredentials(user.id);
      if (!stored || (!(stored as any).access_token && !(stored as any).meli_password)) {
        return jsonResponse({ connected: false, username: null });
      }
      try {
        await getMeliAccessToken(user.id);
        return jsonResponse({ connected: true, username: stored.meli_username ?? null });
      } catch (_e) {
        return jsonResponse({ connected: false, username: stored.meli_username ?? null });
      }
    }

    if (route === "meli-disconnect" && req.method === "POST") {
      await clearMeliCredentials(user.id);
      return jsonResponse({ connected: false });
    }

    const withMeliErrorHandling = async (fn: () => Promise<Response>) => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof Error && e.message === "MELI_NOT_CONNECTED") {
          return jsonResponse({ error: "MELI_NOT_CONNECTED", message: "Account Messaggerie Libri non collegato o sessione scaduta: ricollegalo in Consultazione Titoli." }, 428);
        }
        throw e;
      }
    };

    if (route === "titoli-search" && req.method === "GET") {
      return withMeliErrorHandling(async () => {
        const query = url.searchParams.get("query") || "";
        if (!query) return jsonResponse({ error: "query è obbligatoria" }, 400);
        const r = await meliFetchAsUser(user.id, `/titoli/title?search=${encodeURIComponent(query)}&pageIndex=1`);
        const data = await r.json().catch(() => ({}));
        const titles = Array.isArray(data.titles) ? data.titles : [];
        const mapped = titles.map((t: any) => ({
          ean: t.ean ?? "",
          title: t.title ?? t.bibliographicTitle ?? "",
          author: t.author ?? t.bibliographicAuthor ?? "",
          publisher: typeof t.publisher === "string" ? t.publisher : (t.publisher?.description ?? ""),
          series: typeof t.editorialSeries === "string" ? t.editorialSeries : (t.editorialSeries?.description ?? ""),
          price: t.price ?? null,
          launchDate: t.launchDate ?? "",
          availability: t.availability ?? "",
        }));
        const availabilityMap = await attachAvailability(user.id, mapped);
        const enriched = mapped.map((t: any) => ({
          ...t,
          availability: availabilityMap.has(t.ean) ? availabilityMap.get(t.ean) : (t.availability || null),
        }));
        return jsonResponse({ titles: enriched });
      });
    }

    if (route === "titoli-detail" && req.method === "GET") {
      return withMeliErrorHandling(async () => {
        const ean = url.searchParams.get("ean");
        if (!ean) return jsonResponse({ error: "ean è obbligatorio" }, 400);
        const [searchRes, availRes] = await Promise.all([
          meliFetchAsUser(user.id, `/titoli/title?search=${encodeURIComponent(ean)}&pageIndex=1`),
          meliFetchAsUser(user.id, `/titoli/Title/${encodeURIComponent(ean)}/availability`),
        ]);
        const searchData = await searchRes.json().catch(() => ({}));
        const availData = await availRes.json().catch(() => ({}));
        const t = (Array.isArray(searchData.titles) ? searchData.titles : [])[0] || {};
        const title = t.title ?? t.bibliographicTitle ?? "";
        const anagrafica = {
          title,
          author: t.author ?? t.bibliographicAuthor ?? "",
          publisher: typeof t.publisher === "string" ? t.publisher : (t.publisher?.description ?? ""),
          series: typeof t.editorialSeries === "string" ? t.editorialSeries : (t.editorialSeries?.description ?? ""),
          launchDate: t.launchDate ?? "",
          price: t.price ?? null,
          saleStatus: t.articleSaleStatus?.description ?? "",
        };
        const rows = Array.isArray(availData) ? availData : (availData.rows ?? availData.availability ?? []);
        const availability = rows.map((r: any) => {
          const giacenza = r.unrestrictedUseStockQuantity ?? null;
          const impegnato = r.committedQuantity ?? null;
          const prenotatoClienti = r.bookedQuantity ?? null;
          const disponibilita = (Number(giacenza) || 0) - (Number(impegnato) || 0) - (Number(prenotatoClienti) || 0);
          return {
            plant: r.plant?.code ?? r.plant?.description ?? "",
            warehouse: r.warehouse?.code ?? r.warehouse?.description ?? "",
            lot: r.batchNumber ?? "",
            giacenza,
            impegnato,
            prenotatoClienti,
            disponibilita,
            raw: r,
          };
        });
        const normalizePlant = (v: unknown) => String(v ?? "").trim().replace(/^0+(?=\d)/, "");
        const plants11o21 = new Set(["11", "21"]);
        const matchedRows = availability.filter((row: any) => plants11o21.has(normalizePlant(row.plant)));
        let availabilityTotal = matchedRows.reduce((s: number, row: any) => s + (Number(row.disponibilita) || 0), 0);
        let availabilityTotalFallback = false;
        if (matchedRows.length === 0 && availability.length > 0) {
          availabilityTotal = availability.reduce((s: number, row: any) => s + (Number(row.disponibilita) || 0), 0);
          availabilityTotalFallback = true;
          console.warn(`[titoli-detail] EAN ${ean}: nessuna riga con magazzino 11/21 (plant grezzi=${JSON.stringify(availability.map((r: any) => r.plant))}), uso somma di tutti i magazzini come fallback (${availabilityTotal})`);
        }
        return jsonResponse({ title, anagrafica, availability, availabilityTotal, availabilityTotalFallback });
      });
    }

    if (route === "lanci-list" && req.method === "GET") {
      return withMeliErrorHandling(async () => {
        const anno = url.searchParams.get("anno") || String(new Date().getFullYear());
        const stato = url.searchParams.get("stato") || "open";
        const pageIndex = url.searchParams.get("pageIndex") || "1";
        const r = await meliFetchAsUser(
          user.id,
          `/titoli/launch?pageIndex=${encodeURIComponent(pageIndex)}&launchStatus=${encodeURIComponent(stato)}&orderDirection=asc&launchYear=${encodeURIComponent(anno)}`
        );
        const data = await r.json().catch(() => ({}));
        return jsonResponse(data, r.status);
      });
    }

    if (route === "lanci-detail" && req.method === "GET") {
      return withMeliErrorHandling(async () => {
        const anno = url.searchParams.get("anno");
        const numero = url.searchParams.get("numero");
        if (!anno || !numero) return jsonResponse({ error: "anno e numero sono obbligatori" }, 400);
        const r = await meliFetchAsUser(user.id, `/titoli/launch/${encodeURIComponent(anno)}/${encodeURIComponent(numero)}`);
        const data = await r.json().catch(() => ({}));
        return jsonResponse(data, r.status);
      });
    }

    if (route === "verifica-ordini-totali" && req.method === "POST") {
      const stored = await getStoredMeliCredentials(user.id);
      if (!stored?.meli_username || !stored?.meli_password) {
        return jsonResponse({ error: "MELI_NOT_CONNECTED", message: "Account Messaggerie Libri non collegato o sessione scaduta: ricollegalo in Consultazione Titoli." }, 428);
      }
      const body = await req.json().catch(() => ({}));
      try {
        const data = await pocFetchTotali(stored.meli_username, stored.meli_password, body.filterModel, body.periodPreset);
        return jsonResponse(data);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "verifica-ordini-righe" && req.method === "POST") {
      const stored = await getStoredMeliCredentials(user.id);
      if (!stored?.meli_username || !stored?.meli_password) {
        return jsonResponse({ error: "MELI_NOT_CONNECTED", message: "Account Messaggerie Libri non collegato o sessione scaduta: ricollegalo in Consultazione Titoli." }, 428);
      }
      const body = await req.json().catch(() => ({}));
      const startRow = Number.isFinite(Number(body.startRow)) ? Number(body.startRow) : 0;
      const endRow = Number.isFinite(Number(body.endRow)) ? Number(body.endRow) : 100;
      try {
        const data = await pocFetchRighe(stored.meli_username, stored.meli_password, startRow, endRow, body.filterModel, body.sortModel, body.periodPreset);
        return jsonResponse(data);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "verifica-ordini-filtri" && req.method === "POST") {
      const stored = await getStoredMeliCredentials(user.id);
      if (!stored?.meli_username || !stored?.meli_password) {
        return jsonResponse({ error: "MELI_NOT_CONNECTED", message: "Account Messaggerie Libri non collegato o sessione scaduta: ricollegalo in Consultazione Titoli." }, 428);
      }
      const body = await req.json().catch(() => ({}));
      if (!body.field) return jsonResponse({ error: "field è obbligatorio" }, 400);
      try {
        const data = await pocFetchFilterValues(stored.meli_username, stored.meli_password, body.field, body.search || "");
        return jsonResponse(data);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "verifica-ordini-dettaglio" && req.method === "POST") {
      const stored = await getStoredMeliCredentials(user.id);
      if (!stored?.meli_username || !stored?.meli_password) {
        return jsonResponse({ error: "MELI_NOT_CONNECTED", message: "Account Messaggerie Libri non collegato o sessione scaduta: ricollegalo in Consultazione Titoli." }, 428);
      }
      const body = await req.json().catch(() => ({}));
      if (!body.nOrdine) return jsonResponse({ error: "nOrdine è obbligatorio" }, 400);
      try {
        const data = await pocFetchDettaglioOrdine(stored.meli_username, stored.meli_password, body.nOrdine);
        return jsonResponse(data);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "monitor-carichi-vendors" && req.method === "GET") {
      return withMeliErrorHandling(async () => {
        const r = await meliFetchAsUser(user.id, "/titoli/vendor");
        const data = await r.json().catch(() => ([]));
        return jsonResponse({ vendors: data });
      });
    }

    if (route === "monitor-carichi-binders" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") return jsonResponse({ error: "FORBIDDEN" }, 403);
      try {
        const data = await monitorCarichiTryAccounts((accountId) => monitorCarichiFetchBinders(accountId));
        return jsonResponse({ binders: data });
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    if (route === "monitor-carichi-export" && req.method === "GET") {
      const stored = await getStoredCredentials(user.id);
      if (stored?.role !== "amministratore") return jsonResponse({ error: "FORBIDDEN" }, 403);
      const qp = url.searchParams;
      const params = new URLSearchParams();
      for (const key of ["loadEndDateFrom", "loadEndDateTo", "loadType", "billOfLading", "shippingAdviceNumber"]) {
        const v = qp.get(key);
        if (v) params.set(key, v);
      }
      const ean = qp.get("eanCode") || qp.get("ean");
      if (ean) params.set("eanCode", ean);
      for (const v of qp.getAll("senderCode")) params.append("senderCode", v);
      for (const v of qp.getAll("binder")) params.append("binder", v);
      try {
        const result = await monitorCarichiTryAccounts((accountId) => monitorCarichiFetchExcel(accountId, params));
        return jsonResponse(result);
      } catch (e) {
        return jsonResponse({ error: e instanceof Error ? e.message : String(e) }, 502);
      }
    }

    return jsonResponse({ error: `Rotta non trovata: ${route}` }, 404);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: message }, 401);
  }
});
