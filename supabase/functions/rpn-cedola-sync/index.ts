import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";

// ============================================================
// rpn-cedola-sync v5 — pubblica una cedola di GiroManager su RPN
//   POST /rpn-cedola-sync/preview  {n_cedola}                       -> cosa succederebbe + controlli pre-attivazione (nessuna scrittura)
//   POST /rpn-cedola-sync/apply    {n_cedola, data_inizio, data_fine} -> crea giro/cedola se mancano, aggancia/toglie titoli, ordina
//   POST /rpn-cedola-sync/activate {n_cedola, forza?}               -> attiva la cedola su RPN (visibile agli agenti)
//                                                                       bloccata (409) se i controlli hanno errori, salvo forza=true
//   POST /rpn-cedola-sync/cron     header x-cron-key                 -> ritenta i titoli non ancora in anagrafica RPN
// Fonte titoli: tabella `titoli` (n_cedola), ordinata come "Giri e Cedole": ranking editore → editore → posizione.
// Giro/cedola si creano dal pannello admin Django (l'API REST è in sola lettura per questi oggetti);
// aggancio, rimozione, ordinamento e attivazione passano dall'API REST (/api/cedola/{id}/...).
// Stato per cedola in `rpn_cedole_sync`. I titoli non in anagrafica RPN non si possono creare: restano in `mancanti`.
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
const httpClient = () => (_client ??= Deno.createHttpClient({ caCerts: [SECTIGO_OV_R36_INTERMEDIATE_PEM] }));

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const admin = (): SupabaseClient => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().toUpperCase();
const htmlText = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const itDate = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}/${m}/${y}`; };

// ─── Auth utente GiroManager ────────────────────────────────────────────────
async function requireUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth) throw new Error("Header Authorization mancante");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}
async function isAdmin(userId: string) {
  const sb = admin();
  const [{ data: up }, { data: rc }] = await Promise.all([
    sb.from("user_profiles").select("ruolo").eq("id", userId).maybeSingle(),
    sb.from("rpn_credentials").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  return String(up?.ruolo ?? "").toLowerCase() === "admin" || rc?.role === "amministratore";
}
async function credenziali(userId: string | null) {
  const sb = admin();
  const out: { username: string; password: string }[] = [];
  if (userId) {
    const { data: own } = await sb.from("rpn_credentials").select("rpn_username, rpn_password, role").eq("user_id", userId).maybeSingle();
    if (own?.role === "amministratore" && own.rpn_username && own.rpn_password) out.push({ username: own.rpn_username, password: own.rpn_password });
  }
  const { data: pref } = await sb.from("rpn_credentials").select("rpn_username, rpn_password").eq("rpn_username", ADMIN_PREFERITO).maybeSingle();
  if (pref?.rpn_username && pref.rpn_password && !out.some((c) => c.username === pref.rpn_username)) out.push({ username: pref.rpn_username, password: pref.rpn_password });
  if (!out.length) throw new Error("Nessuna credenziale RPN amministratore disponibile");
  return out;
}

// ─── Sessione RPN: JWT per l'API + cookie per il pannello admin ─────────────
class CookieJar {
  private c = new Map<string, string>();
  apply(res: Response) {
    const h = res.headers as unknown as { getSetCookie?: () => string[] };
    for (const sc of h.getSetCookie?.() ?? []) { const p = sc.split(";")[0]; const i = p.indexOf("="); if (i > 0) this.c.set(p.slice(0, i).trim(), p.slice(i + 1).trim()); }
  }
  get(n: string) { return this.c.get(n); }
  header() { return [...this.c.entries()].map(([k, v]) => `${k}=${v}`).join("; "); }
}
const csrfFromHtml = (h: string) => (h.match(/name=["']csrfmiddlewaretoken["'][^>]*value=["']([^"']+)["']/) || h.match(/value=["']([^"']+)["'][^>]*name=["']csrfmiddlewaretoken["']/) || [])[1] ?? null;

class Rpn {
  jar = new CookieJar();
  token = "";
  constructor(public cred: { username: string; password: string }) {}

  async loginApi() {
    const r = await fetch(`${RPN_BASE}/api/account/token/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(this.cred), client: httpClient() } as RequestInit);
    const j = await r.json().catch(() => ({}));
    this.token = j.access || j.token || j.access_token || "";
    if (!this.token) throw new Error(`Login API RPN rifiutato per ${this.cred.username} (status ${r.status})`);
  }
  async api(path: string, init: RequestInit = {}) {
    const r = await fetch(`${RPN_BASE}/api${path}`, { ...init, headers: { Authorization: `Bearer ${this.token}`, Accept: "application/json", "Content-Type": "application/json", ...(init.headers || {}) }, client: httpClient() } as RequestInit);
    const t = await r.text();
    let body: unknown = t;
    try { body = t ? JSON.parse(t) : null; } catch { /* html/testo */ }
    return { status: r.status, body };
  }
  async apiOk(path: string, init: RequestInit = {}) {
    const r = await this.api(path, init);
    if (r.status >= 300) throw new Error(`RPN ${init.method || "GET"} ${path} → ${r.status}: ${typeof r.body === "string" ? htmlText(r.body).slice(0, 200) : JSON.stringify(r.body).slice(0, 300)}`);
    return r.body as any;
  }

  private adminFetch(path: string, init: RequestInit = {}) {
    return fetch(`${RPN_BASE}${path}`, { redirect: "manual", ...init, headers: { Cookie: this.jar.header(), ...(init.headers || {}) }, client: httpClient() } as RequestInit);
  }
  async loginAdmin() {
    if (this.jar.get("sessionid")) return;
    const lp = "/admin/login/?next=/admin/";
    let r = await this.adminFetch(lp); this.jar.apply(r);
    const tok = csrfFromHtml(await r.text());
    if (!tok) throw new Error("Pannello RPN: token CSRF non trovato");
    r = await this.adminFetch(lp, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: RPN_BASE + lp, Origin: RPN_BASE }, body: new URLSearchParams({ csrfmiddlewaretoken: tok, ...this.cred, next: "/admin/" }) });
    this.jar.apply(r); await r.body?.cancel();
    if (r.status !== 302 || !this.jar.get("sessionid")) throw new Error(`Login pannello RPN rifiutato per ${this.cred.username}`);
  }
  // Elimina un oggetto via pannello admin (pagina di conferma Django → post=yes)
  async adminDelete(model: "giro" | "cedola", id: number) {
    await this.loginAdmin();
    const path = `/admin/Giri_e_cedole/${model}/${id}/delete/`;
    let r = await this.adminFetch(path); this.jar.apply(r);
    const tok = csrfFromHtml(await r.text());
    if (!tok) throw new Error(`Pagina di eliminazione ${model} ${id} non accessibile (status ${r.status})`);
    r = await this.adminFetch(path, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: RPN_BASE + path, Origin: RPN_BASE }, body: new URLSearchParams({ csrfmiddlewaretoken: tok, post: "yes" }) });
    this.jar.apply(r); await r.body?.cancel();
    if (r.status !== 302) throw new Error(`Eliminazione ${model} ${id} non riuscita (status ${r.status})`);
    return id;
  }
  // Crea un oggetto via form admin ("Salva e continua") e restituisce l'id dalla redirect /<id>/change/
  async adminCreate(model: "giro" | "cedola", fields: Record<string, string>) {
    await this.loginAdmin();
    const addPath = `/admin/Giri_e_cedole/${model}/add/`;
    let r = await this.adminFetch(addPath); this.jar.apply(r);
    const tok = csrfFromHtml(await r.text());
    if (!tok) throw new Error(`Form "${model}" del pannello RPN non accessibile (status ${r.status})`);
    r = await this.adminFetch(addPath, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: RPN_BASE + addPath, Origin: RPN_BASE },
      body: new URLSearchParams({ csrfmiddlewaretoken: tok, ...fields, _continue: "Salva e continua le modifiche" }),
    });
    this.jar.apply(r);
    const loc = r.headers.get("location") || "";
    const m = loc.match(/\/(\d+)\/change\//);
    if (r.status === 302 && m) { await r.body?.cancel(); return parseInt(m[1]); }
    const html = await r.text().catch(() => "");
    const errs = [...html.matchAll(/class="(?:errornote|errorlist[^"]*)"[^>]*>([\s\S]*?)<\/(?:p|ul)>/g)].map((x) => htmlText(x[1])).filter(Boolean);
    throw new Error(`Creazione ${model} su RPN non riuscita: ${errs.join(" | ") || "status " + r.status}`);
  }
}

