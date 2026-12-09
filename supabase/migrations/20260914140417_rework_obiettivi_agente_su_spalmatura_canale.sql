-- Normalizzazione codice_editore condivisa (numerico -> 3 cifre)
create or replace function public._normalize_codice_editore(c text)
returns text language sql immutable as $$
  select case when c ~ '^[0-9]+$' then lpad(c,3,'0') else c end;
$$;

-- Rifacimento get_obiettivi_agente: split per canale (spalmatura_obiettivo)
-- pesato sullo storico venduto (prenotato_clienti) dei clienti dell'agente
-- dentro ciascun canale, rispetto al totale storico di quel canale per lo
-- stesso editore. Sostituisce l'approccio precedente basato su pesi_cliente_editore.
drop function if exists public.get_obiettivi_agente();
create function public.get_obiettivi_agente()
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text,
  obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric,
  agente_codice text, agente_nome text
)
language sql security definer set search_path to 'public' as $$
  with me as (select * from public._me_ruolo_operativo()),
  norm as (
    select t.*, public._normalize_codice_editore(t.codice_editore) as codice_editore_norm
    from public.titoli t where t.obiettivo_assegnato is not null
  ),
  vol_tot as (
    select t.editore_nome, pc.canale_id, sum(pc.quantita) as vol
    from public.prenotato_clienti pc join public.titoli t on t.id = pc.titolo_id
    where pc.canale_id is not null
    group by t.editore_nome, pc.canale_id
  ),
  vol_agente as (
    select t.editore_nome, pc.canale_id, sum(pc.quantita) as vol
    from public.prenotato_clienti pc
    join public.titoli t on t.id = pc.titolo_id
    cross join me
    join public.agente_cliente_editore ace
      on ace.agente_codice = me.codice_operativo
      and ace.codice_cliente = pc.codice_cliente
      and ace.codice_editore = public._normalize_codice_editore(t.codice_editore)
    where pc.canale_id is not null and me.codice_operativo is not null
    group by t.editore_nome, pc.canale_id
  )
  select
    n.id, n.ean, n.titolo, n.autore, n.editore_nome, n.codice_editore, n.n_cedola, n.giro_label,
    n.prezzo, n.uscita, n.formato, n.obiettivo_assegnato,
    round(n.obiettivo_assegnato * coalesce((
      select sum((so.percentuale/100.0) * (coalesce(va.vol,0)::numeric / nullif(vt.vol,0)))
      from public.spalmatura_obiettivo so
      join public.canali ca on ca.codice = so.canale_codice
      left join vol_tot vt on vt.editore_nome = n.editore_nome and vt.canale_id = ca.id
      left join vol_agente va on va.editore_nome = n.editore_nome and va.canale_id = ca.id
      where so.editore_nome = n.editore_nome and so.formato = coalesce(n.formato,'Cover')
    ), 0), 1) as obiettivo_agente,
    coalesce((
      select sum(so.percentuale)
      from public.spalmatura_obiettivo so
      join public.canali ca on ca.codice = so.canale_codice
      left join vol_tot vt on vt.editore_nome = n.editore_nome and vt.canale_id = ca.id
      where so.editore_nome = n.editore_nome and so.formato = coalesce(n.formato,'Cover')
        and coalesce(vt.vol,0) > 0
    ), 0) as peso_coperto,
    me.codice_operativo, me.nome_display
  from norm n cross join me
  where me.codice_operativo is not null;
$$;

-- Stessa logica, per un agente scelto dall'admin.
drop function if exists public.get_obiettivi_per_agente_admin(text);
create function public.get_obiettivi_per_agente_admin(p_agente_codice text)
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text,
  obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric
)
language sql security definer set search_path to 'public' as $$
  with norm as (
    select t.*, public._normalize_codice_editore(t.codice_editore) as codice_editore_norm
    from public.titoli t where t.obiettivo_assegnato is not null
  ),
  vol_tot as (
    select t.editore_nome, pc.canale_id, sum(pc.quantita) as vol
    from public.prenotato_clienti pc join public.titoli t on t.id = pc.titolo_id
    where pc.canale_id is not null
    group by t.editore_nome, pc.canale_id
  ),
  vol_agente as (
    select t.editore_nome, pc.canale_id, sum(pc.quantita) as vol
    from public.prenotato_clienti pc
    join public.titoli t on t.id = pc.titolo_id
    join public.agente_cliente_editore ace
      on ace.agente_codice = p_agente_codice
      and ace.codice_cliente = pc.codice_cliente
      and ace.codice_editore = public._normalize_codice_editore(t.codice_editore)
    where pc.canale_id is not null
    group by t.editore_nome, pc.canale_id
  )
  select
    n.id, n.ean, n.titolo, n.autore, n.editore_nome, n.codice_editore, n.n_cedola, n.giro_label,
    n.prezzo, n.uscita, n.formato, n.obiettivo_assegnato,
    round(n.obiettivo_assegnato * coalesce((
      select sum((so.percentuale/100.0) * (coalesce(va.vol,0)::numeric / nullif(vt.vol,0)))
      from public.spalmatura_obiettivo so
      join public.canali ca on ca.codice = so.canale_codice
      left join vol_tot vt on vt.editore_nome = n.editore_nome and vt.canale_id = ca.id
      left join vol_agente va on va.editore_nome = n.editore_nome and va.canale_id = ca.id
      where so.editore_nome = n.editore_nome and so.formato = coalesce(n.formato,'Cover')
    ), 0), 1) as obiettivo_agente,
    coalesce((
      select sum(so.percentuale)
      from public.spalmatura_obiettivo so
      join public.canali ca on ca.codice = so.canale_codice
      left join vol_tot vt on vt.editore_nome = n.editore_nome and vt.canale_id = ca.id
      where so.editore_nome = n.editore_nome and so.formato = coalesce(n.formato,'Cover')
        and coalesce(vt.vol,0) > 0
    ), 0) as peso_coperto
  from norm n
  where (select ruolo from public._me_ruolo_operativo()) = 'Amministratore';
$$;

-- Non più necessarie: l'approccio a pesi manuali per cliente è sostituito
-- dal calcolo automatico su spalmatura_obiettivo + storico prenotato_clienti.
drop function if exists public.get_clienti_editore_admin(text);
drop function if exists public.admin_upsert_pesi_cliente_editore(jsonb);
drop function if exists public.admin_delete_peso_cliente_editore(text, text);
drop table if exists public.pesi_cliente_editore;
