// Edge function "hub-utenti" (PDE Hub → pannello "Gestione utenti") — v8.
// v8: categorie in hub_categorie (le 4 predefinite + nuove che "partono da" una predefinita), ognuna con la sua
//     base modificabile: save-categoria, delete-categoria; ruolo e bookup_sezioni calcolati da categorie e basi.
// v7: editori della scheda = tutti quelli promossi (ranking_editori, PDE Promozione); assegnandone uno nuovo
//     lo si aggiunge a ed_editori, così Publisher lo apre.
// Azioni: list, opzioni, save-accessi, set-password, create-user, set-gestore, set-primo-accesso
//         (+ le vecchie set-role e set-bookup-sezioni, tenute per compatibilità).
// Accesso solo a chi ha app_metadata.gestione_utenti = true (non modificabile dall'utente).
// Il ruolo vive in app_metadata.role; il trigger DB trg_sync_ruolo_utente lo ricopia in user_metadata.role.
// Le password non vengono mai lette né restituite.
// v3: set-primo-accesso → app_metadata.primo_accesso = true (tasto "Primo accesso" del login, hub-primo-accesso).
// v4: set-bookup-sezioni → app_metadata.bookup_sezioni (sezioni BookUp in più per un agente).
// v6 (dic 2026): scheda per utente nella tabella utenti_accessi: categorie (admin, agente, editore, libraio),
//     collegamenti (codice agente → agenti_pde.email, codice editore → ed_accessi, codice cliente) e flag per
//     app e sezione (permessi: { voce: true|false }, voce = href app oppure href#sezione; il resto segue la
//     categoria). save-accessi tiene allineati app_metadata.role (categoria principale) e bookup_sezioni
//     (le sezioni riservate di BookUp concesse con i flag), che BookUp e le edge function già leggono.
import { createClient } from "jsr:@supabase/supabase-js@2";

const RUOLI = ["admin", "agente"];
const ORDINE_RUOLO = ["admin", "agente", "editore", "libraio"];   // categoria principale → app_metadata.role
// Sezioni BookUp nascoste di base agli agenti (AGENTE_BLOCKED_SECTIONS in BookUp, dic 2026)
const SEZIONI_BOOKUP = ["raccolta", "trasmissione", "iscrizione-lanci", "rifornimento", "ordini",
  "cancella-prenotazioni", "autorizza-rese", "inevasi", "anagrafiche-titoli", "carichi"];
const BOOKUP = "https://albertospde.github.io/prenota/";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}
function fail(msg: string, status: number) {
  return Object.assign(new Error(msg), { status });
}

function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function requireGestore(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) throw fail("Non autenticato", 401);
  const { data, error } = await adminClient().auth.admin.getUserById(
    (await adminClient().auth.getUser(token)).data.user?.id || "00000000-0000-0000-0000-000000000000",
  );
  if (error || !data.user) throw fail("Sessione non valida", 401);
  if (data.user.app_metadata?.gestione_utenti !== true) throw fail("Non autorizzato alla gestione utenti", 403);
  return data.user;
}

function mapUser(u: any, acc?: any) {
  return {
    id: u.id,
    email: u.email,
    ruolo: u.app_metadata?.role || u.user_metadata?.role || "",
    creato: u.created_at,
    ultimo_accesso: u.last_sign_in_at,
    confermato: !!(u.email_confirmed_at || u.confirmed_at),
    bloccato: !!(u.banned_until && new Date(u.banned_until) > new Date()),
    gestore: u.app_metadata?.gestione_utenti === true,
    primo_accesso: u.app_metadata?.primo_accesso === true,
    bookup_sezioni: Array.isArray(u.app_metadata?.bookup_sezioni) ? u.app_metadata.bookup_sezioni : [],
    accessi: acc ? {
      categorie: acc.categorie || [], codice_agente: acc.codice_agente, codici_editore: acc.codici_editore || [],
      codice_cliente: acc.codice_cliente, permessi: acc.permessi || {}, aggiornato_da: acc.aggiornato_da,
      aggiornato_il: acc.aggiornato_il,
    } : null,
  };
}

async function accessiDi(ids?: string[]) {
  let q = adminClient().from("utenti_accessi").select("*");
  if (ids) q = q.in("user_id", ids);
  const { data, error } = await q;
  if (error) throw new Error("Lettura utenti_accessi: " + error.message);
  return new Map((data || []).map((r: any) => [r.user_id, r]));
}