async function connetti(userId: string | null) {
  const errs: string[] = [];
  for (const c of await credenziali(userId)) {
    try { const rpn = new Rpn(c); await rpn.loginApi(); return rpn; } catch (e) { errs.push(String(e instanceof Error ? e.message : e)); }
  }
  throw new Error(errs.join(" | "));
}

// ─── Lettura dati ───────────────────────────────────────────────────────────
type TitoloGM = { ean: string; titolo: string; editore_nome: string; giro_label: string | null };

async function titoliGiroManager(nCedola: string): Promise<{ titoli: TitoloGM[]; extra: boolean; giroNome: string | null; numero: number | null; anno: number | null; duplicati: { ean: string; titolo: string; editore: string; volte: number }[]; senzaEan: number }> {
  const sb = admin();
  const { data, error } = await sb.from("titoli").select("ean, titolo, editore_nome, giro_label, ranking_editore, posizione, id").eq("n_cedola", nCedola).limit(5000);
  if (error) throw new Error("Lettura titoli GiroManager: " + error.message);
  if (!data?.length) throw new Error(`Nessun titolo in GiroManager per la cedola "${nCedola}"`);
  // ranking live dall'anagrafica (come fa GiroManager al caricamento)
  const { data: rk } = await sb.from("ranking_editori").select("editore_nome, ranking");
  const rankMap = new Map<string, number>();
  (rk || []).forEach((r) => { const k = norm(r.editore_nome); if (!rankMap.has(k) || Number(r.ranking) < rankMap.get(k)!) rankMap.set(k, Number(r.ranking)); });
  const rank = (t: any) => rankMap.get(norm(t.editore_nome)) ?? (t.ranking_editore != null ? Number(t.ranking_editore) : 99);
  data.sort((a: any, b: any) => rank(a) - rank(b) || String(a.editore_nome ?? "").localeCompare(String(b.editore_nome ?? "")) || (a.posizione ?? 0) - (b.posizione ?? 0) || a.id - b.id);
  // EAN ripetuti nella stessa cedola: su RPN ne va uno solo
  const conta = new Map<string, number>();
  data.forEach((t: any) => { if (t.ean) conta.set(t.ean, (conta.get(t.ean) ?? 0) + 1); });
  const seen = new Set<string>();
  const titoli = data.filter((t: any) => t.ean && !seen.has(t.ean) && seen.add(t.ean)) as TitoloGM[];
  const duplicati = titoli.filter((t) => (conta.get(t.ean) ?? 0) > 1).map((t) => ({ ean: t.ean, titolo: t.titolo, editore: t.editore_nome, volte: conta.get(t.ean)! }));
  const senzaEan = data.filter((t: any) => !t.ean).length;
  const extra = titoli.every((t) => t.giro_label === "EXTRA");
  const m = nCedola.match(/^GIRO\s+(\d+)\s+(\d{4})\b/i);
  return { titoli, extra, giroNome: !extra && m ? `GIRO ${parseInt(m[1])} ${m[2]}` : null, numero: m ? parseInt(m[1]) : null, anno: m ? parseInt(m[2]) : null, duplicati, senzaEan };
}

