-- Prenotato di un titolo (Verifica prenotazioni BookUp): amministratori vedono il
-- totale nazionale, gli agenti solo le proprie terne (delega a get_prenotato_agente).
create or replace function public.get_prenotato_titolo(p_ean text, p_cedola_nomi text[] default null, p_codice_cliente text default null)
returns table(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from rpn_credentials rc where rc.user_id = auth.uid() and rc.role = 'amministratore') then
    return query
      select pc.codice_cliente, pc.nome_cliente, t.ean, t.titolo, t.autore, t.editore_nome,
             t.n_cedola, t.giro_id, t.giro_label, pc.canale_id, pc.quantita,
             pc.sconto_occasionale, pc.pagamento_occasionale, pc.num_ordine_cliente, pc.importato_at
        from prenotato_clienti pc
        join titoli t on t.id = pc.titolo_id
       where t.ean = p_ean
         and (p_cedola_nomi is null or t.n_cedola = any(p_cedola_nomi))
         and (p_codice_cliente is null or pc.codice_cliente = p_codice_cliente);
  else
    return query select * from get_prenotato_agente(p_codice_cliente, p_ean, null, p_cedola_nomi);
  end if;
end;
$$;
grant execute on function public.get_prenotato_titolo(text, text[], text) to authenticated;
