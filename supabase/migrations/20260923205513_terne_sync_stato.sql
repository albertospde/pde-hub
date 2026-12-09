create or replace function public.terne_stato()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'terne', (select count(*) from public.agente_cliente_editore),
    'agenti', (select count(distinct agente_codice) from public.agente_cliente_editore),
    'storico', coalesce((select jsonb_agg(to_jsonb(l) order by l.started_at desc)
       from (select id, origine, file_nome, esito, righe_rpn, righe_prima, aggiunte, rimosse, righe_dopo, errore, started_at, finished_at
             from public.terne_sync_log order by started_at desc limit 8) l), '[]'::jsonb));
end $$;
revoke all on function public.terne_stato() from public, anon;
grant execute on function public.terne_stato() to authenticated;