async function tutteLeCedole(rpn: Rpn): Promise<any[]> {
  const out: any[] = [];
  let page = 1;
  while (page < 50) {
    const r = await rpn.apiOk(`/cedola/?tipologia=all&page_size=500&page=${page}`);
    out.push(...(r.results ?? r));
    if (!r.next) break;
    page++;
  }
  return out;
}

async function cercaTitoliRpn(rpn: Rpn, eans: string[]) {
  const map = new Map<string, any>();
  for (let i = 0; i < eans.length; i += 40) {
    const chunk = eans.slice(i, i + 40);
    let next: string | null = `/titolo/?ean=${chunk.join(",")}&page_size=100`;
    while (next) {
      const r: any = await rpn.apiOk(next);
      (r.results ?? r).forEach((t: any) => { if (!map.has(t.ean)) map.set(t.ean, t); });
      next = r.next ? String(r.next).replace(/^https?:\/\/[^/]+\/api/, "") : null;
    }
  }
  return map;
}

async function statoCorrente(rpn: Rpn, nCedola: string) {
  const gm = await titoliGiroManager(nCedola);
  const cedole = await tutteLeCedole(rpn);
  const omonime = cedole.filter((c) => norm(c.nome) === norm(nCedola));
  // se ce n'è più di una, preferisco quella col nome identico e poi la più recente (id più alto)
  omonime.sort((a, b) => Number(b.nome === nCedola) - Number(a.nome === nCedola) || (b.id ?? 0) - (a.id ?? 0));
  const ced = omonime[0] ?? null;
  let giro: any = null;
  if (gm.giroNome) {
    const giri = await rpn.apiOk(`/giro-vendita/${gm.anno ? `?year=${gm.anno}` : ""}`);
    giro = (giri.results ?? giri).find((g: any) => norm(g.nome) === norm(gm.giroNome)) ?? null;
  }
  const dettaglio = ced ? await rpn.apiOk(`/cedola/${ced.id}/`) : null;
  const inCedola: any[] = dettaglio?.titoloSet ?? [];
  const anag = await cercaTitoliRpn(rpn, gm.titoli.map((t) => t.ean));
  const eanGM = new Set(gm.titoli.map((t) => t.ean));
  const eanRpn = new Set(inCedola.map((t) => t.ean));
  const daAggiungere = gm.titoli.filter((t) => anag.has(t.ean) && !eanRpn.has(t.ean)).map((t) => ({ ean: t.ean, titolo: t.titolo, editore: t.editore_nome, id: anag.get(t.ean).id }));
  const mancanti = gm.titoli.filter((t) => !anag.has(t.ean)).map((t) => ({ ean: t.ean, titolo: t.titolo, editore: t.editore_nome }));
  const daRimuovere = inCedola.filter((t) => !eanGM.has(t.ean)).map((t) => ({ ean: t.ean, titolo: t.titolo, editore: t.editore, id: t.id }));
  // ordine atteso (solo titoli presenti in anagrafica RPN)
  const ordineAtteso = gm.titoli.filter((t) => anag.has(t.ean)).map((t) => t.ean);
  const ordineAttuale = [...inCedola].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)).map((t) => t.ean).filter((e) => eanGM.has(e));
  const ordineDaAggiornare = daAggiungere.length > 0 || daRimuovere.length > 0 || ordineAtteso.join() !== ordineAttuale.join();

  // date: cedola esistente → giro RPN esistente → calendario giri
  let dataInizio: string | null = ced?.dataInizio ?? giro?.dataInizio ?? null;
  let dataFine: string | null = ced?.dataFine ?? giro?.dataFine ?? null;
  if ((!dataInizio || !dataFine) && gm.numero && gm.anno) {
    const { data: cal } = await admin().from("calendario_giri").select("inizio_giro, fine_giro").eq("giro", gm.numero).eq("anno", gm.anno).maybeSingle();
    dataInizio ??= cal?.inizio_giro ?? null; dataFine ??= cal?.fine_giro ?? null;
  }
  return { gm, ced, omonime: omonime.length, giro, inCedola, anag, daAggiungere, daRimuovere, mancanti, ordineAtteso, ordineAttuale, ordineDaAggiornare, dataInizio, dataFine };
}

