// rpn-titoli-cedola: elenco COMPLETO dei titoli di una cedola RPN per l'Import Cedola di GiroManager.
// Nato perché rpn-sync/titoli restituiva solo i primi 200 titoli (campagna Gallucci: 565 su RPN).
// Unisce: titolo-tab con paginazione robusta + EAN presenti solo nello storico prenotazioni.
// Header/autenticazione RPN copiati da rpn-sync v97 (non modificata).
import { createClient } from "jsr:@supabase/supabase-js@2";

const RPN_API_BASE = "https://pde-rpn.feltrinelli.it/api";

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

function extractPageItems(data: any): any[] {
  if (Array.isArray(data)) return data;
  return data.results ?? data.set ?? data.data ?? [];
}

// Titoli di una cedola (titolo-tab). RPN non restituisce sempre "next": con cedole grandi
// (es. campagna da 565 titoli) arrivavano solo i primi 200. Qui si chiede una pagina ampia e,
// se il totale dichiarato (count/total_pages) o una pagina "piena" indicano altre righe,
// si prosegue con ?page=N finché servono. Dedup per id/ean per sicurezza.
async function rpnFetchTitoliCedola(userId: string, cedolaId: string | number): Promise<any[]> {
  const token = await getRpnTokenForUser(userId);
  const base = `${RPN_API_BASE}/prenotazione/titolo-tab/${cedolaId}/titolo/`;
  const all: any[] = [];
  const seen = new Set<string>();
  const add = (items: any[]) => {
    let nuovi = 0;
    for (const t of items) {
      const k = String(t?.id ?? t?.pk ?? "") + "|" + String(t?.ean ?? t?.Ean ?? "");
      if (seen.has(k)) continue;
      seen.add(k); all.push(t); nuovi++;
    }
    return nuovi;
  };
  const get = async (url: string) => {
    const res: Response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, client: rpnHttpClient() } as RequestInit);
    if (!res.ok) throw new Error(`Errore RPN (${res.status}) su ${url}: ${await res.text()}`);
    return await res.json();
  };
  const PAGE_SIZE = 1000;
  const first = await get(`${base}?page_size=${PAGE_SIZE}&limit=${PAGE_SIZE}`);
  const firstItems = extractPageItems(first);
  add(firstItems);
  const count = Array.isArray(first) ? null : (Number(first.count ?? first.total ?? first.totalCount) || null);
  const totalPages = Array.isArray(first) ? null : (Number(first.total_pages ?? first.num_pages ?? first.totalPages) || null);
  let nextUrl: string | null = Array.isArray(first) ? null : (first.next ?? first.links?.next ?? null);
  const pageLen = firstItems.length;
  console.log("[titolo-tab] cedola", cedolaId, "tipo", Array.isArray(first) ? "array" : "obj", "chiavi", Array.isArray(first) ? "-" : Object.keys(first).join(","), "pageLen", pageLen, "count", count, "totalPages", totalPages, "next", nextUrl);

  // 1) "next" esplicito
  let guard = 0;
  while (nextUrl && guard < 100) {
    guard++;
    const u = nextUrl.startsWith("http") ? nextUrl : `${RPN_API_BASE}${nextUrl}`;
    const d = await get(u);
    add(extractPageItems(d));
    nextUrl = Array.isArray(d) ? null : (d.next ?? d.links?.next ?? null);
  }
  // 2) nessun next ma ci sono altre righe (count/total_pages) o pagina piena: ?page=N
  const servono = () => (count && all.length < count) || (totalPages && totalPages > 1) || (!count && !totalPages && pageLen > 0 && pageLen % 50 === 0);
  if (guard === 0 && servono()) {
    for (let page = 2; page <= 100; page++) {
      if (count && all.length >= count) break;
      if (totalPages && page > totalPages) break;
      let d: any;
      try { d = await get(`${base}?page=${page}&page_size=${PAGE_SIZE}`); } catch (e) { console.log("[titolo-tab] page", page, "errore", String(e).slice(0, 200)); break; } // 404 = pagine finite
      const nuovi = add(extractPageItems(d));
      console.log("[titolo-tab] page", page, "nuovi", nuovi, "tot", all.length);
      if (!nuovi) break;
    }
  }
  return all;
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

