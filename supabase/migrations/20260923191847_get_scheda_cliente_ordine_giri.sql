create or replace function public.get_scheda_cliente(p_codice_cliente text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_admin boolean := public.is_bookup_admin();
  v_agente text := public.bookup_codice_agente();
  v_cli anagrafiche_clienti%rowtype;
  v_canale jsonb; v_giri jsonb; v_editori jsonb; v_tot jsonb;
begin
  select * into v_cli from anagrafiche_clienti where codice_cliente = p_codice_cliente;
  if not found then return null; end if;
  if not v_admin and not (v_agente = any(v_cli.agenti_codici) or exists (
      select 1 from agente_cliente_editore ace where ace.agente_codice = v_agente and ace.codice_cliente = p_codice_cliente)) then
    return null;
  end if;

  select to_jsonb(g) into v_canale from (
    select nome_raggruppamento, categoria, canale_codice from gruppi_clienti
    where v_cli.gruppo_codice ~ '^[0-9]+$' and codice_gruppo = v_cli.gruppo_codice::int limit 1) g;

  create temp table if not exists _sc_rows (giro_label text, editore_nome text, ean text, quantita int, importato_at timestamptz) on commit drop;
  truncate _sc_rows;
  insert into _sc_rows
  select t.giro_label, t.editore_nome, t.ean, pc.quantita, pc.importato_at
  from prenotato_clienti pc join titoli t on t.id = pc.titolo_id
  where pc.codice_cliente = p_codice_cliente
    and (v_admin or exists (select 1 from agente_cliente_editore ace
         where ace.agente_codice = v_agente and ace.codice_cliente = pc.codice_cliente
           and ace.codice_editore = (case when t.codice_editore ~ '^[0-9]+$' then lpad(t.codice_editore,3,'0') else t.codice_editore end)));

  select jsonb_build_object('copie', coalesce(sum(quantita),0), 'titoli', count(distinct ean), 'ultimo_import', max(importato_at))
    into v_tot from _sc_rows;

  -- giri ordinati dal piu recente: "N AAAA" -> anno desc, numero desc; EXTRA e altri in coda
  select coalesce(jsonb_agg(x order by ord_anno desc nulls last, ord_num desc nulls last), '[]') into v_giri from (
    select jsonb_build_object('giro_label', coalesce(giro_label,'—'), 'copie', sum(quantita), 'titoli', count(distinct ean)) x,
           (substring(giro_label from '(\d{4})\s*$'))::int ord_anno,
           (substring(giro_label from '^\s*(\d+)'))::int ord_num
    from _sc_rows group by giro_label
    order by 2 desc nulls last, 3 desc nulls last limit 12) s;

  select coalesce(jsonb_agg(x order by (x->>'copie')::int desc), '[]') into v_editori from (
    select jsonb_build_object('editore', coalesce(editore_nome,'—'), 'copie', sum(quantita), 'titoli', count(distinct ean)) x
    from _sc_rows group by editore_nome order by sum(quantita) desc limit 15) s;

  return jsonb_build_object('cliente', to_jsonb(v_cli), 'canale', v_canale, 'totali', v_tot, 'giri', v_giri, 'editori', v_editori, 'filtrato_per_agente', not v_admin);
end;
$$;
grant execute on function public.get_scheda_cliente(text) to authenticated;