// ─── Controlli pre-attivazione ──────────────────────────────────────────────
// livello: "ok" | "avviso" (si può attivare) | "errore" (attivazione bloccata finché non si allinea)
type Controllo = { id: string; livello: "ok" | "avviso" | "errore"; titolo: string; dettaglio: string };

const soloData = (s: string | null) => (s ? String(s).slice(0, 10) : null);
const fmtIt = (s: string | null) => (s ? itDate(String(s)) : "—");

function controlli(nCedola: string, s: Awaited<ReturnType<typeof statoCorrente>>) {
  const out: Controllo[] = [];
  const add = (id: string, livello: Controllo["livello"], titolo: string, dettaglio: string) => out.push({ id, livello, titolo, dettaglio });

  // 1. esistenza e stato
  if (!s.ced) add("esistenza", "errore", "Cedola su RPN", "Non esiste ancora su RPN: premi \"Crea su RPN\".");
  else if (s.ced.stato === "CHI") add("esistenza", "errore", "Cedola su RPN", "Cedola CHIUSA: non si può attivare.");
  else if (s.ced.stato === "ATT") add("esistenza", "ok", "Cedola su RPN", "Già attiva: gli agenti la vedono.");
  else add("esistenza", "ok", "Cedola su RPN", `Presente (id ${s.ced.id}), non ancora attiva.`);

  // 2. nome identico (serve alla sync del prenotato GiroManager ↔ RPN)
  if (s.ced) {
    if (s.ced.nome !== nCedola) add("nome", "avviso", "Nome cedola", `Su RPN è "${s.ced.nome}", in GiroManager "${nCedola}": differiscono per maiuscole/spazi. Allineali prima della raccolta prenotazioni.`);
    else add("nome", "ok", "Nome cedola", "Identico tra GiroManager e RPN.");
    if (s.omonime > 1) add("omonime", "avviso", "Cedole omonime", `Su RPN ci sono ${s.omonime} cedole con questo nome: uso la più recente (id ${s.ced.id}).`);
  }

  // 3. titoli
  const nGM = s.gm.titoli.length, nRpn = s.inCedola.length, attesi = s.ordineAtteso.length;
  if (s.daAggiungere.length || s.daRimuovere.length) {
    const parti = [s.daAggiungere.length && `${s.daAggiungere.length} da agganciare`, s.daRimuovere.length && `${s.daRimuovere.length} su RPN ma non più in GiroManager`].filter(Boolean);
    add("titoli", "errore", "Titoli", `Non allineati: ${parti.join(", ")}. Premi "Aggiorna su RPN".`);
  } else if (s.ced && nRpn === 0) add("titoli", "errore", "Titoli", "La cedola su RPN è vuota.");
  else if (s.ced) add("titoli", "ok", "Titoli", `${nRpn} su RPN = ${attesi} attesi da GiroManager.`);

  // 4. ordine
  if (s.ced && !s.daAggiungere.length && !s.daRimuovere.length) {
    const diff: { pos: number; atteso: string; attuale: string }[] = [];
    for (let i = 0; i < Math.max(s.ordineAtteso.length, s.ordineAttuale.length); i++) if (s.ordineAtteso[i] !== s.ordineAttuale[i]) diff.push({ pos: i + 1, atteso: s.ordineAtteso[i], attuale: s.ordineAttuale[i] });
    if (diff.length) add("ordine", "errore", "Ordine titoli", `${diff.length} posizioni diverse da "Giri e Cedole" (prima alla posizione ${diff[0].pos}). Premi "Aggiorna su RPN".`);
    else add("ordine", "ok", "Ordine titoli", "Stessa sequenza di \"Giri e Cedole\".");
  }

  // 5. titoli non in anagrafica RPN (scelta: arrivano da soli dopo → solo avviso)
  if (s.mancanti.length) add("mancanti", "avviso", "Non ancora in anagrafica RPN", `${s.mancanti.length} titoli su ${nGM}: si aggiungeranno in automatico (retry notturno) anche a cedola attiva.`);
  else add("mancanti", "ok", "Anagrafica RPN", "Tutti i titoli sono presenti su RPN.");

  // 6. EAN duplicati / senza EAN in GiroManager
  if (s.gm.duplicati.length) add("duplicati", "avviso", "EAN ripetuti in GiroManager", `${s.gm.duplicati.length} EAN compaiono più volte nella cedola: su RPN ne va uno solo. Controlla che non sia un errore di import.`);
  if (s.gm.senzaEan) add("senza_ean", "avviso", "Righe senza EAN", `${s.gm.senzaEan} righe della cedola in GiroManager non hanno EAN e non vanno su RPN.`);

  // 7. date
  const di = soloData(s.dataInizio), df = soloData(s.dataFine);
  const oggi = new Date().toISOString().slice(0, 10);
  if (!di || !df) add("date", "avviso", "Date", "Date di inizio/fine non disponibili.");
  else if (df < di) add("date", "errore", "Date", `Fine (${fmtIt(df)}) precedente all'inizio (${fmtIt(di)}): correggi su RPN.`);
  else if (df < oggi) add("date", "avviso", "Date", `Cedola già scaduta il ${fmtIt(df)}: gli agenti potrebbero non riuscire a prenotare.`);
  else if (di > oggi) add("date", "ok", "Date", `Dal ${fmtIt(di)} al ${fmtIt(df)} (inizia tra qualche giorno).`);
  else add("date", "ok", "Date", `Dal ${fmtIt(di)} al ${fmtIt(df)}.`);

  const errori = out.filter((c) => c.livello === "errore").length;
  const avvisi = out.filter((c) => c.livello === "avviso").length;
  return { esito: errori ? "bloccata" : avvisi ? "con_avvisi" : "pronta", errori, avvisi, voci: out, duplicati: s.gm.duplicati };
}

