create table if not exists public.anagrafiche_clienti (
  codice_cliente text primary key,
  rpn_id integer,
  ragione_sociale text,
  indirizzo text,
  cap text,
  citta text,
  provincia text,
  regione text,
  partita_iva text,
  gruppo_codice text,
  gruppo_desc text,
  stato text,
  motivo text,
  agenti text[] not null default '{}',
  agenti_codici text[] not null default '{}',
  synced_at timestamptz not null default now()
);
create index if not exists anag_cli_ragsoc_idx on public.anagrafiche_clienti (lower(ragione_sociale));
create index if not exists anag_cli_piva_idx on public.anagrafiche_clienti (partita_iva);
create index if not exists anag_cli_gruppo_idx on public.anagrafiche_clienti (gruppo_codice);
create index if not exists anag_cli_agenti_codici_idx on public.anagrafiche_clienti using gin (agenti_codici);

create table if not exists public.anagrafiche_clienti_sync_log (
  id bigserial primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  esito text,
  n_clienti integer,
  n_rimossi integer,
  errore text,
  origine text
);

alter table public.anagrafiche_clienti enable row level security;
alter table public.anagrafiche_clienti_sync_log enable row level security;

-- helper: utente BookUp amministratore RPN?
create or replace function public.is_bookup_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from rpn_credentials rc where rc.user_id = auth.uid() and rc.role = 'amministratore');
$$;

-- helper: codice operativo dell'agente loggato
create or replace function public.bookup_codice_agente()
returns text language sql stable security definer set search_path = public as $$
  select ap.codice_operativo from rpn_credentials rc join agenti_pde ap on ap.rpn_username = rc.rpn_username where rc.user_id = auth.uid() limit 1;
$$;

drop policy if exists anag_cli_select on public.anagrafiche_clienti;
create policy anag_cli_select on public.anagrafiche_clienti for select to authenticated
using (
  public.is_bookup_admin()
  or public.bookup_codice_agente() = any(agenti_codici)
  or exists (select 1 from public.agente_cliente_editore ace
             where ace.agente_codice = public.bookup_codice_agente()
               and ace.codice_cliente = anagrafiche_clienti.codice_cliente)
);

drop policy if exists anag_cli_log_select on public.anagrafiche_clienti_sync_log;
create policy anag_cli_log_select on public.anagrafiche_clienti_sync_log for select to authenticated using (true);
