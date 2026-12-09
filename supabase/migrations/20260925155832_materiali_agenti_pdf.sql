-- Bucket privato per i PDF scaricabili dagli agenti (download via signed URL)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materiali-agenti', 'materiali-agenti', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

create policy "materiali-agenti read" on storage.objects for select to authenticated
  using (bucket_id = 'materiali-agenti');
create policy "materiali-agenti insert admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'materiali-agenti' and public.is_bookup_admin());
create policy "materiali-agenti update admin" on storage.objects for update to authenticated
  using (bucket_id = 'materiali-agenti' and public.is_bookup_admin());
create policy "materiali-agenti delete admin" on storage.objects for delete to authenticated
  using (bucket_id = 'materiali-agenti' and public.is_bookup_admin());

create table public.materiali_pdf (
  id uuid primary key default gen_random_uuid(),
  cartella text not null default 'Generale',
  ranking numeric not null,
  editore text not null,
  codice_editore text,
  nome_file text not null,          -- nome mostrato/scaricato: "<ranking>-<EDITORE>.pdf"
  storage_path text not null unique,
  dimensione bigint,
  caricato_da uuid default auth.uid(),
  caricato_il timestamptz not null default now(),
  unique (cartella, ranking, editore)
);
create index materiali_pdf_cartella_idx on public.materiali_pdf (cartella, ranking);
alter table public.materiali_pdf enable row level security;
create policy materiali_pdf_select on public.materiali_pdf for select to authenticated using (true);
create policy materiali_pdf_write on public.materiali_pdf for all to authenticated
  using (public.is_bookup_admin()) with check (public.is_bookup_admin());

create table public.materiali_download_log (
  id bigint generated always as identity primary key,
  materiale_id uuid references public.materiali_pdf(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  user_email text default (auth.jwt() ->> 'email'),
  scaricato_il timestamptz not null default now()
);
create index materiali_download_log_mat_idx on public.materiali_download_log (materiale_id);
alter table public.materiali_download_log enable row level security;
create policy mdl_insert on public.materiali_download_log for insert to authenticated
  with check (user_id = auth.uid());
create policy mdl_select on public.materiali_download_log for select to authenticated
  using (public.is_bookup_admin() or user_id = auth.uid());
