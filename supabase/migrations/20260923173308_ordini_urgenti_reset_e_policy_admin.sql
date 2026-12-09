-- Azzeramento dati operativi Ordini Urgenti (richiesta Alberto 2026-09-23)
truncate table public.ordini_urgenti;
truncate table public.ordini_sospesi;

-- Helper admin: vale sia il ruolo in user_metadata (usato da BookUp) sia user_profiles.ruolo
create or replace function public.ou_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false)
      or exists (select 1 from public.user_profiles up where up.id = auth.uid() and up.ruolo = 'admin');
$$;
grant execute on function public.ou_is_admin() to authenticated;

-- Colonne utili al nuovo layout (nome cliente risolto e note già dentro il JSON; qui solo metadati)
alter table public.ordini_urgenti add column if not exists aggiornato_il timestamptz;
alter table public.ordini_urgenti add column if not exists da_sospeso uuid;

-- ordini_urgenti: l'agente gestisce le proprie, l'admin tutte
drop policy if exists "admin gestisce tutti gli ordini urgenti" on public.ordini_urgenti;
create policy "admin gestisce tutti gli ordini urgenti" on public.ordini_urgenti
  for all to authenticated using (public.ou_is_admin()) with check (public.ou_is_admin());

-- ordini_sospesi: stessa regola admin (prima solo user_profiles)
drop policy if exists "solo admin" on public.ordini_sospesi;
create policy "solo admin" on public.ordini_sospesi
  for all to authenticated using (public.ou_is_admin()) with check (public.ou_is_admin());

create index if not exists ordini_urgenti_turno_data_idx on public.ordini_urgenti (data_richiesta desc, turno);