function riepilogo(nCedola: string, s: Awaited<ReturnType<typeof statoCorrente>>) {
  return {
    n_cedola: nCedola,
    extra: s.gm.extra,
    giro: s.gm.giroNome ? { nome: s.gm.giroNome, esiste: !!s.giro, id: s.giro?.id ?? null } : null,
    cedola: { esiste: !!s.ced, id: s.ced?.id ?? null, stato: s.ced?.stato ?? null, nome_rpn: s.ced?.nome ?? null },
    date: { data_inizio: s.dataInizio, data_fine: s.dataFine },
    titoli_gm: s.gm.titoli.length,
    titoli_rpn: s.inCedola.length,
    da_aggiungere: s.daAggiungere,
    da_rimuovere: s.daRimuovere,
    mancanti: s.mancanti,
    ordine_da_aggiornare: s.ordineDaAggiornare,
    controlli: controlli(nCedola, s),
  };
}

// associate/disassociate: RPN può chiedere conferma (popup "confirmed"): la registriamo e confermiamo.
async function conConferma(rpn: Rpn, path: string, body: unknown, avvisi: string[]) {
  let r = await rpn.api(path, { method: "POST", body: JSON.stringify(body) });
  const testo = typeof r.body === "string" ? r.body : JSON.stringify(r.body ?? "");
  if (r.status < 300 && !/confirm|conferm/i.test(testo)) return;
  if (r.status < 500) avvisi.push(`${path}: ${testo.slice(0, 300)}`);
  r = await rpn.api(`${path}?confirmed=true`, { method: "POST", body: JSON.stringify(body) });
  if (r.status >= 300) throw new Error(`RPN POST ${path} → ${r.status}: ${JSON.stringify(r.body).slice(0, 300)}`);
}

