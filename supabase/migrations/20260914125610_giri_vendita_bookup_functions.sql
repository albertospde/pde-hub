-- Helper interno: il ruolo (agenti_pde.ruolo) dell'utente Supabase Auth loggato,
-- risolto via rpn_credentials -> agenti_pde.rpn_username. NULL se non risolvibile.
create or replace function public._me_ruolo_operativo()
returns table(codice_operativo text, ruolo text, nome_display text)
language sql
security definer
set search_path to 'public'
as $$
  select ap.codice_operativo, ap.ruolo,
         coalesce(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), ''), ap.codice_operativo)
  from public.rpn_credentials rc
  join public.agenti_pde ap on ap.rpn_username = rc.rpn_username
  where rc.user_id = auth.uid()
  limit 1;
$$;

-- 1) Obiettivi (nazionale + agente) per l'agente attualmente loggato.
create or replace function public.get_obiettivi_agente()
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text,
  obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric,
  agente_codice text, agente_nome text
)
language sql
security definer
set search_path to 'public'
as $$
  with me as (select * from public._me_ruolo_operativo()),
  norm as (
    select t.*,
      (case when t.codice_editore ~ '^[0-9]+$' then lpad(t.codice_editore,3,'0') else t.codice_editore end) as codice_editore_norm
    from public.titoli t
    where t.obiettivo_assegnato is not null
  )
  select
    n.id, n.ean, n.titolo, n.autore, n.editore_nome, n.codice_editore,
    n.n_cedola, n.giro_label, n.prezzo, n.uscita, n.formato,
    n.obiettivo_assegnato,
    round(n.obiettivo_assegnato * coalesce(pw.peso_sum,0) / 100.0, 1),
    coalesce(pw.peso_sum, 0),
    me.codice_operativo, me.nome_display
  from norm n
  cross join me
  left join lateral (
    select sum(pce.percentuale) as peso_sum
    from public.agente_cliente_editore ace
    join public.pesi_cliente_editore pce
      on pce.codice_cliente = ace.codice_cliente and pce.codice_editore = ace.codice_editore
    where ace.agente_codice = me.codice_operativo
      and ace.codice_editore = n.codice_editore_norm
  ) pw on true
  where me.codice_operativo is not null;
$$;

-- 2) Elenco agenti (per il selettore admin) — solo per chi ha ruolo Amministratore.
create or replace function public.get_agenti_lista_admin()
returns table(agente_codice text, agente_nome text, n_clienti bigint)
language sql
security definer
set search_path to 'public'
as $$
  select ace.agente_codice,
         coalesce(max(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), '')), ace.agente_codice) as agente_nome,
         count(distinct ace.codice_cliente) as n_clienti
  from public.agente_cliente_editore ace
  left join public.agenti_pde ap on ap.codice_operativo = ace.agente_codice
  where (select ruolo from public._me_ruolo_operativo()) = 'Amministratore'
  group by ace.agente_codice
  order by agente_nome;
$$;

-- 3) Obiettivi (nazionale + agente) per un agente scelto dall'admin.
create or replace function public.get_obiettivi_per_agente_admin(p_agente_codice text)
returns table(
  titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text,
  n_cedola text, giro_label text, prezzo numeric, uscita text, formato text,
  obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric
)
language sql
security definer
set search_path to 'public'
as $$
  with norm as (
    select t.*,
      (case when t.codice_editore ~ '^[0-9]+$' then lpad(t.codice_editore,3,'0') else t.codice_editore end) as codice_editore_norm
    from public.titoli t
    where t.obiettivo_assegnato is not null
  )
  select
    n.id, n.ean, n.titolo, n.autore, n.editore_nome, n.codice_editore,
    n.n_cedola, n.giro_label, n.prezzo, n.uscita, n.formato,
    n.obiettivo_assegnato,
    round(n.obiettivo_assegnato * coalesce(pw.peso_sum,0) / 100.0, 1),
    coalesce(pw.peso_sum, 0)
  from norm n
  left join lateral (
    select sum(pce.percentuale) as peso_sum
    from public.agente_cliente_editore ace
    join public.pesi_cliente_editore pce
      on pce.codice_cliente = ace.codice_cliente and pce.codice_editore = ace.codice_editore
    where ace.agente_codice = p_agente_codice
      and ace.codice_editore = n.codice_editore_norm
  ) pw on true
  where (select ruolo from public._me_ruolo_operativo()) = 'Amministratore';
$$;

-- 4) Clienti di un editore (con agente assegnato, nome se noto, peso attuale) — per il pannello admin di editing pesi.
create or replace function public.get_clienti_editore_admin(p_codice_editore text)
returns table(codice_cliente text, agente_codice text, agente_nome text, nome_cliente text, percentuale numeric)
language sql
security definer
set search_path to 'public'
as $$
  with nomi as (
    select distinct on (pc.codice_cliente) pc.codice_cliente, pc.nome_cliente
    from public.prenotato_clienti pc
    order by pc.codice_cliente, pc.importato_at desc nulls last
  )
  select ace.codice_cliente, ace.agente_codice,
         coalesce(max(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), '')), ace.agente_codice) as agente_nome,
         max(nomi.nome_cliente) as nome_cliente,
         max(pce.percentuale) as percentuale
  from public.agente_cliente_editore ace
  left join public.agenti_pde ap on ap.codice_operativo = ace.agente_codice
  left join nomi on nomi.codice_cliente = ace.codice_cliente
  left join public.pesi_cliente_editore pce on pce.codice_cliente = ace.codice_cliente and pce.codice_editore = ace.codice_editore
  where ace.codice_editore = p_codice_editore
    and (select ruolo from public._me_ruolo_operativo()) = 'Amministratore'
  group by ace.codice_cliente, ace.agente_codice
  order by agente_nome, ace.codice_cliente;
$$;

-- 5) Upsert massivo pesi (solo admin). p_rows: jsonb array di {codice_cliente, codice_editore, percentuale}
create or replace function public.admin_upsert_pesi_cliente_editore(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  n integer := 0;
begin
  if (select ruolo from public._me_ruolo_operativo()) <> 'Amministratore' then
    raise exception 'Non autorizzato';
  end if;

  insert into public.pesi_cliente_editore (codice_cliente, codice_editore, percentuale, updated_at)
  select r->>'codice_cliente', r->>'codice_editore', (r->>'percentuale')::numeric, now()
  from jsonb_array_elements(p_rows) r
  on conflict (codice_cliente, codice_editore)
  do update set percentuale = excluded.percentuale, updated_at = now();

  get diagnostics n = row_count;
  return n;
end;
$$;

-- 6) Elimina un peso (solo admin).
create or replace function public.admin_delete_peso_cliente_editore(p_codice_cliente text, p_codice_editore text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if (select ruolo from public._me_ruolo_operativo()) <> 'Amministratore' then
    raise exception 'Non autorizzato';
  end if;
  delete from public.pesi_cliente_editore
  where codice_cliente = p_codice_cliente and codice_editore = p_codice_editore;
end;
$$;
