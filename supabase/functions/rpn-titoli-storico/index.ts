// Funzione dedicata e minimale: recupera i titoli di una cedola RPN anche
// quando la cedola non è più fra quelle attive in "titolo-tab" (es. chiusa),
// leggendo lo storico prenotazioni aggregato per cedola.
// Duplica (in versione ridotta) la sola logica di autenticazione/token RPN
// già presente in rpn-sync, per non dover ritoccare quella funzione più
// grande e delicata (usata anche da MELI/rifornimento/ordini).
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
  "Access-Control-Allow-Methods": "GET, OPTIONS",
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

async function setLoginBackoff(userId: string, ms = 5 * 60_000) {
  const admin = adminClient();
  const until = new Date(Date.now() + ms).toISOString();
  await admin.from("rpn_credentials").update({ login_backoff_until: until }).eq("user_id", userId);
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const user = await requireUser(req);
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/rpn-titoli-storico\/?/, "").split("/").filter(Boolean);
    const cedolaId = parts[0] || url.searchParams.get("cedolaId");
    if (!cedolaId) return jsonResponse({ error: "cedolaId mancante nell'URL" }, 400);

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

    return withRpnErrorHandling(async () => {
      const dettagli = await rpnFetchAllPagesAsUser(
        user.id,
        `/prenotazione/le-mie-prenotazione/cedola/${cedolaId}/details/?page_size=200`,
      );
      const raw_sample = dettagli[0] ?? null;
      const mappa = new Map<string, unknown>();
      for (const raw of dettagli as any[]) {
        const t = (raw && typeof raw.titolo === "object" && raw.titolo) ? raw.titolo
          : (raw && typeof raw.Titolo === "object" && raw.Titolo) ? raw.Titolo
          : raw;
        const ean = String(t?.ean ?? t?.Ean ?? raw?.ean ?? raw?.Ean ?? "").trim();
        if (!ean || mappa.has(ean)) continue;
        mappa.set(ean, {
          ean,
          titolo: t?.titolo ?? t?.Titolo ?? t?.nome ?? t?.Nome ?? raw?.titoloNome ?? "",
          autore: t?.autore ?? t?.Autore ?? "Nessuno",
          editore: t?.editore ?? t?.Editore ?? t?.editoreNome ?? t?.EditoreNome ?? "",
          prezzo: t?.prezzo ?? t?.Prezzo ?? raw?.prezzo ?? raw?.Prezzo ?? 0,
        });
      }
      return jsonResponse({ results: Array.from(mappa.values()), raw_sample, raw_count: dettagli.length });
    });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: message }, 401);
  }
});
