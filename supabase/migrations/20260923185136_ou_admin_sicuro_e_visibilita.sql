-- 1) Ruolo admin in app_metadata (modificabile solo lato server, non dall'utente)
--    allineato agli admin attuali di BookUp (user_metadata.role = 'admin').
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
 where raw_user_meta_data->>'role' = 'admin';

-- 2) ou_is_admin(): legge SOLO app_metadata direttamente da auth.users (vale subito, senza rilogin)
create or replace function public.ou_is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((select u.raw_app_meta_data->>'role' = 'admin' from auth.users u where u.id = auth.uid()), false);
$$;
grant execute on function public.ou_is_admin() to authenticated;

-- 3) Gestione admin: solo un admin può nominare/revocare un altro admin
create or replace function public.ou_set_admin(p_email text, p_admin boolean) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.ou_is_admin() then raise exception 'Solo un amministratore può cambiare i ruoli'; end if;
  update auth.users
     set raw_app_meta_data = case when p_admin
           then coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
           else coalesce(raw_app_meta_data,'{}'::jsonb) - 'role' end,
         raw_user_meta_data = case when p_admin
           then coalesce(raw_user_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
           else coalesce(raw_user_meta_data,'{}'::jsonb) - 'role' end
   where lower(email) = lower(p_email);
  if not found then raise exception 'Utente % non trovato', p_email; end if;
end $$;
revoke all on function public.ou_set_admin(text, boolean) from public, anon;
grant execute on function public.ou_set_admin(text, boolean) to authenticated;

-- 4) ordini_urgenti: agente = solo le proprie (e modifica/cancella solo se non ancora esportate); admin = tutto
drop policy if exists "legge i propri ordini" on public.ordini_urgenti;
drop policy if exists "inserisce i propri ordini" on public.ordini_urgenti;
drop policy if exists "modifica i propri ordini" on public.ordini_urgenti;
drop policy if exists "elimina i propri ordini" on public.ordini_urgenti;
drop policy if exists "admin gestisce tutti gli ordini urgenti" on public.ordini_urgenti;
create policy "ou agente legge le proprie" on public.ordini_urgenti for select to authenticated
  using (agente = (auth.jwt() ->> 'email'));
create policy "ou agente inserisce le proprie" on public.ordini_urgenti for insert to authenticated
  with check (agente = (auth.jwt() ->> 'email') and coalesce(esportato, false) = false);
create policy "ou agente modifica le proprie non esportate" on public.ordini_urgenti for update to authenticated
  using (agente = (auth.jwt() ->> 'email') and coalesce(esportato, false) = false)
  with check (agente = (auth.jwt() ->> 'email') and coalesce(esportato, false) = false);
create policy "ou agente cancella le proprie non esportate" on public.ordini_urgenti for delete to authenticated
  using (agente = (auth.jwt() ->> 'email') and coalesce(esportato, false) = false);
create policy "ou admin vede e gestisce tutto" on public.ordini_urgenti for all to authenticated
  using (public.ou_is_admin()) with check (public.ou_is_admin());

-- 5) ordini_sospesi: solo admin (policy già presente, ora con ou_is_admin sicuro)

-- 6) diretti_editore: agente = solo le proprie, admin = tutte
drop policy if exists "auth" on public.diretti_editore;
create policy "de agente legge e inserisce le proprie" on public.diretti_editore for select to authenticated
  using (agente = (auth.jwt() ->> 'email'));
create policy "de agente inserisce" on public.diretti_editore for insert to authenticated
  with check (agente = (auth.jwt() ->> 'email'));
create policy "de admin tutto" on public.diretti_editore for all to authenticated
  using (public.ou_is_admin()) with check (public.ou_is_admin());

-- 7) livelli_servizio: lettura a tutti, modifica solo admin (prima chiunque poteva modificarli)
drop policy if exists "solo autenticati" on public.livelli_servizio;
create policy "livelli modifica solo admin" on public.livelli_servizio for all to authenticated
  using (public.ou_is_admin()) with check (public.ou_is_admin());
