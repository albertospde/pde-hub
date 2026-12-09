create or replace function public.get_prenotato_cliente(p_codice_cliente text, p_giro_label text default null)
returns table(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamptz)
language plpgsql stable security definer set search_path to 'public'
as $function$
declare
  v_cod text := coalesce(nullif(ltrim(p_codice_cliente, '0'), ''), p_codice_cliente);
begin
  if p_codice_cliente is null or p_codice_cliente = '' then
    return;
  end if;
  if exists (select 1 from rpn_credentials rc where rc.user_id = auth.uid() and rc.role = 'amministratore') then
    return query
      select pc.codice_cliente, pc.nome_cliente, t.ean, t.titolo, t.autore, t.editore_nome,
             t.n_cedola, t.giro_id, t.giro_label, pc.canale_id, pc.quantita,
             pc.sconto_occasionale, pc.pagamento_occasionale, pc.num_ordine_cliente, pc.importato_at
        from prenotato_clienti pc
        join titoli t on t.id = pc.titolo_id
       where pc.codice_cliente in (p_codice_cliente, v_cod)
         and (p_giro_label is null or t.giro_label = p_giro_label);
  else
    return query select * from get_prenotato_agente(v_cod, null, p_giro_label, null);
  end if;
end;
$function$;
grant execute on function public.get_prenotato_cliente(text, text) to authenticated;
