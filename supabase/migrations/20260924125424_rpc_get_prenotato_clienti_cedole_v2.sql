-- v2: prima gli id dei titoli della cedola, poi prenotato_clienti per titolo_id = any(ids)
-- (usa idx_pren_cli_titolo_id). La v1 in SQL puro veniva pianificata con scansione completa (~10s).
create or replace function public.get_prenotato_clienti_cedole(p_cedole text[])
returns table (
  codice_cliente text, nome_cliente text, quantita integer, importato_at timestamptz,
  sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, titoli jsonb
)
language plpgsql stable security invoker set search_path = public as $$
declare
  v_ids bigint[];
begin
  select array_agg(t.id) into v_ids from titoli t where t.n_cedola = any(p_cedole);
  if v_ids is null then return; end if;
  return query
  select pc.codice_cliente::text, pc.nome_cliente::text, pc.quantita::integer, pc.importato_at::timestamptz,
         pc.sconto_occasionale::numeric, pc.pagamento_occasionale::text, pc.num_ordine_cliente::text,
         jsonb_build_object('ean', t.ean, 'titolo', t.titolo, 'autore', t.autore, 'editore_nome', t.editore_nome, 'n_cedola', t.n_cedola)
  from prenotato_clienti pc
  join titoli t on t.id = pc.titolo_id
  where pc.titolo_id = any(v_ids)
  order by pc.importato_at desc;
end;
$$;
grant execute on function public.get_prenotato_clienti_cedole(text[]) to authenticated;
