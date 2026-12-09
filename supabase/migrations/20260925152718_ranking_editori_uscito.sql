
alter table public.ranking_editori
  add column if not exists attivo boolean not null default true,
  add column if not exists data_uscita date;

create or replace function public.ranking_editori_salva(p_righe jsonb, p_elimina int[] default '{}', p_aggiorna_titoli boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; n_ins int := 0; n_upd int := 0; n_del int := 0; n_tit int := 0;
begin
  if not public._is_admin_pde() then raise exception 'Operazione riservata agli amministratori PDE'; end if;

  if coalesce(array_length(p_elimina,1),0) > 0 then
    if exists (select 1 from ranking_editori re join titoli t on upper(trim(t.editore_nome)) = upper(trim(re.editore_nome)) where re.id = any(p_elimina)) then
      raise exception 'Non posso eliminare editori che hanno già titoli in GiroManager: segnali come usciti';
    end if;
    delete from ranking_editori where id = any(p_elimina);
    get diagnostics n_del = row_count;
  end if;

  for r in select * from jsonb_array_elements(coalesce(p_righe,'[]'::jsonb)) loop
    if nullif(r->>'id','') is null then
      insert into ranking_editori (editore_nome, codice_editore, ranking, cedola, account_editore, promozione, stato_rpn, data_ingresso_rpn, note, attivo, data_uscita)
      values (upper(trim(r->>'editore_nome')), nullif(trim(r->>'codice_editore'),''), (r->>'ranking')::numeric, nullif(upper(trim(r->>'cedola')),''),
              nullif(trim(r->>'account_editore'),''), nullif(trim(r->>'promozione'),''), coalesce(nullif(r->>'stato_rpn',''),'attivo'),
              nullif(r->>'data_ingresso_rpn','')::date, nullif(trim(r->>'note'),''),
              coalesce(nullif(r->>'attivo','')::boolean, true), nullif(r->>'data_uscita','')::date);
      n_ins := n_ins + 1;
    else
      update ranking_editori set
        ranking = coalesce((r->>'ranking')::numeric, ranking),
        codice_editore = case when r ? 'codice_editore' then nullif(trim(r->>'codice_editore'),'') else codice_editore end,
        cedola = case when r ? 'cedola' then nullif(upper(trim(r->>'cedola')),'') else cedola end,
        account_editore = case when r ? 'account_editore' then nullif(trim(r->>'account_editore'),'') else account_editore end,
        promozione = case when r ? 'promozione' then nullif(trim(r->>'promozione'),'') else promozione end,
        stato_rpn = case when r ? 'stato_rpn' then coalesce(nullif(r->>'stato_rpn',''),'attivo') else stato_rpn end,
        data_ingresso_rpn = case when r ? 'data_ingresso_rpn' then nullif(r->>'data_ingresso_rpn','')::date else data_ingresso_rpn end,
        note = case when r ? 'note' then nullif(trim(r->>'note'),'') else note end,
        attivo = case when r ? 'attivo' then coalesce(nullif(r->>'attivo','')::boolean, true) else attivo end,
        data_uscita = case when r ? 'data_uscita' then nullif(r->>'data_uscita','')::date else data_uscita end,
        updated_at = now()
      where id = (r->>'id')::int;
      n_upd := n_upd + 1;
    end if;
  end loop;

  -- il ranking sui titoli si riallinea solo per gli editori attivi: lo storico degli usciti resta com'era
  if p_aggiorna_titoli then
    update titoli t set ranking_editore = x.rk, updated_at = now()
    from (select upper(trim(editore_nome)) nome, min(ranking) rk from ranking_editori where attivo group by 1) x
    where upper(trim(t.editore_nome)) = x.nome and t.ranking_editore is distinct from x.rk;
    get diagnostics n_tit = row_count;
  end if;

  return jsonb_build_object('inseriti', n_ins, 'aggiornati', n_upd, 'eliminati', n_del, 'titoli_aggiornati', n_tit);
end $$;