async function listAll() {
  const admin = adminClient();
  const users: any[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("Lettura utenti: " + error.message);
    users.push(...(data.users || []));
    if ((data.users || []).length < 200) break;
  }
  const acc = await accessiDi();
  const out = users.map((u) => mapUser(u, acc.get(u.id)));
  out.sort((a, b) => String(a.email).localeCompare(String(b.email)));
  return out;
}

async function getUser(id: string) {
  if (!id) throw fail("user_id obbligatorio", 400);
  const { data, error } = await adminClient().auth.admin.getUserById(id);
  if (error || !data.user) throw fail("Utente non trovato", 404);
  return data.user;
}
async function utenteCompleto(id: string) {
  const u = await getUser(id);
  return mapUser(u, (await accessiDi([id])).get(id));
}

// Elenchi per i collegamenti della scheda: agenti con le loro terne; editori = quelli promossi da PDE
// (ranking_editori, promozione "PDE Promozione", attivi; più marchi sotto lo stesso codice) più quelli già nell'area editori
async function opzioni() {
  const admin = adminClient();
  const [ag, ed, rk, terne] = await Promise.all([
    admin.from("agenti_pde").select("codice_agente,nome,cognome,email,ruolo,attivo").not("codice_agente", "is", null),
    admin.from("ed_editori").select("codice_editore,nome,attivo"),
    admin.from("ranking_editori").select("codice_editore,editore_nome").eq("promozione", "PDE Promozione").eq("attivo", true),
    admin.rpc("hub_conteggio_terne"),
  ]);
  if (ag.error) throw new Error("agenti_pde: " + ag.error.message);
  if (ed.error) throw new Error("ed_editori: " + ed.error.message);
  if (rk.error) throw new Error("ranking_editori: " + rk.error.message);
  const conta = new Map((terne.data || []).map((t: any) => [String(t.agente_codice), t]));
  const agenti = (ag.data || []).map((a: any) => ({
    codice: a.codice_agente, nome: [a.cognome, a.nome].filter(Boolean).join(" "), email: a.email, ruolo: a.ruolo,
    attivo: a.attivo, editori: Number(conta.get(String(a.codice_agente))?.editori || 0), clienti: Number(conta.get(String(a.codice_agente))?.clienti || 0),
  })).sort((a: any, b: any) => a.nome.localeCompare(b.nome));
  const marchi = marchiPromossi(rk.data || []);
  const area = new Map((ed.data || []).map((e: any) => [e.codice_editore, e]));
  const codici = new Set([...marchi.keys(), ...area.keys()]);
  const editori = [...codici].map((c) => {
    const m = marchi.get(c) || [], e = area.get(c);
    return { codice_editore: c, nome: e ? e.nome : m[0], marchi: m, promosso: m.length > 0,
      in_publisher: !!(e && e.attivo), attivo: e ? e.attivo : true };
  }).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "it"));
  return { agenti, editori, categorie: [...(await categorieDb()).values()] };
}
// codice editore → marchi (il primo è il più corto, di solito il nome dell'editore: "ADELPHI" prima di "ADELPHI RAGAZZI")
function marchiPromossi(righe: any[]) {
  const m = new Map<string, string[]>();
  for (const r of righe) {
    const c = String(r.codice_editore || "").trim(), n = String(r.editore_nome || "").trim();
    if (!c || !n) continue;
    if (!m.has(c)) m.set(c, []);
    if (!m.get(c)!.includes(n)) m.get(c)!.push(n);
  }
  m.forEach((l) => l.sort((a, b) => a.length - b.length || a.localeCompare(b)));
  return m;
}

