import { createClient } from "jsr:@supabase/supabase-js@2";

const RPN_API_BASE = "https://pde-rpn.feltrinelli.it/api";

// Stesso workaround TLS già usato in rpn-sync (catena certificati Sectigo incompleta lato RPN).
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

// Riusa le stesse credenziali RPN salvate da rpn-sync (tabella rpn_credentials,
// popolata quando l'utente collega il proprio account RPN in Prenota/BookUp).
async function getStoredRpnCredentials(userId: string) {
  const admin = adminClient();
  const { data, error } = await admin
    .from("rpn_credentials")
    .select("access_token, expires_at, rpn_username, rpn_password")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Errore lettura rpn_credentials: " + error.message);
  return data;
}

async function storeFreshToken(userId: string, access: string) {
  const admin = adminClient();
  let expiresAt: string | null = null;
  try {
    const payload = JSON.parse(atob(access.split(".")[1]));
    if (payload.exp) expiresAt = new Date(payload.exp * 1000).toISOString();
  } catch (_e) { /* ignore */ }
  await admin.from("rpn_credentials").update({
    access_token: access,
    expires_at: expiresAt,
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
}

async function rpnLoginWithCredentials(username: string, password: string): Promise<string> {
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
  if (!access) throw new Error("Login RPN: risposta senza campo access/token riconoscibile: " + JSON.stringify(data));
  return access;
}

// Ottiene un access token RPN valido per l'utente: riusa quello salvato se non
// è in scadenza, altrimenti rifà il login con le credenziali RPN salvate.
async function getRpnToken(userId: string): Promise<string> {
  const stored = await getStoredRpnCredentials(userId);
  if (!stored) throw new Error("RPN_NOT_CONNECTED");
  const expiresSoon = !stored.access_token || (stored.expires_at && new Date(stored.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return stored.access_token as string;
  if (!stored.rpn_username || !stored.rpn_password) throw new Error("RPN_NOT_CONNECTED");
  const access = await rpnLoginWithCredentials(stored.rpn_username, stored.rpn_password);
  await storeFreshToken(userId, access);
  return access;
}

async function rpnFetchAsUser(userId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getRpnToken(userId);
  return rpnRawFetch(path, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
  });
}

// Recupera TUTTE le pagine di trasmissione_list per un lancio (numero già ×10,
// es. 380 per il lancio 38.0), concatenando titleSet e restituendo i metadati
// di testata (number, numeroTitoliIscritti, valoreLancio) presi dalla prima pagina.
async function fetchTrasmissioneList(userId: string, lancioCode: string) {
  let page = 1;
  let titoli: any[] = [];
  let meta: any = null;
  const guard = 30;
  while (page <= guard) {
    const res = await rpnFetchAsUser(userId, `/prenotazione/trasmissione/trasmissione_list/?lancio=${encodeURIComponent(lancioCode)}&page=${page}`);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Errore RPN (${res.status}) su trasmissione_list pagina ${page}: ${text}`);
    }
    const data = await res.json();
    if (page === 1) {
      meta = {
        id: data.id ?? null,
        number: data.number ?? Number(lancioCode),
        numeroTitoliIscritti: data.numeroTitoliIscritti ?? null,
        valoreLancio: data.valoreLancio ?? null,
      };
    }
    const set = Array.isArray(data.titleSet) ? data.titleSet : [];
    titoli = titoli.concat(set);
    if (set.length < 50) break;
    page++;
  }
  return { ...meta, titoli };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  try {
    const user = await requireUser(req);
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/rpn-trasmissione\/?/, "").split("/").filter(Boolean);
    const route = parts[0] || "";

    const withRpnErrorHandling = async (fn: () => Promise<Response>) => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof Error && e.message === "RPN_NOT_CONNECTED") {
          return jsonResponse({ error: "RPN_NOT_CONNECTED", message: "Account RPN non collegato: ricollega il tuo account RPN in BookUp." }, 428);
        }
        throw e;
      }
    };

    if (route === "trasmissione-list" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const lancioCode = url.searchParams.get("lancio"); // già ×10, es. 380 per il lancio 38.0
        if (!lancioCode) return jsonResponse({ error: "lancio è obbligatorio (numero ×10, es. 380 per il lancio 38)" }, 400);
        const data = await fetchTrasmissioneList(user.id, lancioCode);
        return jsonResponse(data);
      });
    }

    // Invio reale a Messaggerie: POST { bookings: [{ean, cedola_name}], ritrasmetti?: boolean }
    // Trovato ispezionando il bundle JS di RPN (lanciService.setTransmissionePage):
    // POST /prenotazione/trasmissione/transmis/?[ritrasmetti=true]  body: { bookings: [...] }
    if (route === "trasmetti" && req.method === "POST") {
      return withRpnErrorHandling(async () => {
        const body = await req.json().catch(() => null);
        if (!body || !Array.isArray(body.bookings) || body.bookings.length === 0) {
          return jsonResponse({ error: "Body non valido: atteso { bookings: [{ean, cedola_name}, ...] }" }, 400);
        }
        for (const b of body.bookings) {
          if (!b || typeof b.ean !== "string" || typeof b.cedola_name !== "string") {
            return jsonResponse({ error: "Ogni booking deve avere ean e cedola_name come stringhe" }, 400);
          }
        }
        const filter = body.ritrasmetti ? "ritrasmetti=true" : "";
        const res = await rpnFetchAsUser(user.id, `/prenotazione/trasmissione/transmis/?${filter}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookings: body.bookings }),
        } as RequestInit);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return jsonResponse(data, res.status);
        return jsonResponse(data);
      });
    }

    // Elenco delle cedole extra (fuori dal ciclo settimanale dei lanci).
    // Fonte: /prenotazione/titolo-tab/cedola-extra-list/ — usata dalla sezione
    // Consultazione Titoli di RPN, non da Trasmissione: non contiene dati di
    // prenotato/trasmesso, solo l'anagrafica delle cedole.
    if (route === "cedole-extra-list" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const res = await rpnFetchAsUser(user.id, `/prenotazione/titolo-tab/cedola-extra-list/`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return jsonResponse(data, res.status);
        return jsonResponse({ cedole: Array.isArray(data) ? data : [] });
      });
    }

    // Titoli di una singola cedola (extra o meno), con ricerca server-side per
    // titolo. Dati di catalogo (ean, titolo, autore, editore, prezzo) — NIENTE
    // prenotato/trasmesso/stato: quell'informazione esiste solo per i lanci
    // settimanali (trasmissione_list), non per le cedole extra.
    if (route === "titoli-cedola" && req.method === "GET") {
      return withRpnErrorHandling(async () => {
        const cedolaId = url.searchParams.get("cedolaId");
        if (!cedolaId) return jsonResponse({ error: "cedolaId è obbligatorio" }, 400);
        const titoloSearch = url.searchParams.get("titolo") || "";
        const qs = titoloSearch ? `?titolo=${encodeURIComponent(titoloSearch)}` : "";
        let path: string | null = `/prenotazione/titolo-tab/${encodeURIComponent(cedolaId)}/titolo/${qs}`;
        let results: any[] = [];
        let guard = 0;
        while (path && guard < 40) {
          guard++;
          const res: Response = await rpnFetchAsUser(user.id, path);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) return jsonResponse(data, res.status);
          results = results.concat(Array.isArray(data.results) ? data.results : []);
          const next = data.next as string | null;
          path = next ? next.replace(RPN_API_BASE, "") : null;
        }
        // RPN, su questo endpoint, a volte restituisce i campi con l'iniziale
        // maiuscola (Ean/Titolo/Autore/Editore/Prezzo) invece che minuscola —
        // stessa incoerenza già vista e gestita in rpn-sync (route all-titoli).
        // Senza questo fallback, titolo/autore/editore arrivano vuoti al client.
        const normalized = results.map((t: any) => ({
          ean: t.ean ?? t.Ean ?? "",
          titolo: t.titolo ?? t.Titolo ?? "",
          autore: t.autore ?? t.Autore ?? "",
          editore: t.editore ?? t.Editore ?? "",
          prezzo: Number(t.prezzo ?? t.Prezzo ?? 0),
        }));
        return jsonResponse({ titoli: normalized });
      });
    }

    return jsonResponse({ error: `Rotta non trovata: ${route}` }, 404);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: message }, 401);
  }
});
