/* PDE · accesso condiviso alle app (kit del PDE Hub, come pde-app-logo.css: si collega, non si copia)

   In ogni app PDE, nel <head>, PRIMA degli altri script:
     <script src="https://albertospde.github.io/pde-hub/assets/pde-accesso.js" data-login="#login-screen"></script>

   Cosa fa:
   1. Se l'utente è già collegato al PDE Hub (stessa sessione Supabase, stesso dominio albertospde.github.io)
      nasconde subito la schermata di login dell'app (selettore in data-login): l'app entra senza chiedere la password.
   2. Controlla se l'utente può usare questa app: regole qui sotto, basi delle sue categorie (tabella hub_categorie,
      Gestione utenti → Categorie e basi) e spunte della sua scheda (utenti_accessi). Se non può: popup "Non sei abilitato".
   3. "Vedi come": se l'app è aperta dal Hub con ?pde_simula=team|agenti (solo Alberto, Elisa, Emidio), si comporta
      come per quel gruppo. L'app può leggere window.PDE_ACCESSO.gruppo / .simula per adattare le sue sezioni.

   Attributi facoltativi dello <script>:
     data-login="#id"   selettore della schermata di login da nascondere quando la sessione c'è già
     data-app="URL"     indirizzo dell'app come nella card del Hub (di solito si ricava da solo dall'indirizzo della pagina)
     data-solo-regole   carica solo le regole (per la pagina Chi vede cosa), senza controlli né popup

   Attenzione: è un controllo di interfaccia. I dati restano protetti dalle regole (RLS) del database. */
