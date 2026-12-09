create table if not exists public.rifornimento_accounts (
  id text primary key,
  display_name text not null,
  username text not null,
  password text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.rifornimento_accounts enable row level security;
-- Nessuna policy per anon/authenticated: la tabella e' raggiungibile SOLO
-- dalla Edge Function rpn-sync tramite la service role key (che bypassa RLS).
-- L'accesso e' comunque ulteriormente ristretto lato Edge Function ai soli
-- utenti con ruolo RPN "amministratore".
