import { createClient } from "jsr:@supabase/supabase-js@2";

const RPN_API_BASE = "https://pde-rpn.feltrinelli.it/api";
const SUPABASE_URL = "https://tdflwenlylhctxssatax.supabase.co";

// Stesso workaround TLS di rpn-sync/rpn-trasmissione (catena certificati Sectigo incompleta lato RPN).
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
  if (!_rpnHttpClient) _rpnHttpClient = Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] });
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
  return new Response(JSON.stringify(data), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}

function adminClient() {
  return createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Header Authorization mancante");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(SUPABASE_URL, supabaseAnonKey, { global: { headers: { Authorization: authHeader } } });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}

// Stesso schema di rpn_credentials già usato da rpn-trasmissione: legge/rinfresca il
// token RPN riusando le credenziali collegate in BookUp. Richiede service role perché
// la tabella contiene rpn_password.
async function getRpnToken(userId: string): Promise<string> {
  const admin = adminClient();
  const { data: stored, error } = await admin
    .from("rpn_credentials")
    .select("access_token, expires_at, rpn_username, rpn_password")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Errore lettura rpn_credentials: " + error.message);
  if (!stored) throw new Error("RPN_NOT_CONNECTED");
  const expiresSoon = !stored.access_token || (stored.expires_at && new Date(stored.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return stored.access_token as string;
  if (!stored.rpn_username || !stored.rpn_password) throw new Error("RPN_NOT_CONNECTED");
  const res = await rpnRawFetch(`/account/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: stored.rpn_username, password: stored.rpn_password }),
  });
  if (!res.ok) throw new Error(`Login RPN fallito (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  if (!access) throw new Error("Login RPN senza access token: " + JSON.stringify(data));
  let expiresAt: string | null = null;
  try { const p = JSON.parse(atob(access.split(".")[1])); if (p.exp) expiresAt = new Date(p.exp * 1000).toISOString(); } catch (_e) { /* ignore */ }
  await admin.from("rpn_credentials").update({ access_token: access, expires_at: expiresAt, updated_at: new Date().toISOString() }).eq("user_id", userId);
  return access;
}

// Risolve l'id numerico interno di RPN per un giro a partire dalla label. Non
// tutti i "giri" seguono lo schema "GIRO N ANNO" (es. giri di test come
// "TEST 2026", senza il prefisso "GIRO "): proviamo prima una corrispondenza
// esatta col nome così com'è, e solo se fallisce tentiamo aggiungendo "GIRO "
// davanti (utile per label digitate a mano tipo "5 2026" -> "GIRO 5 2026").
async function resolveGiroId(token: string, giroLabel: string): Promise<{ id: number; nome: string }> {
  const res = await rpnRawFetch(`/filter-list/gero-list/?page=pianifica`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Errore gero-list RPN (${res.status}): ${await res.text()}`);
  const list: Array<{ id: number; nome: string }> = await res.json();
  const target = giroLabel.trim().toUpperCase();
  let match = list.find(g => (g.nome || "").trim().toUpperCase() === target);
  if (!match && !target.startsWith("GIRO ")) {
    const wanted = `GIRO ${target}`;
    match = list.find(g => (g.nome || "").trim().toUpperCase() === wanted);
  }
  if (!match) throw new Error(`Giro "${giroLabel}" non trovato su RPN (gero-list). Disponibili: ${list.map(g => g.nome).join(", ")}`);
  return match;
}

// Risolve l'id numerico interno di RPN per una cedola EXTRA a partire dal nome.
// Le cedole extra non hanno un giro associato su RPN: si cercano per nome esatto
// nell'elenco cedole (stesso pattern di resolveGiroId, ma su cedola-list).
// Il campo "N° Cedola" in GiroManager deve restare identico al nome su RPN
// perché questa corrispondenza funzioni (vedi EditModal in GiroManager.jsx).
async function resolveCedolaId(token: string, cedolaNome: string): Promise<{ id: number; nome: string }> {
  const res = await rpnRawFetch(`/filter-list/cedola-list/?page=pianifica`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Errore cedola-list RPN (${res.status}): ${await res.text()}`);
  const list: Array<Record<string, unknown>> = await res.json();
  const target = cedolaNome.trim().toUpperCase();
  const nomeOf = (c: Record<string, unknown>) => String(c.nome ?? c.descrizione ?? c.label ?? "").trim();
  const idOf = (c: Record<string, unknown>) => Number(c.id ?? c.codice ?? c.value);
  const match = list.find(c => nomeOf(c).toUpperCase() === target);
  if (!match) {
    throw new Error(`Cedola "${cedolaNome}" non trovata su RPN (cedola-list). Disponibili: ${list.map(nomeOf).join(", ")}`);
  }
  return { id: idOf(match), nome: nomeOf(match) };
}

// Funzione VOLUTAMENTE leggera: fa solo login RPN + download del file di export.
// NIENTE parsing/aggregazione qui (troppo pesante per una edge function con 80k+ righe) —
// quel lavoro resta nel browser, riusando l'identica pipeline già collaudata in
// ModuloPrenotato.jsx (handleFile -> preview -> import), solo con il file arrivato
// automaticamente invece che caricato a mano.
//
// Supporta due modalità, mutuamente esclusive:
//   - giro_label: giri normali (matcha su gero-list, export con ?giro=<id>)
//   - cedola_nome: cedole extra senza giro (matcha su cedola-list, export con ?cedola=<id>)
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const user = await requireUser(req);
    const url = new URL(req.url);
    const giroLabel = url.searchParams.get("giro_label");
    const cedolaNome = url.searchParams.get("cedola_nome");
    if (!giroLabel && !cedolaNome) {
      return jsonResponse({ error: "Serve giro_label (es. '5 2026') oppure cedola_nome (es. 'ABOCA RE CARLO')" }, 400);
    }

    let token: string;
    try {
      token = await getRpnToken(user.id);
    } catch (e) {
      if (e instanceof Error && e.message === "RPN_NOT_CONNECTED") {
        return jsonResponse({ error: "RPN_NOT_CONNECTED", message: "Account RPN non collegato: ricollega il tuo account RPN in BookUp." }, 428);
      }
      throw e;
    }

    let exportPath: string;
    let extraHeaders: Record<string, string>;
    if (giroLabel) {
      const giro = await resolveGiroId(token, giroLabel);
      exportPath = `/prenotazione/pianifica-visite/export-csv/?giro=${giro.id}&type=prenotati`;
      extraHeaders = { "X-Rpn-Giro-Id": String(giro.id), "X-Rpn-Giro-Nome": giro.nome };
    } else {
      const cedola = await resolveCedolaId(token, cedolaNome!);
      exportPath = `/prenotazione/pianifica-visite/export-csv/?cedola=${cedola.id}&type=prenotati`;
      extraHeaders = { "X-Rpn-Cedola-Id": String(cedola.id), "X-Rpn-Cedola-Nome": cedola.nome };
    }

    const exportRes = await rpnRawFetch(exportPath, { headers: { Authorization: `Bearer ${token}` } });
    if (!exportRes.ok) throw new Error(`Errore export RPN (${exportRes.status}): ${await exportRes.text()}`);

    // Passa i byte così come sono, senza toccarli: nessun parsing lato server.
    return new Response(exportRes.body, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        ...extraHeaders,
        "Content-Type": exportRes.headers.get("content-type") || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: message }, 500);
  }
});
