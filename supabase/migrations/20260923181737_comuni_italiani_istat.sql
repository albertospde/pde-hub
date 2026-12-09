create table if not exists public.comuni_italiani (
  codice_istat text primary key,
  nome text not null,
  nomi_norm text[] not null,
  sigla text not null,
  provincia text not null,
  regione text,
  cap text[] not null default '{}'
);
create index if not exists comuni_italiani_nomi_norm_gin on public.comuni_italiani using gin (nomi_norm);
create index if not exists comuni_italiani_cap_gin on public.comuni_italiani using gin (cap);
alter table public.comuni_italiani enable row level security;
drop policy if exists "lettura autenticati" on public.comuni_italiani;
create policy "lettura autenticati" on public.comuni_italiani for select to authenticated using (true);
comment on table public.comuni_italiani is 'Elenco ISTAT comuni (fonte matteocontrini/comuni-json) per ricavare la provincia da città/CAP — usato da Ordini Urgenti in BookUp';