(function () {
  'use strict';
  const SUPABASE_URL = 'https://tdflwenlylhctxssatax.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkZmx3ZW5seWxoY3R4c3NhdGF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzMzgyNzYsImV4cCI6MjA5MTkxNDI3Nn0.l35qEL7LOvyYuI1McQlVqj4vbyTqmlevcmqWbTGYi2Q';
  const CHIAVE_SESSIONE = 'sb-tdflwenlylhctxssatax-auth-token';
  const HUB = 'https://albertospde.github.io/pde-hub/';
  const GESTORI = ['alberto.simola@pde.it', 'elisa.ferrario@pde.it', 'emidio.portelli@pde.it'];
  const B = 'https://albertospde.github.io/';

  // ── Regole di base: chi può usare ogni app / card del Hub (stessa chiave delle card: il loro href) ──
  // gruppi: gest (gestori), team (admin), agenti, editori, librai. soloPer = solo queste email tra i gestori.
  // anche = singole email ammesse oltre ai gruppi (una spunta tolta nella scheda dell'utente vince comunque).
  const INT = ['gest', 'team'];
  const TUTTI = ['gest', 'team', 'agenti'];
  const REGOLE = {
    [B + 'giro-manager/']: { nome: 'Giro Manager', gruppi: INT },
    [B + 'prenota/']: { nome: 'BookUp', gruppi: TUTTI },
    [B + 'libra/']: { nome: 'PDE Libra', gruppi: INT.concat('librai') },
    [B + 'pde-festival/']: { nome: 'PDE Festival', gruppi: ['gest'], soloPer: ['alberto.simola@pde.it'] },
    [B + 'pde-condizioni-commerciali/']: { nome: 'Condizioni Commerciali', gruppi: INT },
    [B + 'note-di-credito/']: { nome: 'Note di Credito', gruppi: INT },
    [B + 'converti_upload/']: { nome: 'Converti Upload', gruppi: INT },
    [B + 'pde-analisi/']: { nome: 'PDE Analisi', gruppi: ['gest'],
      // account editori: solo Avanzamento evasioni con i loro editori (UTENTI_ACCOUNT nella pagina)
      anche: ['claudia.brizzi@pde.it', 'claudia.calavetta@pde.it', 'valeria.pallotta@pde.it', 'roberta.parrella@pde.it',
        'giulia.passarini@pde.it', 'federica.sala@pde.it', 'amaranta.valzasina@pde.it', 'gabriele.ventura@pde.it'] },
    [B + 'qdm_pde/']: { nome: 'Quote di Mercato', gruppi: INT },
    'https://bi.gfk-e.com/signin/': { nome: 'GfK Book Insights', gruppi: INT, esterno: true },
    [B + 'pde-hub/publisher/']: { nome: 'BookUp Publisher Edition', gruppi: ['gest', 'editori'] },
    [B + 'pde-hub/events/']: { nome: 'BookUp Events Edition', gruppi: ['gest'] },
    [B + 'contattaci/']: { nome: 'PDE Contattaci', gruppi: ['gest'] },
    [B + 'newsweek/']: { nome: 'PDE Newsweek', gruppi: INT },
    [B + 'indie-libri/']: { nome: 'Indie Libri', gruppi: INT },
    'https://rpn.feltrinelli.it/#/auth/login': { nome: 'PDE RPN', gruppi: TUTTI, esterno: true },
    'https://tdflwenlylhctxssatax.supabase.co/storage/v1/object/public/Template/Template%20Upload%20App%20RPN.xlsx': { nome: 'Template upload RPN', gruppi: TUTTI, esterno: true },
    'https://www.messaggerielibri.it': { nome: 'Portale Messaggerie', gruppi: TUTTI, esterno: true },
    'https://tdflwenlylhctxssatax.supabase.co/storage/v1/object/public/Template/TEMPLATE_UPLOAD_MELI.xlsx': { nome: 'Template upload Messaggerie', gruppi: TUTTI, esterno: true },
    [B + 'pde-planning/']: { nome: 'PDE Planning', gruppi: INT },
    [B + 'pde-hub/parking/']: { nome: 'PDE Parking', gruppi: INT },
    'https://saas.hrzucchetti.it/hrpfeltrinelli/jsp/login.jsp': { nome: 'Portale Zucchetti', gruppi: INT, esterno: true },
    [B + 'pde_ricercacopertine/']: { nome: 'Ricerca Copertine', gruppi: INT, senzaKit: true },
    [B + 'snellino/']: { nome: 'Snellino', gruppi: INT },
    [B + 'pde-hub/life/']: { nome: 'PDE Atlas', gruppi: ['gest'] },
    [B + 'pde-hub/visibilita/']: { nome: 'Chi vede cosa', gruppi: ['gest'] },
    [B + 'pde-hub/utilizzo/']: { nome: 'PDE Counter', gruppi: ['gest'] },
  };

  // valore di base per la pagina Chi vede cosa: { gest: 'si'|'filtro', team: 'si', ... }
  function predefiniti(href) {
    const r = REGOLE[href]; if (!r) return null;
    const v = {};
    r.gruppi.forEach(g => { v[g] = g === 'gest' && r.soloPer ? 'filtro' : 'si'; });
    return v;
  }

  // ── Permessi per singolo utente (Gestione utenti del Hub, tabella utenti_accessi) ──
  // Ogni utente ha una o più categorie: danno i permessi di partenza. Con i flag della sua scheda si aggiunge o si
  // toglie una singola app (voce = href come nelle REGOLE) o una singola sezione (voce = href + '#' + codice).
  // I gestori vedono sempre tutto e i loro flag non contano.
  const CATEGORIE = {
    admin: { nome: 'Admin', gruppo: 'team' },
    agente: { nome: 'Agente', gruppo: 'agenti' },
    editore: { nome: 'Editore', gruppo: 'editori' },
    libraio: { nome: 'Libraio', gruppo: 'librai' },
  };
  const GRUPPO_CATEGORIA = { team: 'admin', agenti: 'agente', editori: 'editore', librai: 'libraio' };
  // Sezioni delle app che leggono i flag. cat = categorie che la vedono di base.
  // applica: dove il flag ha già effetto ('agenti' = solo per chi è agente; assente = per tutti).
  const AD = ['admin'], AD_AG = ['admin', 'agente'], ED = ['editore'];
  const SEZIONI = {
    [B + 'prenota/']: [
      { c: 'giri-vendita', n: 'Giri Vendita ed Extra Giri, Materiali PDF', cat: AD_AG },
      { c: 'raccolta', n: 'Inserisci e verifica novità', cat: AD, applica: 'agenti' },
      { c: 'trasmissione', n: 'Trasmissione lancio novità', cat: AD, applica: 'agenti' },
      { c: 'iscrizione-lanci', n: 'Iscrizione titoli a lancio', cat: AD, applica: 'agenti' },
      { c: 'rifornimento', n: 'Inserisci rifornimenti', cat: AD, applica: 'agenti' },
      { c: 'ordini', n: 'Consultazione ordini', cat: AD, applica: 'agenti' },
      { c: 'cancella-prenotazioni', n: 'Cancella prenotazioni', cat: AD, applica: 'agenti' },
      { c: 'autorizza-rese', n: 'Autorizza rese', cat: AD, applica: 'agenti' },
      { c: 'inevasi', n: 'Analisi inevasi', cat: AD, applica: 'agenti' },
      { c: 'consultazione', n: 'Consultazione titoli', cat: AD_AG },
      { c: 'anagrafiche-titoli', n: 'Anagrafiche titoli', cat: AD, applica: 'agenti' },
      { c: 'carichi', n: 'Verifica carichi', cat: AD, applica: 'agenti' },
      { c: 'condizioni', n: 'Condizioni librai', cat: AD_AG },
      { c: 'ordini-urgenti', n: 'Ordini urgenti e sospesi', cat: AD_AG },
      { c: 'anagrafiche', n: 'Anagrafiche clienti', cat: AD_AG },
    ],
    [B + 'pde-hub/publisher/']: [
      { c: 'dashboard', n: 'Panoramica', cat: ED },
      { c: 'analisi', n: 'Analisi dati', cat: ED },
      { c: 'settori', n: 'Settori e sell-out', cat: ED },
      { c: 'giri', n: 'Giri vendita', cat: ED },
      { c: 'finegiri', n: 'Fine giro', cat: ED },
      { c: 'agenti', n: 'Agenti e zone', cat: ED },
      { c: 'investimenti', n: 'Investimenti', cat: ED },
      { c: 'invconf', n: 'Investimenti confermati', cat: ED },
      { c: 'stock', n: 'Stock MeLi', cat: ED },
      { c: 'alert', n: 'Alert approvvigionamento', cat: ED },
      { c: 'eventi', n: 'Eventi', cat: ED },
      { c: 'materiali', n: 'Materiali giri', cat: ED },
    ],
  };
  // Categorie di partenza di un utente senza scheda (account creati prima di utenti_accessi): dal ruolo
  function categorieDaRuolo(role) {
    return role === 'agente' ? ['agente'] : role === 'editore' ? ['editore'] : role === 'libraio' ? ['libraio'] : ['admin'];
  }
  // voce → { app, sez }. Alcuni indirizzi hanno già un "#" (RPN: .../#/auth/login): se la voce intera è un'app, non è una sezione
  function dividiVoce(voce) {
    if (REGOLE[voce] || !voce.includes('#')) return { app: voce, sez: '' };
    const i = voce.lastIndexOf('#');
    return { app: voce.slice(0, i), sez: voce.slice(i + 1) };
  }
  // Default del codice per una delle 4 categorie predefinite (regole delle app e sezioni qui sopra)
  function predefinitoCodice(voce, parte) {
    const { app, sez } = dividiVoce(voce);
    if (sez) {
      const d = (SEZIONI[app] || []).find(x => x.c === sez);
      return !d || d.cat.includes(parte);
    }
    const r = REGOLE[app];
    return !r || r.gruppi.includes(CATEGORIE[parte] && CATEGORIE[parte].gruppo);
  }
  // Base di una voce per un insieme di categorie. basi = { id: { parte_da, base } } dalla tabella hub_categorie
  // (Gestione utenti → Categorie e basi). Ogni categoria parte dal default del codice della predefinita da cui
  // "parte" e lo corregge con le spunte della sua base. Basta una categoria che la veda.
  function predefinito(voce, categorie, basi) {
    return (categorie || []).some(c => {
      const def = basi && basi[c];
      const b = def && def.base || {};
      if (Object.prototype.hasOwnProperty.call(b, voce)) return b[voce] === true;
      const parte = def ? def.parte_da : c;
      return CATEGORIE[parte] ? predefinitoCodice(voce, parte) : false;
    });
  }
  // prof = { gestore, email, categorie, permessi, basi }
  function puoVoce(voce, prof) {
    if (!prof) return true;
    const { app, sez } = dividiVoce(voce), r = REGOLE[app];
    if (prof.gestore) return !(r && r.soloPer && !sez) || r.soloPer.includes(String(prof.email || '').toLowerCase());
    const p = prof.permessi || {};
    if (Object.prototype.hasOwnProperty.call(p, voce)) return p[voce] === true;
    if (!sez && r && r.anche && r.anche.includes(String(prof.email || '').toLowerCase())) return true;
    return predefinito(voce, prof.categorie, prof.basi);
  }
  // righe di hub_categorie → { id: { nome, parte_da, base, predefinita } }
  function basiDa(righe) {
    const m = {};
    (righe || []).forEach(r => { m[r.id] = { nome: r.nome, parte_da: r.parte_da, base: r.base || {}, predefinita: !!r.predefinita, ordine: r.ordine }; });
    return m;
  }

  // ── Sessione condivisa col Hub ──
  function leggiSessione() {
    try { return JSON.parse(localStorage.getItem(CHIAVE_SESSIONE) || 'null'); } catch (e) { return null; }
  }
  function gruppoDi(user) {
    if (!user) return null;
    const email = String(user.email || '').toLowerCase();
    const md = user.app_metadata || {};
    const role = md.role || (user.user_metadata || {}).role || '';
    if (md.gestione_utenti === true || GESTORI.includes(email)) return 'gest';
    if (role === 'agente') return 'agenti';
    if (role === 'editore') return 'editori';
    if (role === 'libraio') return 'librai';
    return 'team';   // admin e altri ruoli interni, come nel Hub
  }

  // ── Questa app ──
  const script = document.currentScript;
  const attr = n => (script && script.getAttribute(n)) || '';
  const soloRegole = !!(script && script.hasAttribute('data-solo-regole'));
  function hrefApp() {
    const dato = attr('data-app');
    if (dato) return dato;
    const parti = location.pathname.split('/').filter(Boolean);
    // pagine dentro il repo del Hub: /pde-hub/<app>/ ; le altre: /<repo>/
    const n = parti[0] === 'pde-hub' && parti[1] && !/\.html?$/.test(parti[1]) ? 2 : 1;
    return B + parti.slice(0, n).join('/') + '/';
  }

  const api = { REGOLE, predefiniti, gruppoDi, CATEGORIE, GRUPPO_CATEGORIA, SEZIONI, categorieDaRuolo, predefinito, predefinitoCodice, puoVoce, basiDa,
    gruppo: null, simula: null, utente: null, abilitato: null, app: null, profilo: null,
    // l'app chiede se può mostrare una sua sezione: PDE_ACCESSO.puo('codice'). Senza sessione o profilo: sì
    puo(sez) { return !api.profilo || puoVoce(api.app + '#' + sez, api.profilo); } };
  window.PDE_ACCESSO = api;

  // ── PDE Counter: contatore di utilizzo (pagina utilizzo/ del Hub, tabella hub_uso_app) ──
  // Un utilizzo = primo gesto (clic, tasto, rotella, tocco) nell'app, o dopo 30 minuti senza gesti: le schede che il Hub
  // riapre da solo e le ricariche non contano. Si manda solo l'indirizzo dell'app: il database somma per giorno e gruppo,
  // senza nomi. L'ora dell'ultimo gesto resta nel browser. Mai in "Vedi come"; un errore qui non deve mai fermare l'app.
  (function contatore() {
    const PAUSA = 30 * 60000, CHIAVE = 'pde-uso:', questa = hrefApp();
    if (location.hostname !== 'albertospde.github.io') return;
    if ([B + 'pde-hub/visibilita/', B + 'pde-hub/utilizzo/'].includes(questa)) return;
    let errori = 0;
    const inCorso = {};
    async function conta(href, clic) {
      try {
        if (errori > 2 || inCorso[href]) return;
        if (!clic && (api.abilitato === false || new URLSearchParams(location.search).get('pde_simula'))) return;
        const sess = leggiSessione(), ora = Date.now();
        if (!sess || !sess.access_token || (sess.expires_at || 0) * 1000 < ora) return;
        const giorno = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
        let prima = {};
        try { prima = JSON.parse(localStorage.getItem(CHIAVE + href) || '{}') || {}; } catch (e) {}
        const segna = () => localStorage.setItem(CHIAVE + href, JSON.stringify({ t: ora, g: giorno }));
        if (prima.g === giorno && ora - prima.t < PAUSA) { segna(); return; }
        inCorso[href] = true;
        const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/hub_uso_conta`, { method: 'POST', keepalive: true,
          headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + sess.access_token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_app: href, p_nuovo: prima.g !== giorno }) });
        if (r.ok) segna(); else errori++;
      } catch (e) { errori++; }
      finally { inCorso[href] = false; }
    }
    let ultimo = 0;
    const gesto = () => { const t = Date.now(); if (t - ultimo < 5000) return; ultimo = t; conta(questa); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(n => window.addEventListener(n, gesto, { capture: true, passive: true }));
    // Dal Hub: siti esterni e app senza questo kit si contano dal clic sulla card (cosa succede dopo non si vede)
    if (questa === HUB) document.addEventListener('click', e => {
      const a = e.target && e.target.closest && e.target.closest('a[href]'), h = a && a.getAttribute('href'), r = h && REGOLE[h];
      if (r && (r.senzaKit || (r.esterno && !h.includes('/storage/')))) conta(h, true);
    }, true);
  })();
  if (soloRegole) return;

  const app = hrefApp();
  api.app = app;
  const regola = REGOLE[app];

  // 1. sessione già presente: login nascosto subito (prima che l'app lo disegni)
  const selLogin = attr('data-login');
  const stile = document.createElement('style');
  stile.textContent = (selLogin ? `html.pde-sessione ${selLogin}{display:none!important}` : '') +
    '#pde-accesso-no{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;' +
    'background:rgba(6,12,28,.72);backdrop-filter:blur(6px);font-family:Montserrat,"Segoe UI",system-ui,sans-serif}' +
    '#pde-accesso-no .box{background:#fff;color:#0f1c4d;border-radius:18px;max-width:420px;width:100%;padding:26px 24px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.4)}' +
    '#pde-accesso-no .ico{width:54px;height:54px;border-radius:50%;margin:0 auto 12px;display:grid;place-items:center;background:#fdecec;color:#c43d3d;font-size:26px}' +
    '#pde-accesso-no h2{margin:0 0 8px;font-size:19px}#pde-accesso-no p{margin:0 0 18px;color:#45587e;font-size:14px;line-height:1.45}' +
    '#pde-accesso-no a,#pde-accesso-no button{display:inline-block;border:0;border-radius:10px;padding:10px 18px;font:600 14px inherit;font-family:inherit;cursor:pointer;text-decoration:none;' +
    'background:linear-gradient(135deg,#1f6fe5,#00b4e8);color:#fff}';
  (document.head || document.documentElement).appendChild(stile);

  function simulazioneRichiesta(gruppoVero) {
    let g = null;
    try { g = new URLSearchParams(location.search).get('pde_simula'); } catch (e) {}
    return g && gruppoVero === 'gest' && ['team', 'agenti', 'editori', 'librai'].includes(g) ? g : null;
  }

  let ultimoToken = undefined;
  async function caricaBasi(token) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/hub_categorie?select=id,nome,parte_da,base,predefinita,ordine`,
        { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token } });
      return basiDa(r.ok ? await r.json() : []);
    } catch (e) { return {}; }
  }

  function popup(nome) {
    if (document.getElementById('pde-accesso-no')) return;
    const dentroHub = (() => { try { return window.parent !== window && typeof window.parent.goHome === 'function'; } catch (e) { return false; } })();
    const d = document.createElement('div');
    d.id = 'pde-accesso-no';
    d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="box"><div class="ico">🔒</div><h2>Non sei abilitato ad accedere a questa app</h2>' +
      `<p>${nome ? nome + ' non è' : 'Questa app non è'} tra quelle abilitate per il tuo account. Se ti serve, chiedi ad Alberto, Elisa o Emidio.</p>` +
      (dentroHub ? '<button type="button">Torna al PDE Hub</button>' : `<a href="${HUB}">Torna al PDE Hub</a>`) + '</div>';
    const metti = () => { document.body.appendChild(d); };
    document.body ? metti() : document.addEventListener('DOMContentLoaded', metti);
    const b = d.querySelector('button');
    if (b) b.addEventListener('click', () => { try { window.parent.goHome(); } catch (e) { location.href = HUB; } });
  }
  function togliPopup() { const d = document.getElementById('pde-accesso-no'); if (d) d.remove(); }

  async function controlla() {
    const sess = leggiSessione();
    const token = sess && sess.access_token || null;
    if (token === ultimoToken) return;
    ultimoToken = token;
    document.documentElement.classList.toggle('pde-sessione', !!(sess && sess.user && (sess.refresh_token || (sess.expires_at || 0) * 1000 > Date.now())));
    if (!sess || !sess.user) { api.utente = api.gruppo = api.simula = api.profilo = null; api.abilitato = null; togliPopup(); return; }
    const vero = gruppoDi(sess.user);
    const simula = simulazioneRichiesta(vero);
    const gruppo = simula || vero;
    api.utente = sess.user; api.gruppo = gruppo; api.simula = simula;
    // profilo per i permessi: categorie e flag della scheda utente (in "Vedi come" quelli di base del gruppo simulato)
    const email = String(sess.user.email || '').toLowerCase();
    if (gruppo === 'gest') api.profilo = { gestore: true, email };
    else {
      const basi = await caricaBasi(token);
      const riga = simula ? null : await caricaProfilo(token, sess.user.id);
      const md = sess.user.app_metadata || {};
      const categorie = simula ? [GRUPPO_CATEGORIA[simula]]
        : riga && riga.categorie && riga.categorie.length ? riga.categorie : categorieDaRuolo(md.role || (sess.user.user_metadata || {}).role || '');
      api.profilo = { gestore: false, email, categorie, permessi: simula ? {} : (riga && riga.permessi) || {},
        basi, codice_agente: riga && riga.codice_agente || null,
        codici_editore: riga && riga.codici_editore || [], codice_cliente: riga && riga.codice_cliente || null };
    }
    if (!regola) { api.abilitato = true; avvisa(gruppo, simula, true); return; }   // app non in elenco: nessun blocco
    const ok = puoVoce(app, api.profilo);
    api.abilitato = ok;
    if (ok) togliPopup(); else popup(regola.nome);
    avvisa(gruppo, simula, ok);
  }
  function avvisa(gruppo, simula, abilitato) {
    try { document.dispatchEvent(new CustomEvent('pde-accesso', { detail: { gruppo, simula, abilitato } })); } catch (e) {}
  }
  async function caricaProfilo(token, userId) {
    if (!userId) return null;
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/utenti_accessi?select=categorie,permessi,codice_agente,codici_editore,codice_cliente&user_id=eq.${encodeURIComponent(userId)}`,
        { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token } });
      const righe = r.ok ? await r.json() : [];
      return righe[0] || null;
    } catch (e) { return null; }
  }

  // Sessione salvata ma non più valida (utente bloccato o cancellato, rinnovo fallito): il login torna visibile,
  // invece di restare nascosto davanti a una pagina vuota. Le app possono anche chiamare PDE_ACCESSO.mostraLogin().
  api.mostraLogin = () => { document.documentElement.classList.remove('pde-sessione'); api.sessioneValida = false; togliPopup(); };
  let verificato = null;
  async function verificaSessione() {
    const sess = leggiSessione();
    if (!sess || !sess.access_token || !sess.user) return;
    const scaduta = (sess.expires_at || 0) * 1000 < Date.now();
    if (scaduta) {
      // l'app di solito la rinnova da sola: se dopo 2 minuti è ancora scaduta, il rinnovo non è riuscito
      if ((sess.expires_at || 0) * 1000 < Date.now() - 120000) api.mostraLogin();
      return;
    }
    if (verificato === sess.access_token) return;
    try {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + sess.access_token } });
      if (r.status === 401 || r.status === 403) {
        verificato = sess.access_token;   // non si richiede di nuovo a ogni giro
        if ((leggiSessione() || {}).access_token === sess.access_token) api.mostraLogin();
      }
      else if (r.ok) { verificato = sess.access_token; api.sessioneValida = true; }
    } catch (e) { /* rete assente: non si decide nulla */ }
  }

  controlla().then(verificaSessione);
  // login fatto dentro l'app, uscita o cambio account in un'altra scheda: si ricontrolla
  window.addEventListener('storage', e => { if (e.key === CHIAVE_SESSIONE) controlla(); });
  setInterval(() => { controlla(); verificaSessione(); }, 2000);
})();
