import { createClient } from "jsr:@supabase/supabase-js@2";

const RPN_SYNC_BASE = "https://tdflwenlylhctxssatax.supabase.co/functions/v1/rpn-sync";
const SUPABASE_URL = "https://tdflwenlylhctxssatax.supabase.co";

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

async function requireUser(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Header Authorization mancante");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(SUPABASE_URL, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Utente non autenticato");
  return data.user;
}

// Giovedì della settimana corrente (Europe/Rome), come YYYY-MM-DD
function giovediSettimanaCorrente(): string {
  const now = new Date();
  const romeStr = now.toLocaleString("en-US", { timeZone: "Europe/Rome" });
  const rome = new Date(romeStr);
  const day = rome.getDay(); // 0=dom ... 4=gio
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(rome);
  monday.setDate(rome.getDate() - diffToMonday);
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  return thursday.toISOString().slice(0, 10);
}

function isoDate(s: string | null | undefined): string | null {
  if (!s) return null;
  return s.slice(0, 10);
}

async function callRpnSync(authHeader: string, path: string): Promise<any> {
  const res = await fetch(`${RPN_SYNC_BASE}${path}`, {
    headers: { Authorization: authHeader },
  });
  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch (_e) {
    throw new Error(`rpn-sync${path}: risposta non JSON (status ${res.status}): ${text.slice(0, 300)}`);
  }
  if (!res.ok) {
    throw new Error(`rpn-sync${path} fallito (status ${res.status}): ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

// Trova il lancio la cui data di Termine iscrizione == giovedì della settimana corrente,
// cercando prima tra i lanci APERTI (caso normale) e poi tra i CHIUSI (fallback, es. se
// il lancio della settimana è già stato chiuso da Messaggerie all'orario del giovedì 13:00).
async function trovaLancioSettimana(authHeader: string, anno: number): Promise<{ launchNumber: string; launchYear: number } | null> {
  const giovedi = giovediSettimanaCorrente();
  const [open, closed] = await Promise.all([
    callRpnSync(authHeader, `/lanci-list?anno=${anno}&stato=open`),
    callRpnSync(authHeader, `/lanci-list?anno=${anno}&stato=closed`),
  ]);
  const launches = [...(open.launches || []), ...(closed.launches || [])];
  const match = launches.find((l: any) => isoDate(l.registrationLimit) === giovedi);
  return match ? { launchNumber: match.launchNumber, launchYear: match.launchYear } : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  try {
    await requireUser(req); // valida solo che l'utente sia loggato in GiroManager
    const authHeader = req.headers.get("Authorization")!;

    const url = new URL(req.url);
    const annoParam = url.searchParams.get("anno");
    const numeroParam = url.searchParams.get("numero"); // es. "38.0", opzionale
    const checkOnly = url.searchParams.get("check") === "1";
    const anno = annoParam ? parseInt(annoParam, 10) : new Date().getFullYear();

    // Modalità "check": restituisce l'elenco dei lanci di Messaggerie per l'anno,
    // sia APERTI che CHIUSI, così il frontend può trovare da solo il primo non
    // ancora caricato in lanci_settimanali e mostrare il tasto "+ Aggiungi lancio N"
    // — anche se quel lancio ha già superato il termine iscrizione (chiuso): se non
    // è mai stato creato in GiroManager va comunque proposto, non nascosto solo
    // perché è scaduto su Messaggerie. Nessuna scrittura sul DB in questa modalità.
    if (checkOnly) {
      const [open, closed] = await Promise.all([
        callRpnSync(authHeader, `/lanci-list?anno=${anno}&stato=open`),
        callRpnSync(authHeader, `/lanci-list?anno=${anno}&stato=closed`),
      ]);
      const raw = [...(open.launches || []), ...(closed.launches || [])];
      const seen = new Set<string>();
      const launches = raw
        .map((l: any) => ({
          numero_lancio: parseFloat(l.launchNumber),
          numero_lancio_db: Math.round(parseFloat(l.launchNumber) * 10),
          anno_lancio: l.launchYear,
          termine_iscrizione: isoDate(l.registrationLimit),
        }))
        .filter((l: any) => Number.isFinite(l.numero_lancio))
        // Esclude le cedole integrative (numero con decimale, es. 4.1, 17.2): sono
        // sub-lanci nella stessa data del lancio principale, già gestiti a parte
        // col campo manuale "Ced.Integrativa" sulla riga del lancio principale —
        // non vanno proposti come lanci autonomi da creare qui.
        .filter((l: any) => Number.isInteger(l.numero_lancio))
        .filter((l: any) => {
          const key = `${l.anno_lancio}|${l.numero_lancio_db}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((a: any, b: any) => a.numero_lancio - b.numero_lancio);
      return jsonResponse({ launches });
    }

    // 1. Determina il lancio target: quello passato esplicitamente, o quello della settimana
    let numeroLancio: number;
    let annoLancio: number;
    if (numeroParam) {
      numeroLancio = parseFloat(numeroParam);
      annoLancio = anno;
    } else {
      const found = await trovaLancioSettimana(authHeader, anno);
      if (!found) {
        return jsonResponse({
          error: "LANCIO_SETTIMANA_NON_TROVATO",
          message: "Nessun lancio con termine iscrizione = giovedì di questa settimana.",
        }, 404);
      }
      numeroLancio = parseFloat(found.launchNumber);
      annoLancio = found.launchYear;
    }

    // 2. Estrae i titoli live dal lancio. "numeroApi" è il valore ×10 (es. 380 per il
    //    lancio 38.0) — è la stessa convenzione già usata in tutta lanci_settimanali
    //    (370, 360, 350... per i lanci 37.0, 36.0, 35.0) e va usata anche per num_lancio,
    //    non il numero "umano" (38).
    const numeroApi = Math.round(numeroLancio * 10);
    const detail = await callRpnSync(authHeader, `/lanci-detail?anno=${annoLancio}&numero=${numeroApi}`);
    const titoliApi: any[] = detail.titles || [];

    const payload = titoliApi.map((t: any) => ({
      anno_lancio: annoLancio,
      num_lancio: numeroApi,
      ean: t.eanCode,
      codice_editore: t.vendorCode || "",
      editore: t.vendor || "",
      titolo: t.longArticleTitle || t.shortArticleTitle || "",
      autore: t.author || "",
      prezzo: t.priceList ?? 0,
      // P.O. MELI = quantità "orderedCopies" già confermata da Messaggerie stessa:
      // la impostiamo sia su iscrizione che su trasmesso, così il dato resta sempre
      // allineato in tempo reale senza bisogno del secondo upload manuale "trasmesso".
      prenotato_iscrizione: t.orderedCopies ?? 0,
      prenotato_trasmesso: t.orderedCopies ?? 0,
    })).filter((p: any) => p.ean);

    const eans = payload.map((p: any) => p.ean);

    // 3. "Spostamento": se un EAN era iscritto a un lancio precedente ed è ricomparso qui,
    //    lo rimuoviamo dal lancio vecchio (stessa identica query REST usata dall'upload manuale,
    //    con il token dell'utente loggato — non service role — per rispettare le stesse regole
    //    di accesso già in vigore per il resto dell'app).
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    if (eans.length > 0) {
      for (let i = 0; i < eans.length; i += 200) {
        const batch = eans.slice(i, i + 200);
        const eanList = batch.join(",");
        const delResp = await fetch(
          `${SUPABASE_URL}/rest/v1/lanci_settimanali?ean=in.(${eanList})&not.and=(anno_lancio.eq.${annoLancio},num_lancio.eq.${numeroApi})`,
          {
            method: "DELETE",
            headers: {
              apikey: anonKey,
              Authorization: authHeader,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
          }
        );
        if (!delResp.ok) console.warn("Pulizia lanci precedenti non riuscita:", await delResp.text());
      }
    }

    // 4. Upsert dei titoli attuali (stesso RPC usato dall'upload manuale)
    if (payload.length > 0) {
      for (let i = 0; i < payload.length; i += 500) {
        const batch = payload.slice(i, i + 500);
        const upResp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/upsert_lanci`, {
          method: "POST",
          headers: { apikey: anonKey, Authorization: authHeader, "Content-Type": "application/json" },
          body: JSON.stringify({ payload: batch }),
        });
        if (!upResp.ok) throw new Error("Errore upsert_lanci: " + (await upResp.text()));
      }
    }

    // 5. Pulizia titoli usciti dal lancio (l'editore ha cancellato l'iscrizione su Messaggerie)
    const cleanupResp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cleanup_lancio_orphans`, {
      method: "POST",
      headers: { apikey: anonKey, Authorization: authHeader, "Content-Type": "application/json" },
      body: JSON.stringify({ p_anno: annoLancio, p_num: numeroApi, p_eans: eans }),
    });
    if (!cleanupResp.ok) console.warn("Pulizia titoli usciti dal lancio non riuscita:", await cleanupResp.text());

    return jsonResponse({
      numero_lancio: numeroLancio,
      numero_lancio_db: numeroApi,
      anno_lancio: annoLancio,
      titoli_sincronizzati: payload.length,
    });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: message }, 500);
  }
});
