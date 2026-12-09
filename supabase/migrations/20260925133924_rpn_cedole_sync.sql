
create table if not exists public.rpn_cedole_sync (
  n_cedola text primary key,
  rpn_cedola_id integer,
  rpn_giro_id integer,
  rpn_stato text,
  data_inizio date,
  data_fine date,
  titoli_gm integer,
  titoli_rpn integer,
  mancanti jsonb not null default '[]'::jsonb,   -- EAN non ancora in anagrafica RPN
  ultimo_esito jsonb,
  ultimo_sync timestamptz,
  ultimo_utente uuid,
  retry_auto boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.rpn_cedole_sync enable row level security;
create policy "solo autenticati lettura" on public.rpn_cedole_sync for select to authenticated using (true);

-- segreto per le chiamate del job notturno (letto solo da service role e da pg_cron)
create table if not exists public.app_secrets (name text primary key, value text not null);
alter table public.app_secrets enable row level security;
insert into public.app_secrets(name, value) values ('rpn_cedola_cron', encode(gen_random_bytes(24), 'hex'))
on conflict (name) do nothing;
