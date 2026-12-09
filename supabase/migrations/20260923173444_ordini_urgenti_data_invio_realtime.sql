alter table public.ordini_urgenti add column if not exists data_invio date;
create index if not exists ordini_urgenti_data_invio_idx on public.ordini_urgenti (data_invio, turno, esportato);
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ordini_urgenti') then
    alter publication supabase_realtime add table public.ordini_urgenti;
  end if;
end $$;
