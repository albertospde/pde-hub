create table if not exists meli_shared_credentials (
  id text primary key,
  username text not null,
  password text not null,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table meli_shared_credentials enable row level security;

-- Solo il service role (usato dalla edge function) puo' leggere/scrivere:
-- nessuna policy per "authenticated", quindi il client mai vede queste righe.
