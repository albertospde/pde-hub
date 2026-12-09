create table if not exists public.pesi_cliente_editore (
  id bigserial primary key,
  codice_cliente text not null,
  codice_editore text not null,
  percentuale numeric not null default 0,
  updated_at timestamptz not null default now(),
  unique (codice_cliente, codice_editore)
);

alter table public.pesi_cliente_editore enable row level security;

create policy "solo autenticati" on public.pesi_cliente_editore
  for all
  using (true)
  with check (true);

create index if not exists idx_pesi_cliente_editore_editore on public.pesi_cliente_editore (codice_editore);
create index if not exists idx_pesi_cliente_editore_cliente on public.pesi_cliente_editore (codice_cliente);
