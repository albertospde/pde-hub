create table public.condizioni_richieste (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  tipo_richiesta text,
  data_decorrenza date,
  clienti jsonb,
  editori jsonb,
  utente_email text
);

alter table public.condizioni_richieste enable row level security;

create policy "authenticated_all" on public.condizioni_richieste
  for all
  to authenticated
  using (true)
  with check (true);
