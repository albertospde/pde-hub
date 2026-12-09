// Edge function "hub-primo-accesso" (PDE Hub → login → "Primo accesso") — v1.
// Permette a un agente che non è mai entrato di impostarsi la password da solo, senza email.
// L'utente non è ancora loggato: il Hub la chiama con la chiave anon (verify_jwt resta attivo).
// Azioni:
//   check { email }            -> ok se esiste un account agente mai entrato con quell'email
//   set   { email, password }  -> ricontrolla le stesse condizioni e imposta la password
// Consentito solo ad account agente non bloccati che non sono mai entrati, oppure con
// app_metadata.primo_accesso = true (riattivato da un gestore). Dopo l'uso il flag torna false:
// la funzione non può essere usata per cambiare la password di chi è già entrato.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } });
}

function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function findUserByEmail(email: string) {
  const admin = adminClient();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("Lettura utenti: " + error.message);
    const users = data.users || [];
    const u = users.find((x) => String(x.email || "").toLowerCase() === email);
    if (u) return u;
    if (users.length < 200) break;
  }
  return null;
}

// Restituisce l'utente se può fare il primo accesso, altrimenti un messaggio per l'utente.
async function verifica(emailRaw: unknown): Promise<{ user?: any; error?: string }> {
  const email = String(emailRaw || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Inserisci un'email valida." };
  const u = await findUserByEmail(email);
  if (!u) return { error: "Email non trovata. Controlla di averla scritta bene o contatta l'amministratore." };
  const ruolo = u.app_metadata?.role || u.user_metadata?.role || "";
  if (ruolo !== "agente") return { error: "Il primo accesso è riservato agli agenti. Usa Accedi." };
  if (u.banned_until && new Date(u.banned_until) > new Date()) return { error: "Account bloccato: contatta l'amministratore." };
  // primo accesso consentito se non è mai entrato, oppure se un gestore l'ha riattivato (hub-utenti → set-primo-accesso)
  if (u.last_sign_in_at && u.app_metadata?.primo_accesso !== true) return { error: "Hai già fatto il primo accesso: usa Accedi con la tua password o \"Password dimenticata?\"." };
  return { user: u };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  try {
    if (req.method !== "POST") return json({ error: "Metodo non supportato" }, 405);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    if (action === "check") {
      const v = await verifica(body.email);
      if (v.error) return json({ error: v.error }, 400);
      return json({ ok: true });
    }

    if (action === "set") {
      const password = String(body.password || "");
      if (password.length < 8) return json({ error: "La password deve avere almeno 8 caratteri." }, 400);
      const v = await verifica(body.email);
      if (v.error) return json({ error: v.error }, 400);
      const { error } = await adminClient().auth.admin.updateUserById(v.user.id, {
        password, email_confirm: true,
        app_metadata: { ...(v.user.app_metadata || {}), primo_accesso: false },
      });
      if (error) return json({ error: error.message }, 400);
      console.log(`hub-primo-accesso: password impostata da ${v.user.email}`);
      return json({ ok: true });
    }

    return json({ error: "Azione sconosciuta" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
