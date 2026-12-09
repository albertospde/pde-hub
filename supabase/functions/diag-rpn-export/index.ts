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

let _client: Deno.HttpClient | null = null;
function rpnHttpClient(): Deno.HttpClient {
  if (!_client) _client = Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] });
  return _client;
}
function rpnRawFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${RPN_API_BASE}${path}`, { ...init, client: rpnHttpClient() } as RequestInit);
}

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
function json(data: unknown, status = 200) { return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } }); }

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

async function getRpnToken(userId: string): Promise<string> {
  const admin = adminClient();
  const { data: stored, error } = await admin.from("rpn_credentials").select("access_token, expires_at, rpn_username, rpn_password").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Errore lettura rpn_credentials: " + error.message);
  if (!stored) throw new Error("RPN_NOT_CONNECTED");
  const expiresSoon = !stored.access_token || (stored.expires_at && new Date(stored.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return stored.access_token as string;
  if (!stored.rpn_username || !stored.rpn_password) throw new Error("RPN_NOT_CONNECTED");
  const res = await rpnRawFetch(`/account/token/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: stored.rpn_username, password: stored.rpn_password }) });
  if (!res.ok) throw new Error(`Login RPN fallito (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  if (!access) throw new Error("Login senza access token: " + JSON.stringify(data));
  let expiresAt: string | null = null;
  try { const p = JSON.parse(atob(access.split(".")[1])); if (p.exp) expiresAt = new Date(p.exp * 1000).toISOString(); } catch (_e) {}
  await admin.from("rpn_credentials").update({ access_token: access, expires_at: expiresAt, updated_at: new Date().toISOString() }).eq("user_id", userId);
  return access;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const user = await requireUser(req);
    const token = await getRpnToken(user.id);
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode") || "gero-list";

    if (mode === "gero-list") {
      const res = await rpnRawFetch(`/filter-list/gero-list/?page=pianifica`, { headers: { Authorization: `Bearer ${token}` } });
      const text = await res.text();
      return json({ status: res.status, contentType: res.headers.get("content-type"), body: text.slice(0, 3000) });
    }

    if (mode === "export") {
      const giro = url.searchParams.get("giro") || "32";
      const res = await rpnRawFetch(`/prenotazione/pianifica-visite/export-csv/?giro=${encodeURIComponent(giro)}&type=prenotati`, { headers: { Authorization: `Bearer ${token}` } });
      const buf = new Uint8Array(await res.arrayBuffer());
      const first = buf.slice(0, 32);
      const asText = new TextDecoder().decode(buf.slice(0, 400));
      return json({
        status: res.status,
        contentType: res.headers.get("content-type"),
        contentDisposition: res.headers.get("content-disposition"),
        byteLength: buf.length,
        firstBytesHex: Array.from(first).map(b => b.toString(16).padStart(2, "0")).join(" "),
        firstBytesAsText: asText,
      });
    }

    return json({ error: "mode sconosciuto" }, 400);
  } catch (err) {
    console.error(err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