async function applica(rpn: Rpn, nCedola: string, opts: { data_inizio?: string; data_fine?: string; crea: boolean; userId: string | null }) {
  const sb = admin();
  let s = await statoCorrente(rpn, nCedola);
  const avvisi: string[] = [];
  const fatto = { giro_creato: false, cedola_creata: false, aggiunti: 0, rimossi: 0, ordinati: 0 };
  const di = opts.data_inizio || s.dataInizio, df = opts.data_fine || s.dataFine;

  if (s.ced?.stato === "CHI") throw new Error("La cedola è CHIUSA su RPN: non la modifico (prenotazioni già raccolte)");
  let cedolaId = s.ced?.id ?? null;
  let giroId = s.giro?.id ?? null;
  if (!cedolaId) {
    if (!opts.crea) throw new Error("Cedola non presente su RPN");
    if (!di || !df) throw new Error("Date inizio/fine mancanti: impostale prima di creare la cedola");
    if (s.gm.giroNome && !giroId) {
      giroId = await rpn.adminCreate("giro", { nome: s.gm.giroNome, data_inizio: itDate(di), data_fine: itDate(df) });
      fatto.giro_creato = true;
    }
    const campi: Record<string, string> = { nome: nCedola, data_inizio: itDate(di), data_fine: itDate(df), giro: giroId ? String(giroId) : "" };
    if (s.gm.extra) campi.cedola_extra = "on";
    cedolaId = await rpn.adminCreate("cedola", campi);
    fatto.cedola_creata = true;
    s = await statoCorrente(rpn, nCedola);
  }

  if (s.daAggiungere.length) {
    const ids = s.daAggiungere.map((t) => t.id);
    for (let i = 0; i < ids.length; i += 200) await conConferma(rpn, `/cedola/${cedolaId}/associate-titolo/`, { titolo_ids: ids.slice(i, i + 200) }, avvisi);
    fatto.aggiunti = ids.length;
  }
  if (s.daRimuovere.length) {
    const ids = s.daRimuovere.map((t) => t.id);
    for (let i = 0; i < ids.length; i += 200) await conConferma(rpn, `/cedola/${cedolaId}/disassociate-titolo/`, { titolo_ids: ids.slice(i, i + 200) }, avvisi);
    fatto.rimossi = ids.length;
  }
  if (s.ordineDaAggiornare) {
    const det = await rpn.apiOk(`/cedola/${cedolaId}/`);
    const idPerEan = new Map<string, number>((det.titoloSet ?? []).map((t: any) => [t.ean, t.id]));
    const pos = s.ordineAtteso.filter((e) => idPerEan.has(e)).map((e, i) => ({ id: idPerEan.get(e)!, position: i }));
    if (pos.length) {
      await rpn.apiOk(`/cedola/${cedolaId}/update-positions/`, { method: "PUT", body: JSON.stringify(pos) });
      fatto.ordinati = pos.length;
    }
  }

  const fin = await statoCorrente(rpn, nCedola);
  const esito = { ...fatto, avvisi, account: rpn.cred.username, quando: new Date().toISOString() };
  await sb.from("rpn_cedole_sync").upsert({
    n_cedola: nCedola, rpn_cedola_id: fin.ced?.id ?? cedolaId, rpn_giro_id: fin.giro?.id ?? giroId, rpn_stato: fin.ced?.stato ?? null,
    data_inizio: fin.dataInizio, data_fine: fin.dataFine, titoli_gm: fin.gm.titoli.length, titoli_rpn: fin.inCedola.length,
    mancanti: fin.mancanti, ultimo_esito: esito, ultimo_sync: new Date().toISOString(), ultimo_utente: opts.userId,
  });
  return { esito, stato: riepilogo(nCedola, fin) };
}

