// Promemoria presenze (Planning PDE) via Resend.
// La chiave Resend NON sta nel codice: si legge da public.app_secrets (name = 'resend_api_key'),
// leggibile solo con la service role. Per cambiarla:
//   update public.app_secrets set value = '<nuova chiave>' where name = 'resend_api_key';
import { createClient } from "jsr:@supabase/supabase-js@2";

async function chiaveResend(): Promise<string> {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.from("app_secrets").select("value").eq("name", "resend_api_key").maybeSingle();
  if (error || !data?.value) throw new Error("Chiave Resend non trovata in app_secrets");
  return data.value;
}

const EMAILS = [
  'emidio.portelli@pde.it',
  'claudia.brizzi@pde.it',
  'roberta.cagliani@pde.it',
  'rachele.cassoli@pde.it',
  'serena.bottalico@pde.it',
  'roberta.cozzarizza@pde.it',
  'elisa.ferrario@pde.it',
  'valeria.pallotta@pde.it',
  'federica.sala@pde.it',
  'alberto.simola@pde.it',
  'paolo.soraci@pde.it',
  'amaranta.valzasina@pde.it',
  'sergio.miserini@pde.it',
  'claudia.calavetta@pde.it',
  'anna.frosini@pde.it',
  'federico.marchi@pde.it',
  'roberta.parrella@pde.it',
  'giulia.passarini@pde.it',
  'gabriele.ventura@pde.it',
  'laura.mercuri@pde.it',
  'chiara.piazzolla@stage.pde.it',
  'ludovica.argiolas@stage.pde.it',
];

Deno.serve(async () => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${await chiaveResend()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'Planning PDE <noreply@pde.it>',
      to: EMAILS,
      subject: '📅 Ricorda: compila le presenze per la prossima settimana',
      html: `<p>Ciao,</p><p>ricorda di compilare le <strong>presenze per la settimana prossima</strong> su Planning Presenze PDE.</p><p><a href="https://albertospde.github.io/pde-planning/planning_presenze.html" style="background:#2d4fa0;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:bold;">📅 Apri Planning Presenze</a></p><p>Grazie!</p>`
    })
  });
  const data = await res.json();
  return new Response(JSON.stringify(data), { status: 200 });
});
