alter table public.meli_credentials
  add column if not exists meli_password text;
