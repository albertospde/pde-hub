create or replace function public.materiali_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_bookup_admin()
      or coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false);
$$;

drop policy if exists "materiali-agenti insert admin" on storage.objects;
drop policy if exists "materiali-agenti update admin" on storage.objects;
drop policy if exists "materiali-agenti delete admin" on storage.objects;
create policy "materiali-agenti insert admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'materiali-agenti' and public.materiali_is_admin());
create policy "materiali-agenti update admin" on storage.objects for update to authenticated
  using (bucket_id = 'materiali-agenti' and public.materiali_is_admin());
create policy "materiali-agenti delete admin" on storage.objects for delete to authenticated
  using (bucket_id = 'materiali-agenti' and public.materiali_is_admin());

drop policy if exists materiali_pdf_write on public.materiali_pdf;
create policy materiali_pdf_write on public.materiali_pdf for all to authenticated
  using (public.materiali_is_admin()) with check (public.materiali_is_admin());

drop policy if exists mdl_select on public.materiali_download_log;
create policy mdl_select on public.materiali_download_log for select to authenticated
  using (public.materiali_is_admin() or user_id = auth.uid());
