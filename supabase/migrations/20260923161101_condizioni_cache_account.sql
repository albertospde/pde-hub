alter table public.condizioni_librai_campioni_cache add column if not exists account text;
delete from public.condizioni_librai_campioni_cache;
