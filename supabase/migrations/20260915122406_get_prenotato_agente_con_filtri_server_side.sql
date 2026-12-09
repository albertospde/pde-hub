
drop function if exists public.get_prenotato_agente();

create function public.get_prenotato_agente(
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
language sql
security definer
set search_path = public
as $$
  with me as (
    select ap.codice_operativo
    from public.rpn_credentials rc
    join public.agenti_pde ap on ap.rpn_username = rc.rpn_username
    where rc.user_id = auth.uid()
  )
  select
    pc.codice_cliente,
    pc.nome_cliente,
    t.ean,
    t.titolo,
    t.autore,
    t.editore_nome,
    t.n_cedola,
    t.giro_id,
    t.giro_label,
    pc.canale_id,
    pc.quantita,
    pc.sconto_occasionale,
    pc.pagamento_occasionale,
    pc.num_ordine_cliente,
    pc.importato_at
  from public.prenotato_clienti pc
  join public.titoli t on t.id = pc.titolo_id
  cross join me
  where me.codice_operativo is not null
    and (p_codice_cliente is null or pc.codice_cliente = p_codice_cliente)
    and (p_ean is null or t.ean = p_ean)
    and (p_giro_label is null or t.giro_label = p_giro_label)
    and (p_cedola_nomi is null or t.n_cedola = any(p_cedola_nomi))
    and exists (
      select 1 from public.agente_cliente_editore ace
      where ace.agente_codice = me.codice_operativo
        and ace.codice_cliente = pc.codice_cliente
        and ace.codice_editore = (
          case when t.codice_editore ~ '^[0-9]+$'
            then lpad(t.codice_editore, 3, '0')
            else t.codice_editore
          end
        )
    );
$$;
grant execute on function public.get_prenotato_agente(text, text, text, text[]) to authenticated;
comment on function public.get_prenotato_agente(text, text, text, text[]) is 'Prenotato visibile all''utente autenticato (filtro terne agente_cliente_editore). Accetta filtri opzionali (cliente, ean, giro_label, cedole) applicati lato SQL per evitare di scaricare l''intero prenotato di un agente con molte terne (es. admin PP00199).';
