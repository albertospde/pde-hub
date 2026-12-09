-- PDE Hub, calendario della home: attività inserite a mano su un giorno (clic sul giorno → "Aggiungi").
-- Lettura e inserimento per gli utenti con ruolo admin (chi vede il calendario); si cancella solo la propria
-- attività (i gestori utenti tutte). Nel Hub la usano tutti quelli che vedono il calendario (admin, mai gli agenti).

create table if not exists public.hub_attivita (
  id bigint generated always as identity primary key,
  giorno date not null,
  titolo text not null check (char_length(btrim(titolo)) between 1 and 200),
  creato_da text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  creato_il timestamptz not null default now()
);
create index if not exists hub_attivita_giorno_idx on public.hub_attivita (giorno);

alter table public.hub_attivita enable row level security;

drop policy if exists hub_attivita_select on public.hub_attivita;
create policy hub_attivita_select on public.hub_attivita for select to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin');

drop policy if exists hub_attivita_insert on public.hub_attivita;
create policy hub_attivita_insert on public.hub_attivita for insert to authenticated
  with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
              and creato_da = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists hub_attivita_delete on public.hub_attivita;
create policy hub_attivita_delete on public.hub_attivita for delete to authenticated
  using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
         and (creato_da = lower(coalesce(auth.jwt() ->> 'email', ''))
              or coalesce((auth.jwt() -> 'app_metadata' ->> 'gestione_utenti')::boolean, false)));
