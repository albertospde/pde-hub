create table if not exists public.meli_credentials (
  user_id uuid primary key references auth.users(id),
  meli_username text,
  cookie_header text,
  updated_at timestamptz not null default now()
);

alter table public.meli_credentials enable row level security;
-- Nessuna policy per anon/authenticated: raggiungibile SOLO dalla Edge Function
-- rpn-sync tramite service role (bypassa RLS), stesso pattern di rpn_credentials.
