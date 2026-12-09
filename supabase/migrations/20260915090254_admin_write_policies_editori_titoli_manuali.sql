
create or replace function public._is_admin_pde()
returns boolean
language sql security definer set search_path to 'public'
as $$
  select coalesce((select ruolo from public._me_ruolo_operativo()) in ('Amministratore','Responsabile'), false);
$$;

create policy "admin_write_editori_new_entry" on editori_new_entry
  for all to authenticated using (public._is_admin_pde()) with check (public._is_admin_pde());
create policy "admin_write_titoli_manuali" on titoli_manuali
  for all to authenticated using (public._is_admin_pde()) with check (public._is_admin_pde());
