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
  if (!_rpnHttpClient) _rpnHttpClient = Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] });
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
  return new Response(JSON.stringify(data), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}
function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

// ---- gestione token RPN (stessa logica di rpn-sync, condivide la tabella rpn_credentials) ----
async function rpnLoginWithCredentials(username: string, password: string) {
  const res = await rpnRawFetch(`/account/token/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
  if (!res.ok) throw new Error(`Login RPN fallito (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  const refresh = data.refresh ?? data.refreshToken ?? null;
  if (!access) throw new Error("Login RPN: risposta senza token");
  return { access, refresh };
}
async function rpnRefresh(refreshToken: string) {
  const res = await rpnRawFetch(`/account/token/refresh/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh: refreshToken }) });
  if (!res.ok) throw new Error(`Refresh RPN fallito (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const access = data.access ?? data.accessToken ?? data.token;
  const refresh = data.refresh ?? data.refreshToken ?? refreshToken;
  if (!access) throw new Error("Refresh RPN: risposta senza token");
  return { access, refresh };
}
function decodeRpnRole(accessToken: string): string | null {
  try { return JSON.parse(atob(accessToken.split(".")[1]))?.user?.role ?? null; } catch (_e) { return null; }
}
async function getStoredCredentials(userId: string) {
  const { data, error } = await adminClient().from("rpn_credentials")
    .select("access_token, refresh_token, expires_at, role, rpn_username, rpn_password, refreshing_until, login_backoff_until")
    .eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Errore lettura rpn_credentials: " + error.message);
  return data;
}
async function storeCredentials(userId: string, username: string | null, access: string, refresh: string | null, password?: string) {
  let expiresAt: string | null = null;
  try { const p = JSON.parse(atob(access.split(".")[1])); if (p.exp) expiresAt = new Date(p.exp * 1000).toISOString(); } catch (_e) { /* */ }
  const row: Record<string, unknown> = { user_id: userId, access_token: access, refresh_token: refresh, expires_at: expiresAt, role: decodeRpnRole(access), refreshing_until: null, login_backoff_until: null, updated_at: new Date().toISOString() };
  if (username) row.rpn_username = username;
  if (password) row.rpn_password = password;
  await adminClient().from("rpn_credentials").upsert(row);
}
async function tryAcquireRefreshLock(userId: string): Promise<boolean> {
  const until = new Date(Date.now() + 20_000).toISOString();
  const nowIso = new Date().toISOString();
  const { data, error } = await adminClient().from("rpn_credentials").update({ refreshing_until: until }).eq("user_id", userId)
    .or(`refreshing_until.is.null,refreshing_until.lt.${nowIso}`).select("user_id");
  if (error) throw new Error("Errore lock rpn_credentials: " + error.message);
  return !!(data && data.length);
}
async function waitForFreshToken(userId: string, prev: string | null, maxWaitMs = 12_000): Promise<string | null> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise((r) => setTimeout(r, 500));
    const s = await getStoredCredentials(userId);
    if (!s) return null;
    if (s.access_token && s.access_token !== prev) return s.access_token as string;
    if (!(s.refreshing_until && new Date(s.refreshing_until).getTime() > Date.now())) return null;
  }
  return null;
}
async function setLoginBackoff(userId: string, ms = 5 * 60_000) {
  await adminClient().from("rpn_credentials").update({ login_backoff_until: new Date(Date.now() + ms).toISOString() }).eq("user_id", userId);
}
async function getRpnTokenForUser(userId: string): Promise<string> {
  const stored = await getStoredCredentials(userId);
  if (!stored) throw new Error("RPN_NOT_CONNECTED");
  const row = stored as any;
  const expiresSoon = !stored.access_token || (stored.expires_at && new Date(stored.expires_at).getTime() - 60_000 < Date.now());
  if (!expiresSoon) return stored.access_token;
  if (row.login_backoff_until && new Date(row.login_backoff_until).getTime() > Date.now()) throw new Error("RPN_NOT_CONNECTED");
  const gotLock = await tryAcquireRefreshLock(userId);
  if (!gotLock) {
    const fresh = await waitForFreshToken(userId, row.access_token ?? null);
    if (fresh) return fresh;
    await tryAcquireRefreshLock(userId);
  }
  try {
    if (row.refresh_token) {
      try { const { access, refresh } = await rpnRefresh(row.refresh_token); await storeCredentials(userId, null, access, refresh); return access; }
      catch (e) { console.error("refresh fallito", e instanceof Error ? e.message : String(e)); }
    }
    if (row.rpn_username && row.rpn_password) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try { const { access, refresh } = await rpnLoginWithCredentials(row.rpn_username, row.rpn_password); await storeCredentials(userId, row.rpn_username, access, refresh, row.rpn_password); return access; }
        catch (e) { console.error(`re-login ${attempt}/2 fallito`, e instanceof Error ? e.message : String(e)); if (attempt < 2) await new Promise((r) => setTimeout(r, 800)); }
      }
    }
    await setLoginBackoff(userId);
    throw new Error("RPN_NOT_CONNECTED");
  } finally {
    await adminClient().from("rpn_credentials").update({ refreshing_until: null }).eq("user_id", userId);
  }
}
async function rpnFetchAsUser(userId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getRpnTokenForUser(userId);
  return rpnRawFetch(path, { ...init, headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` } });
}
async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Header Authorization mancante");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}

// ============================================================
// rpn-clienti-sync v1 — copia l'anagrafica clienti RPN su Supabase (anagrafiche_clienti)
//   POST /rpn-clienti-sync/sync   -> esegue la sincronizzazione
//   GET  /rpn-clienti-sync/status -> ultimo esito
// Usa sempre le credenziali RPN di un amministratore (preferito SIMOLA.A).
// ============================================================
const SYNC_ADMIN_PREFERITO = "SIMOLA.A";
const MIN_INTERVALLO_MS = 10 * 60_000;

async function getSyncUserId(): Promise<string> {
  const { data, error } = await adminClient().from("rpn_credentials").select("user_id, rpn_username").eq("role", "amministratore").not("rpn_password", "is", null);
  if (error) throw new Error("Errore lettura credenziali admin: " + error.message);
  if (!data || !data.length) throw new Error("Nessuna utenza RPN amministratore con password salvata");
  const pref = data.find((r: any) => r.rpn_username === SYNC_ADMIN_PREFERITO);
  return (pref ?? data[0]).user_id;
}
function norm(s: unknown): string { return String(s ?? "").trim().toLowerCase().replace(/\s+/g, " "); }

async function eseguiSync(origine: string) {
  const admin = adminClient();
  const t0 = Date.now();
  const { data: logRow } = await admin.from("anagrafiche_clienti_sync_log").insert({ origine, esito: "in_corso" }).select("id, started_at").single();
  const logId = logRow?.id;
  try {
    const userId = await getSyncUserId();

    const gr = await rpnFetchAsUser(userId, "/filter-list/gruppo-list/");
    if (!gr.ok) throw new Error(`gruppo-list RPN ${gr.status}`);
    const gruppi: any[] = await gr.json();
    const gruppoByDesc = new Map<string, string>();
    for (const g of gruppi) gruppoByDesc.set(norm(g.groupDesc), String(g.groupId));

    const clienti: any[] = [];
    let path: string | null = `/clienti/?page=1&page_size=10000`;
    let guard = 0;
    while (path && guard < 200) {
      guard++;
      const r = await rpnFetchAsUser(userId, path);
      if (!r.ok) throw new Error(`clienti RPN ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const d = await r.json();
      clienti.push(...(d.results ?? []));
      path = d.next ? String(d.next).replace(RPN_API_BASE, "") : null;
    }
    if (clienti.length < 100) throw new Error(`Solo ${clienti.length} clienti ricevuti da RPN: sync annullata per sicurezza`);

    const { data: agenti } = await admin.from("agenti_pde").select("rpn_username, nome, cognome, codice_agente");
    const codiciByNome = new Map<string, string[]>();
    const add = (k: string, c: string | null) => { if (!k || !c) return; const a = codiciByNome.get(k) ?? []; if (!a.includes(c)) a.push(c); codiciByNome.set(k, a); };
    for (const a of agenti ?? []) { add(norm(`${a.nome ?? ""} ${a.cognome ?? ""}`), a.codice_agente); add(norm(a.rpn_username), a.codice_agente); }

    const nowIso = new Date().toISOString();
    const byCode = new Map<string, any>();
    const nonMappati = new Set<string>();
    for (const c of clienti) {
      const nomi: string[] = (c.agenti ?? []).map((a: any) => String(a.name ?? "").trim()).filter(Boolean);
      const codici = [...new Set(nomi.flatMap((n) => { const x = codiciByNome.get(norm(n)); if (!x) nonMappati.add(n); return x ?? []; }))];
      const code = String(c.code ?? "").trim();
      if (!code) continue;
      byCode.set(code, {
        codice_cliente: code, rpn_id: c.id ?? null, ragione_sociale: c.name ?? null, indirizzo: c.street ?? null,
        cap: c.poBox ?? null, citta: c.city ?? null, provincia: c.district ?? null, regione: c.regione ?? null,
        partita_iva: c.vatId ?? null, gruppo_codice: gruppoByDesc.get(norm(c.groupId)) ?? null, gruppo_desc: c.groupId ?? null,
        stato: c.statusId ?? null, motivo: c.motivo || null, agenti: nomi, agenti_codici: codici, synced_at: nowIso,
      });
    }
    const finali = [...byCode.values()];
    for (let i = 0; i < finali.length; i += 1000) {
      const { error } = await admin.from("anagrafiche_clienti").upsert(finali.slice(i, i + 1000), { onConflict: "codice_cliente" });
      if (error) throw new Error("Upsert anagrafiche_clienti: " + error.message);
    }
    const { count: rimossi, error: delErr } = await admin.from("anagrafiche_clienti").delete({ count: "exact" }).lt("synced_at", nowIso);
    if (delErr) throw new Error("Pulizia anagrafiche_clienti: " + delErr.message);

    const esito = {
      esito: "ok", n_clienti: finali.length, n_rimossi: rimossi ?? 0, finished_at: new Date().toISOString(),
      errore: nonMappati.size ? `Agenti RPN senza codice in agenti_pde: ${[...nonMappati].join(", ")}` : null,
    };
    if (logId) await admin.from("anagrafiche_clienti_sync_log").update(esito).eq("id", logId);
    return { ...esito, durata_ms: Date.now() - t0 };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (logId) await admin.from("anagrafiche_clienti_sync_log").update({ esito: "errore", errore: msg, finished_at: new Date().toISOString() }).eq("id", logId);
    throw e;
  }
}