// ─── Handler ────────────────────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const route = new URL(req.url).pathname.replace(/^.*\/rpn-cedola-sync\/?/, "").split("/").filter(Boolean)[0] || "";
  try {
    if (route === "cron") {
      const sb = admin();
      const { data: sec } = await sb.from("app_secrets").select("value").eq("name", "rpn_cedola_cron").maybeSingle();
      if (!sec?.value || req.headers.get("x-cron-key") !== sec.value) return json({ error: "FORBIDDEN" }, 403);
      const { data: pend } = await sb.from("rpn_cedole_sync").select("n_cedola, mancanti, rpn_stato").eq("retry_auto", true).or("rpn_stato.is.null,rpn_stato.neq.CHI");
      const daFare = (pend || []).filter((p) => Array.isArray(p.mancanti) && p.mancanti.length);
      if (!daFare.length) return json({ ok: true, cedole: 0 });
      const rpn = await connetti(null);
      const out: unknown[] = [];
      for (const p of daFare) {
        try {
          const r = await applica(rpn, p.n_cedola, { crea: false, userId: null });
          out.push({ n_cedola: p.n_cedola, aggiunti: r.esito.aggiunti, mancanti: r.stato.mancanti.length });
        } catch (e) { out.push({ n_cedola: p.n_cedola, errore: String(e instanceof Error ? e.message : e) }); }
      }
      console.log("[CRON rpn-cedola-sync]", JSON.stringify(out));
      return json({ ok: true, risultati: out });
    }

    // Chiamate di servizio (chiave in app_secrets): anteprima, aggiornamento, pulizia cedole di prova
    if (req.headers.get("x-cron-key") && ["preview", "apply", "elimina-test"].includes(route)) {
      const { data: sec } = await admin().from("app_secrets").select("value").eq("name", "rpn_cedola_cron").maybeSingle();
      if (!sec?.value || req.headers.get("x-cron-key") !== sec.value) return json({ error: "FORBIDDEN" }, 403);
      const b = await req.json().catch(() => ({}));
      const nc = String(b.n_cedola ?? "").replace(/\s+/g, " ").trim();
      const rpn = await connetti(null);
      if (route === "preview") return json({ ok: true, account: rpn.cred.username, ...riepilogo(nc, await statoCorrente(rpn, nc)) });
      if (route === "apply") {
        const r = await applica(rpn, nc, { data_inizio: b.data_inizio, data_fine: b.data_fine, crea: true, userId: null });
        console.log(`[APPLY service] ${nc}`, JSON.stringify(r.esito));
        return json({ ok: true, ...r });
      }
      // elimina-test: cancella da RPN SOLO cedole di prova (nome "TEST GIROMANAGER...") mai attivate
      if (!/^TEST GIROMANAGER/i.test(nc)) return json({ error: "Consentito solo per cedole TEST GIROMANAGER" }, 400);
      const ced = (await tutteLeCedole(rpn)).find((c) => norm(c.nome) === norm(nc));
      if (!ced) return json({ ok: true, eliminata: false, motivo: "non trovata" });
      if (ced.stato === "ATT" || ced.stato === "CHI") return json({ error: "Cedola attiva/chiusa: non la elimino" }, 400);
      const det = await rpn.apiOk(`/cedola/${ced.id}/`);
      const ids = (det.titoloSet ?? []).map((t: any) => t.id);
      if (ids.length) await conConferma(rpn, `/cedola/${ced.id}/disassociate-titolo/`, { titolo_ids: ids }, []);
      const id = await rpn.adminDelete("cedola", ced.id);
      await admin().from("rpn_cedole_sync").delete().eq("n_cedola", nc);
      return json({ ok: true, eliminata: true, id });
    }

    const user = await requireUser(req);
    if (!(await isAdmin(user.id))) return json({ error: "Funzione riservata agli amministratori" }, 403);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const nCedola = String(body.n_cedola ?? "").replace(/\s+/g, " ").trim();
    if (!nCedola) return json({ error: "n_cedola mancante" }, 400);
    const rpn = await connetti(user.id);

    if (route === "preview") {
      const s = await statoCorrente(rpn, nCedola);
      return json({ ok: true, account: rpn.cred.username, ...riepilogo(nCedola, s) });
    }
    if (route === "apply") {
      const r = await applica(rpn, nCedola, { data_inizio: body.data_inizio, data_fine: body.data_fine, crea: true, userId: user.id });
      console.log(`[APPLY] ${nCedola} user=${user.id}`, JSON.stringify(r.esito));
      return json({ ok: true, ...r });
    }
    if (route === "activate") {
      const s = await statoCorrente(rpn, nCedola);
      if (!s.ced) return json({ error: "La cedola non esiste ancora su RPN: creala prima" }, 400);
      if (s.ced.stato === "CHI") return json({ error: "La cedola è CHIUSA su RPN: non si può attivare" }, 400);
      // controllo lato server: anche se il frontend è vecchio, niente attivazione di una cedola non allineata
      const c = controlli(nCedola, s);
      if (c.errori && body.forza !== true) {
        console.log(`[ACTIVATE bloccata] ${nCedola} errori=${c.errori} user=${user.id}`);
        return json({ error: `Attivazione bloccata: ${c.voci.filter((v) => v.livello === "errore").map((v) => `${v.titolo} — ${v.dettaglio}`).join(" · ")}`, controlli: c }, 409);
      }
      await rpn.apiOk(`/cedola/${s.ced.id}/activate-cedola/`);
      const det = await rpn.apiOk(`/cedola/${s.ced.id}/`);
      await admin().from("rpn_cedole_sync").update({ rpn_stato: det.stato, ultimo_sync: new Date().toISOString() }).eq("n_cedola", nCedola);
      console.log(`[ACTIVATE] ${nCedola} id=${s.ced.id} stato=${det.stato} forza=${body.forza === true} errori=${c.errori} avvisi=${c.avvisi} user=${user.id}`);
      return json({ ok: true, stato: det.stato, controlli: c });
    }
    return json({ error: "Rotta non trovata" }, 404);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("rpn-cedola-sync errore:", msg);
    return json({ error: msg }, 500);
  }
});
