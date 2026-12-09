create table if not exists rifornimento_trasmessi (
  id bigint generated always as identity primary key,
  ean text not null,
  cliente_code text not null,
  cedola_nome text,
  giro_nome text,
  qta integer,
  data_trasmissione timestamptz not null default now(),
  utente text
);

create index if not exists idx_rifornimento_trasmessi_lookup
  on rifornimento_trasmessi (ean, cliente_code, cedola_nome);

alter table rifornimento_trasmessi enable row level security;

create policy "Consenti tutto agli utenti autenticati"
  on rifornimento_trasmessi
  for all
  to authenticated
  using (true)
  with check (true);
