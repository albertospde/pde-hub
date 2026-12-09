create or replace function public.get_prenotato_recap(
  p_cedola_nomi text[],
  p_codice_cliente text default null,
  p_ean text default null
)
returns table(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text,
  n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer,
  sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamptz)
language plpgsql stable security definer set search_path to 'public'
as $function$
declare
  v_cod text := nullif(coalesce(nullif(ltrim(p_codice_cliente, '0'), ''), p_codice_cliente), '');
  v_ids bigint[];
begin
  -- Serve almeno una cedola o un EAN: senza filtri sarebbe l'intero prenotato.
  if coalesce(array_length(p_cedola_nomi, 1), 0) = 0 and nullif(p_ean, '') is null then
    return;
  end if;
  if exists (select 1 from rpn_credentials rc where rc.user_id = auth.uid() and rc.role = 'amministratore') then
    select array_agg(t.id) into v_ids from titoli t
     where (coalesce(array_length(p_cedola_nomi, 1), 0) = 0 or t.n_cedola = any(p_cedola_nomi))
       and (nullif(p_ean, '') is null or t.ean = p_ean);
    if v_ids is null then return; end if;
    return query
      select pc.codice_cliente, pc.nome_cliente, t.ean, t.titolo, t.autore, t.editore_nome,
             t.n_cedola, t.giro_id, t.giro_label, pc.canale_id, pc.quantita,
             pc.sconto_occasionale, pc.pagamento_occasionale, pc.num_ordine_cliente, pc.importato_at
        from prenotato_clienti pc
        join titoli t on t.id = pc.titolo_id
       where pc.titolo_id = any(v_ids)
         and (v_cod is null or pc.codice_cliente in (p_codice_cliente, v_cod));
  else
    return query select * from get_prenotato_agente(v_cod, nullif(p_ean, ''), null,
      case when coalesce(array_length(p_cedola_nomi, 1), 0) = 0 then null else p_cedola_nomi end);
  end if;
end;
$function$;
grant execute on function public.get_prenotato_recap(text[], text, text) to authenticated;