// ── Categorie (hub_categorie): le 4 predefinite + quelle create dai gestori, ognuna con la sua base ──
async function categorieDb() {
  const { data, error } = await adminClient().from("hub_categorie").select("id,nome,parte_da,base,predefinita,ordine,aggiornata_da,aggiornata_il");
  if (error) throw new Error("hub_categorie: " + error.message);
  return new Map((data || []).map((c: any) => [c.id, c]));
}
// categorie valide di un utente, in ordine: prima quelle che danno il ruolo più alto
function categorieValide(lista: unknown, cats: Map<string, any>) {
  const ids = [...new Set((Array.isArray(lista) ? lista : []).map((c: unknown) => String(c || "")))].filter((c) => cats.has(c));
  const rango = (c: string) => ORDINE_RUOLO.indexOf(cats.get(c).parte_da);
  return ids.sort((a, b) => rango(a) - rango(b) || a.localeCompare(b));
}
// ruolo (app_metadata.role) = la predefinita più alta da cui partono le sue categorie
function ruoloDa(categorie: string[], cats: Map<string, any>) {
  const parti = categorie.map((c) => cats.get(c)?.parte_da).filter(Boolean);
  return ORDINE_RUOLO.find((r) => parti.includes(r)) || "agente";
}
// sezioni BookUp riservate concesse a un agente: spunta della scheda, altrimenti base di una sua categoria
// (per gli agenti il default del codice di queste sezioni è "no"; chi parte da admin le vede già tutte)
function bookupSezioniDi(categorie: string[], permessi: Record<string, boolean>, cats: Map<string, any>) {
  if (ruoloDa(categorie, cats) !== "agente") return [];
  return SEZIONI_BOOKUP.filter((s) => {
    const v = BOOKUP + "#" + s;
    if (Object.prototype.hasOwnProperty.call(permessi, v)) return permessi[v] === true;
    return categorie.some((c) => (cats.get(c)?.base || {})[v] === true);
  });
}
// dopo il cambio di una base: riallinea bookup_sezioni degli utenti che hanno quella categoria
async function riallineaBookup(idCat: string, cats: Map<string, any>) {
  const admin = adminClient();
  const { data: righe } = await admin.from("utenti_accessi").select("user_id,categorie,permessi").contains("categorie", [idCat]);
  const lista = (righe || []).map((r: any) => ({ id: r.user_id, categorie: r.categorie || [], permessi: r.permessi || {} }));
  if (idCat === "agente") {   // agenti senza scheda: categoria presa dal ruolo
    const conScheda = new Set(lista.map((x) => x.id));
    const tutti = await listAll();
    tutti.filter((u) => !conScheda.has(u.id) && !u.accessi && u.ruolo === "agente")
      .forEach((u) => lista.push({ id: u.id, categorie: ["agente"], permessi: Object.fromEntries((u.bookup_sezioni || []).map((s: string) => [BOOKUP + "#" + s, true])) }));
  }
  let n = 0;
  for (const x of lista) {
    const u = await getUser(x.id);
    const nuove = bookupSezioniDi(x.categorie, x.permessi, cats);
    const vecchie = Array.isArray(u.app_metadata?.bookup_sezioni) ? u.app_metadata.bookup_sezioni : [];
    if (nuove.join(",") === [...vecchie].sort((a: string, b: string) => SEZIONI_BOOKUP.indexOf(a) - SEZIONI_BOOKUP.indexOf(b)).join(",")) continue;
    await admin.auth.admin.updateUserById(x.id, { app_metadata: { ...(u.app_metadata || {}), bookup_sezioni: nuove } });
    n++;
  }
  return n;
}
function slug(nome: string) {
  return nome.normalize("NFD").replace(/[0300-036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

// ilike senza caratteri jolly: "_" e "%" delle email valgono come lettere
const likeEsatto = (s: string) => s.replace(/[\%_]/g, (c) => "\\" + c);

function pulisciPermessi(p: unknown) {
  const out: Record<string, boolean> = {};
  if (p && typeof p === "object" && !Array.isArray(p)) {
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (typeof v === "boolean" && /^https?:\/\/\S+$/.test(k) && k.length < 400) out[k] = v;
    }
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    if (req.method !== "POST") return json({ error: "Metodo non supportato" }, 405);
    const me = await requireGestore(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");
    const admin = adminClient();

    if (action === "list") return json({ users: await listAll() });
    if (action === "opzioni") return json(await opzioni());

    // Categoria nuova o modificata: nome, da quale predefinita parte (solo alla creazione), base (spunte diverse
    // dal default del codice). Le 4 predefinite cambiano solo la base. Poi si riallinea BookUp per chi ce l'ha.
    if (action === "save-categoria") {
      const cats = await categorieDb();
      const base = pulisciPermessi(body.base);
      const nome = String(body.nome || "").trim().slice(0, 60);
      let id = String(body.id || "").trim();
      const esiste = id ? cats.get(id) : null;
      if (id && !esiste) return json({ error: "Categoria non trovata" }, 404);
      if (!esiste) {
        const parte = String(body.parte_da || "");
        if (!nome) return json({ error: "Dai un nome alla categoria" }, 400);
        if (!ORDINE_RUOLO.includes(parte)) return json({ error: "Scegli da quale categoria parte" }, 400);
        if ([...cats.values()].some((c: any) => c.nome.toLowerCase() === nome.toLowerCase())) return json({ error: `Esiste già la categoria ${nome}` }, 400);
        id = slug(nome);
        if (id.length < 2) return json({ error: "Nome troppo corto" }, 400);
        for (let i = 2; cats.has(id); i++) id = slug(nome).slice(0, 36) + "-" + i;
        const { error } = await admin.from("hub_categorie").insert({ id, nome, parte_da: parte, base, aggiornata_da: me.email });
        if (error) return json({ error: "hub_categorie: " + error.message }, 400);
        console.log(`hub-utenti: categoria ${id} (${nome}, parte da ${parte}) creata da ${me.email}`);
      } else {
        const agg: Record<string, unknown> = { base, aggiornata_da: me.email, aggiornata_il: new Date().toISOString() };
        if (!esiste.predefinita && nome) agg.nome = nome;
        const { error } = await admin.from("hub_categorie").update(agg).eq("id", id);
        if (error) return json({ error: "hub_categorie: " + error.message }, 400);
        console.log(`hub-utenti: base di ${id} (${Object.keys(base).length} spunte) da ${me.email}`);
      }
      const nuove = await categorieDb();
      const riallineati = await riallineaBookup(id, nuove);
      return json({ ok: true, id, categorie: [...nuove.values()], riallineati });
    }

    if (action === "delete-categoria") {
      const cats = await categorieDb();
      const id = String(body.id || "");
      const c = cats.get(id);
      if (!c) return json({ error: "Categoria non trovata" }, 404);
      if (c.predefinita) return json({ error: "Le categorie predefinite non si cancellano" }, 400);
      const { data: usata } = await admin.from("utenti_accessi").select("email").contains("categorie", [id]);
      if ((usata || []).length) return json({ error: `${c.nome} è ancora assegnata a: ${(usata || []).map((u: any) => u.email).join(", ")}` }, 400);
      const { error } = await admin.from("hub_categorie").delete().eq("id", id);
      if (error) return json({ error: "hub_categorie: " + error.message }, 400);
      console.log(`hub-utenti: categoria ${id} cancellata da ${me.email}`);
      return json({ ok: true, categorie: [...(await categorieDb()).values()] });
    }

    if (action === "save-accessi") {
      const u = await getUser(String(body.user_id || ""));
      const email = String(u.email || "").toLowerCase();
      const cats = await categorieDb();
      const categorie = categorieValide(body.categorie, cats);
      if (!categorie.length) return json({ error: "Scegli almeno una categoria" }, 400);
      if (u.id === me.id && ruoloDa(categorie, cats) !== "admin") return json({ error: "Non puoi togliere a te stesso una categoria admin" }, 400);
      const parti = categorie.map((c) => cats.get(c).parte_da);
      const permessi = pulisciPermessi(body.permessi);
      const codiceAgente = parti.includes("agente") ? (String(body.codice_agente || "").trim() || null) : null;
      const codiciEditore = parti.includes("editore")
        ? [...new Set((Array.isArray(body.codici_editore) ? body.codici_editore : []).map((c: unknown) => String(c).trim()).filter(Boolean))]
        : [];
      const codiceCliente = parti.includes("libraio") ? (String(body.codice_cliente || "").trim() || null) : null;

      // collegamento agente: BookUp riconosce l'agente dall'email in agenti_pde
      if (codiceAgente) {
        const { data: a, error } = await admin.from("agenti_pde").select("id,email").eq("codice_agente", codiceAgente).maybeSingle();
        if (error) return json({ error: "agenti_pde: " + error.message }, 400);
        if (!a) return json({ error: `Codice agente ${codiceAgente} non trovato in agenti_pde` }, 400);
        if (String(a.email || "").toLowerCase() !== email) {
          if (a.email && body.sostituisci_email_agente !== true) {
            return json({ error: `Il codice agente ${codiceAgente} è collegato a ${a.email}`, conferma: "sostituisci_email_agente" }, 409);
          }
          const { data: altro } = await admin.from("agenti_pde").select("codice_agente").ilike("email", likeEsatto(email)).maybeSingle();
          if (altro && altro.codice_agente && altro.codice_agente !== codiceAgente) {
            return json({ error: `${email} è già collegato al codice agente ${altro.codice_agente}` }, 400);
          }
          const { error: e2 } = await admin.from("agenti_pde").update({ email }).eq("id", a.id);
          if (e2) return json({ error: "agenti_pde: " + e2.message }, 400);
          console.log(`hub-utenti: agenti_pde ${codiceAgente} email ${a.email || "-"} → ${email} da ${me.email}`);
        }
      }
      // editore promosso non ancora nell'area editori: si aggiunge (attivo) così Publisher lo riconosce;
      // gfk_publisher dai marchi, perché le classifiche GfK lo trovino. Le vendite si calcolano dalla notte dopo.
      if (codiciEditore.length) {
        const { data: presenti } = await admin.from("ed_editori").select("codice_editore,attivo").in("codice_editore", codiciEditore);
        const mancanti = codiciEditore.filter((c) => !(presenti || []).some((p: any) => p.codice_editore === c));
        if (mancanti.length) {
          const { data: rk } = await admin.from("ranking_editori").select("codice_editore,editore_nome").in("codice_editore", mancanti);
          const marchi = marchiPromossi(rk || []);
          for (const c of mancanti) {
            const m = marchi.get(c);
            if (!m) return json({ error: `Editore ${c} non trovato tra gli editori promossi` }, 400);
            const { error } = await admin.from("ed_editori").insert({ codice_editore: c, nome: m[0], gfk_publisher: m, attivo: true });
            if (error) return json({ error: "ed_editori: " + error.message }, 400);
            console.log(`hub-utenti: editore ${c} ${m[0]} aggiunto all'area editori da ${me.email}`);
          }
        }
        for (const p of presenti || []) {
          if (!p.attivo) await admin.from("ed_editori").update({ attivo: true }).eq("codice_editore", p.codice_editore);
        }
      }
      // collegamento editore: Publisher legge ed_accessi (email → codice editore)
      {
        const { data: righe } = await admin.from("ed_accessi").select("codice_editore,attivo").ilike("email", likeEsatto(email));
        for (const r of righe || []) {
          const tieni = codiciEditore.includes(r.codice_editore);
          if (r.attivo !== tieni) await admin.from("ed_accessi").update({ attivo: tieni }).ilike("email", likeEsatto(email)).eq("codice_editore", r.codice_editore);
        }
        for (const c of codiciEditore) {
          if (!(righe || []).some((r: any) => r.codice_editore === c)) {
            const { error } = await admin.from("ed_accessi").insert({ email, codice_editore: c, attivo: true });
            if (error) return json({ error: "ed_accessi: " + error.message }, 400);
          }
        }
      }

      const { error: eAcc } = await admin.from("utenti_accessi").upsert({
        user_id: u.id, email, categorie, codice_agente: codiceAgente, codici_editore: codiciEditore,
        codice_cliente: codiceCliente, permessi, aggiornato_da: me.email, aggiornato_il: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (eAcc) return json({ error: "utenti_accessi: " + eAcc.message }, 400);

      // app_metadata: ruolo (dalla predefinita da cui partono le categorie) e sezioni BookUp riservate concesse
      // con le spunte o con le basi delle sue categorie (le legge BookUp)
      const ruolo = ruoloDa(categorie, cats);
      const bookupSezioni = bookupSezioniDi(categorie, permessi, cats);
      const md = { ...(u.app_metadata || {}), role: ruolo, bookup_sezioni: bookupSezioni };
      const { error: eU } = await admin.auth.admin.updateUserById(u.id, {
        app_metadata: md, user_metadata: { ...(u.user_metadata || {}), role: ruolo },
      });
      if (eU) return json({ error: eU.message }, 400);
      console.log(`hub-utenti: accessi di ${email} [${categorie.join(",")}] ${Object.keys(permessi).length} flag da ${me.email}`);
      return json({ ok: true, user: await utenteCompleto(u.id) });
    }

    if (action === "set-password") {
      const u = await getUser(String(body.user_id || ""));
      const password = String(body.password || "");
      if (password.length < 8) return json({ error: "La password deve avere almeno 8 caratteri" }, 400);
      const { error } = await admin.auth.admin.updateUserById(u.id, { password });
      if (error) return json({ error: error.message }, 400);
      console.log(`hub-utenti: password impostata per ${u.email} da ${me.email}`);
      return json({ ok: true, email: u.email });
    }

    if (action === "set-role") {
      const u = await getUser(String(body.user_id || ""));
      const ruolo = String(body.ruolo || "");
      if (!RUOLI.includes(ruolo)) return json({ error: "Ruolo non valido" }, 400);
      if (u.id === me.id && ruolo !== "admin") return json({ error: "Non puoi togliere a te stesso il ruolo admin" }, 400);
      const { data, error } = await admin.auth.admin.updateUserById(u.id, {
        app_metadata: { ...(u.app_metadata || {}), role: ruolo },
        user_metadata: { ...(u.user_metadata || {}), role: ruolo },
      });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, user: mapUser(data.user, (await accessiDi([u.id])).get(u.id)) });
    }

    if (action === "create-user") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const cats = await categorieDb();
      const categorie = categorieValide(Array.isArray(body.categorie) ? body.categorie : [body.ruolo], cats);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Email non valida" }, 400);
      if (password.length < 8) return json({ error: "La password deve avere almeno 8 caratteri" }, 400);
      if (!categorie.length) return json({ error: "Scegli la categoria" }, 400);
      const ruolo = ruoloDa(categorie, cats);
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        app_metadata: { role: ruolo, bookup_sezioni: bookupSezioniDi(categorie, {}, cats) },
        user_metadata: { role: ruolo },
      });
      if (error) {
        const msg = /already|registered|exists/i.test(error.message) ? `Esiste già un account con email ${email}` : error.message;
        return json({ error: msg }, 400);
      }
      const { error: eAcc } = await admin.from("utenti_accessi").insert({
        user_id: data.user.id, email, categorie, aggiornato_da: me.email,
      });
      if (eAcc) console.log(`hub-utenti: utenti_accessi non scritta per ${email}: ${eAcc.message}`);
      console.log(`hub-utenti: creato ${email} [${categorie.join(",")}] da ${me.email}`);
      return json({ ok: true, user: await utenteCompleto(data.user.id) });
    }

    if (action === "set-gestore") {
      const u = await getUser(String(body.user_id || ""));
      const on = body.gestore === true;
      if (u.id === me.id && !on) return json({ error: "Non puoi togliere a te stesso la gestione utenti" }, 400);
      const { error } = await admin.auth.admin.updateUserById(u.id, {
        app_metadata: { ...(u.app_metadata || {}), gestione_utenti: on },
      });
      if (error) return json({ error: error.message }, 400);
      console.log(`hub-utenti: gestione_utenti=${on} a ${u.email} da ${me.email}`);
      return json({ ok: true, user: await utenteCompleto(u.id) });
    }

    if (action === "set-primo-accesso") {
      const u = await getUser(String(body.user_id || ""));
      const ruolo = u.app_metadata?.role || u.user_metadata?.role || "";
      if (ruolo !== "agente") return json({ error: "Il primo accesso si riattiva solo per gli agenti" }, 400);
      const { error } = await admin.auth.admin.updateUserById(u.id, {
        app_metadata: { ...(u.app_metadata || {}), primo_accesso: true },
      });
      if (error) return json({ error: error.message }, 400);
      console.log(`hub-utenti: primo accesso riattivato per ${u.email} da ${me.email}`);
      return json({ ok: true, user: await utenteCompleto(u.id) });
    }

    if (action === "set-bookup-sezioni") {
      const u = await getUser(String(body.user_id || ""));
      if (!Array.isArray(body.sezioni)) return json({ error: "sezioni deve essere un elenco" }, 400);
      const sezioni = [...new Set(body.sezioni.map((s: unknown) => String(s)))].filter((s) => SEZIONI_BOOKUP.includes(s));
      const { error } = await admin.auth.admin.updateUserById(u.id, {
        app_metadata: { ...(u.app_metadata || {}), bookup_sezioni: sezioni },
      });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, user: await utenteCompleto(u.id) });
    }

    return json({ error: "Azione sconosciuta" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, (e as any)?.status || 500);
  }
});
