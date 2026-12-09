-- Gestione utenti: categorie con la loro base (cosa vede di partenza chi ne fa parte).
-- Le 4 predefinite (admin, agente, editore, libraio) non si cancellano. Una categoria nuova "parte da" una
-- predefinita: ne eredita base del codice, ruolo (app_metadata.role) e quindi l'accesso ai dati.
-- base: { "<voce>": true|false } solo dove si scosta dal default del codice (voce = href app o href#sezione).
-- Lettura per tutti gli autenticati (servono a calcolare cosa vede ognuno); scritture solo da hub-utenti.
create table if not exists public.hub_categorie (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  nome text not null,
  parte_da text not null check (parte_da in ('admin','agente','editore','libraio')),
  predefinita boolean not null default false,
  base jsonb not null default '{}'::jsonb,
  ordine integer not null default 100,
  aggiornata_da text,
  aggiornata_il timestamptz not null default now()
);
alter table public.hub_categorie enable row level security;
drop policy if exists hub_categorie_leggi on public.hub_categorie;
create policy hub_categorie_leggi on public.hub_categorie for select to authenticated using (true);
insert into public.hub_categorie (id, nome, parte_da, predefinita, ordine) values
  ('admin', 'Admin', 'admin', true, 1), ('agente', 'Agente', 'agente', true, 2),
  ('editore', 'Editore', 'editore', true, 3), ('libraio', 'Libraio', 'libraio', true, 4)
on conflict (id) do nothing;
-- le categorie di un utente ora possono essere anche quelle nuove (le controlla hub-utenti)
alter table public.utenti_accessi drop constraint if exists utenti_accessi_categorie_ok;
