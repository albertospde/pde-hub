
create or replace function public.get_prenotato_agente(
  p_codice_cliente text default null,
  p_ean text default null,
  p_giro_label text default null,
  p_cedola_nomi text[] default null
)
returns table (
  codice_cliente text,
  nome_cliente text,
  ean text,
  titolo text,
  autore text,
  editore_nome text,
  n_cedola text,
  giro_id integer,
  giro_label text,
  canale_id integer,
  quantita integer,
  sconto_occasionale numeric,
  pagamento_occasionale text,
  num_ordine_cliente text,
  importato_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $func$
declare
  v_codice_operativo text;
  v_sql text;
  v_filtri text;
begin
  select ap.codice_operativo into v_codice_operativo
  from public.rpn_credentials rc
  join public.agenti_pde ap on ap.rpn_username = rc.rpn_username
  where rc.user_id = auth.uid();

  if v_codice_operativo is null then
    return;
  end if;

  v_filtri := concat_ws(' ',
    case when p_codice_cliente is not null then format('and pc.codice_cliente = %L', p_codice_cliente) end,
    case when p_ean is not null then format('and t.ean = %L', p_ean) end,
    case when p_giro_label is not null then format('and t.giro_label = %L', p_giro_label) end,
    case when p_cedola_nomi is not null then format('and t.n_cedola = any(%L)', p_cedola_nomi) end
  );

  v_sql := format($f$
    select
      pc.codice_cliente, pc.nome_cliente, t.ean, t.titolo, t.autore, t.editore_nome,
      t.n_cedola, t.giro_id, t.giro_label, pc.canale_id, pc.quantita,
      pc.sconto_occasionale, pc.pagamento_occasionale, pc.num_ordine_cliente, pc.importato_at
    from public.prenotato_clienti pc
    join public.titoli t on t.id = pc.titolo_id
    where exists (
      select 1 from public.agente_cliente_editore ace
      where ace.agente_codice = %L
        and ace.codice_cliente = pc.codice_cliente
        and ace.codice_editore = (case when t.codice_editore ~ '^[0-9]+$' then lpad(t.codice_editore, 3, '0') else t.codice_editore end)
    )
    %s
  $f$, v_codice_operativo, v_filtri);

  return query execute v_sql;
end;
$func$;

grant execute on function public.get_prenotato_agente(text, text, text, text[]) to authenticated;
comment on function public.get_prenotato_agente(text, text, text, text[]) is 'Prenotato visibile all''utente autenticato (filtro terne agente_cliente_editore). Usa SQL dinamico (plpgsql) invece di predicati "is null or ..." cosi il planner usa sempre gli indici sui filtri opzionali passati (cliente, ean, giro_label, cedole).';