async function ultimoSync() {
  const { data } = await adminClient().from("anagrafiche_clienti_sync_log").select("*").order("started_at", { ascending: false }).limit(1).maybeSingle();
  return data;
}
async function isAdmin(userId: string): Promise<boolean> {
  const { data } = await adminClient().from("rpn_credentials").select("role").eq("user_id", userId).maybeSingle();
  return data?.role === "amministratore";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    const url = new URL(req.url);
    const route = url.pathname.replace(/^\/rpn-clienti-sync\/?/, "").split("/").filter(Boolean)[0] || "";
    let userId: string | null = null;
    try { userId = (await requireUser(req)).id; } catch (_e) { userId = null; }

    if (route === "status" && req.method === "GET") return jsonResponse({ ultimo: await ultimoSync() });

    if (route === "sync" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      if (!userId && body?.origine !== "cron") return jsonResponse({ error: "Utente non autenticato" }, 401);
      const admin = userId ? await isAdmin(userId) : false;
      const last = await ultimoSync();
      if (last?.esito === "in_corso" && Date.now() - new Date(last.started_at).getTime() < 3 * 60_000) {
        return jsonResponse({ esito: "in_corso", message: "Sincronizzazione gia in corso" }, 409);
      }
      if (!admin && last?.esito === "ok" && last.finished_at && Date.now() - new Date(last.finished_at).getTime() < MIN_INTERVALLO_MS) {
        return jsonResponse({ esito: "recente", message: "Anagrafica aggiornata da meno di 10 minuti", ultimo: last });
      }
      return jsonResponse(await eseguiSync(userId ? `utente:${userId}` : "cron"));
    }
    return jsonResponse({ error: "Rotta non trovata" }, 404);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("rpn-clienti-sync errore:", msg);
    if (msg === "RPN_NOT_CONNECTED") return jsonResponse({ error: "RPN_NOT_CONNECTED", message: "Credenziali RPN amministratore non valide o scadute" }, 428);
    return jsonResponse({ error: msg }, 500);
  }
});
