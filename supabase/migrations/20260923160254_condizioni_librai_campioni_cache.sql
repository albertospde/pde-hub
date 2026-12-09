-- Titolo campione per editore usato da Condizioni librai (BookUp): solo titoli
-- Messaggerie in stato 1-1 (articleStatus 1 / articleSaleStatus 1) del
-- fornitore giusto. Scritto solo dall'edge function condizioni-librai.
create table if not exists public.condizioni_librai_campioni_cache (
  editore_nome text primary key,
  codice_editore text,
  ean text,
  checked_at timestamptz not null default now()
);
alter table public.condizioni_librai_campioni_cache enable row level security;
