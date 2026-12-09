create table if not exists public.giro_cedola_stato (
  tipo text not null check (tipo in ('giro','extra')),
  chiave text not null,
  chiuso boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (tipo, chiave)
);

alter table public.giro_cedola_stato enable row level security;

create policy "solo autenticati" on public.giro_cedola_stato
  for all
  using (true)
  with check (true);