// Storico prenotazioni della cedola (le-mie-prenotazione/.../details): per le cedole chiuse
// titolo-tab restituisce 0 titoli, quindi è la fonte principale. RPN dichiara "count" (es. 565)
// ma non valorizza "next": si pagina esplicitamente con ?page=N finché si arriva a count.
async function rpnTitoliDaStorico(userId: string, cedolaId: string): Promise<any[]> {
  const token = await getRpnTokenForUser(userId);
  const base = `${RPN_API_BASE}/prenotazione/le-mie-prenotazione/cedola/${cedolaId}/details/`;
  const PAGE_SIZE = 200;
  const out: any[] = [];
  const visti = new Set<string>();
  let count: number | null = null;
  for (let page = 1; page <= 100; page++) {
    const res: Response = await fetch(`${base}?page=${page}&page_size=${PAGE_SIZE}`, { headers: { Authorization: `Bearer ${token}` }, client: rpnHttpClient() } as RequestInit);
    if (!res.ok) { console.log("[storico] page", page, "status", res.status, (await res.text()).slice(0, 200)); break; }
    const data = await res.json();
    if (page === 1 && !Array.isArray(data)) count = Number(data.count) || null;
    const items = extractPageItems(data);
    let nuovi = 0;
    for (const raw of items) {
      const t = (raw && typeof raw.titolo === "object" && raw.titolo) ? raw.titolo : raw;
      const ean = String(t?.ean ?? t?.Ean ?? raw?.ean ?? "").trim();
      if (!ean || visti.has(ean)) continue;
      visti.add(ean); nuovi++;
      out.push({
        ean,
        titolo: t?.titolo ?? t?.Titolo ?? t?.nome ?? raw?.titoloNome ?? "",
        autore: t?.autore ?? t?.Autore ?? "Nessuno",
        editore: t?.editore ?? t?.Editore ?? t?.editoreNome ?? "",
        prezzo: t?.prezzo ?? t?.Prezzo ?? raw?.prezzo ?? 0,
      });
    }
    console.log("[storico] page", page, "righe", items.length, "nuovi", nuovi, "tot", out.length, "count", count);
    if (!items.length || !nuovi) break;
    if (count && out.length >= count) break;
    if (!count && items.length < PAGE_SIZE) break;
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const user = await requireUser(req);
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/rpn-titoli-cedola\/?/, "").split("/").filter(Boolean);
    const cedolaId = parts[0] || url.searchParams.get("cedolaId");
    if (!cedolaId) return jsonResponse({ error: "cedolaId mancante nell'URL" }, 400);
    try {
      const elenco = await rpnFetchTitoliCedola(user.id, cedolaId);
      const eanVisti = new Set(elenco.map((t: any) => String(t?.ean ?? t?.Ean ?? "").trim()));
      let daStorico: any[] = [];
      try { daStorico = await rpnTitoliDaStorico(user.id, cedolaId); } catch (_e) { /* storico opzionale */ }
      const aggiunti: any[] = [];
      for (const t of daStorico) {
        if (!t.ean || eanVisti.has(t.ean)) continue;
        eanVisti.add(t.ean); aggiunti.push(t);
      }
      console.log("[rpn-titoli-cedola] cedola", cedolaId, "elenco", elenco.length, "storico righe", daStorico.length, "aggiunti", aggiunti.length);
      return jsonResponse({ results: [...elenco, ...aggiunti], da_elenco: elenco.length, da_storico: aggiunti.length });
    } catch (e) {
      if (e instanceof Error && e.message === "RPN_NOT_CONNECTED") {
        return jsonResponse({ error: "RPN_NOT_CONNECTED", message: "Account RPN non collegato o token scaduto: ricollega il tuo account RPN in Prenota." }, 428);
      }
      throw e;
    }
  } catch (err) {
    console.error(err);
    return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
