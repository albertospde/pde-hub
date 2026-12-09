-- Gestione utenti (PDE Hub): categorie, collegamenti e eccezioni per singolo utente.
-- permessi: { "<voce>": true|false } dove voce = href della card/app, oppure href + '#' + codice sezione.
-- Senza voce vale il default della categoria. Scritture solo dalla edge function hub-utenti (service role).
create table if not exists public.utenti_accessi (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  categorie text[] not null default '{}',
  codice_agente text,
  codici_editore text[] not null default '{}',
  codice_cliente text,
  permessi jsonb not null default '{}'::jsonb,
  aggiornato_da text,
  aggiornato_il timestamptz not null default now(),
  constraint utenti_accessi_categorie_ok check (categorie <@ array['admin','agente','editore','libraio']::text[])
);
alter table public.utenti_accessi enable row level security;
drop policy if exists utenti_accessi_leggi_propria on public.utenti_accessi;
create policy utenti_accessi_leggi_propria on public.utenti_accessi for select to authenticated
  using (user_id = auth.uid() or coalesce((auth.jwt() -> 'app_metadata' ->> 'gestione_utenti')::boolean, false));
create index if not exists utenti_accessi_email_idx on public.utenti_accessi (lower(email));
