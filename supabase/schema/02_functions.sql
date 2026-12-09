CREATE OR REPLACE FUNCTION public._agente_me()
 RETURNS SETOF agenti_pde
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with me as (select lower(email) em from auth.users where id = auth.uid())
  (select ap.* from public.agenti_pde ap, me
    where lower(ap.email) = me.em and ap.attivo is not false
    order by ap.id limit 1)
  union all
  (select ap.* from public.rpn_credentials rc
     join public.agenti_pde ap on upper(ap.rpn_username) = upper(rc.rpn_username)
    where rc.user_id = auth.uid() and ap.attivo is not false
      and not exists (select 1 from public.agenti_pde x, me where lower(x.email) = me.em)
    order by ap.id limit 1)
  limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public._bookup_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.is_bookup_admin()
      or coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false)
      or coalesce((select ruolo from public._agente_me() limit 1) in ('Amministratore','Responsabile'), false);
$function$
;

CREATE OR REPLACE FUNCTION public._can_prenotare_manuale(p_codice_cliente text, p_ean text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when (select ruolo from public._me_ruolo_operativo()) in ('Amministratore','Responsabile') then true
    else exists (
      select 1
      from public.agente_cliente_editore ace
      join public.titoli_manuali tm on tm.editore_codice = ace.codice_editore
      cross join public._me_ruolo_operativo() me
      where ace.agente_codice = me.codice_operativo
        and ace.codice_cliente = p_codice_cliente
        and tm.ean = p_ean
    )
  end;
$function$
;

CREATE OR REPLACE FUNCTION public._is_admin_pde()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select ruolo from public._me_ruolo_operativo()) in ('Amministratore','Responsabile'), false);
$function$
;

CREATE OR REPLACE FUNCTION public._is_meli_utenza_condivisa(p_username text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select lower(coalesce(p_username,'')) = 'rppsv01'
      or exists (select 1 from public.meli_shared_credentials s where lower(s.username) = lower(p_username))
      or exists (select 1 from public.rifornimento_accounts r where lower(r.username) = lower(p_username));
$function$
;

CREATE OR REPLACE FUNCTION public._is_terne_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.user_profiles up where up.id = auth.uid() and lower(up.ruolo) = 'admin')
      or public.is_bookup_admin();
$function$
;

CREATE OR REPLACE FUNCTION public._me_ruolo_operativo()
 RETURNS TABLE(codice_operativo text, ruolo text, nome_display text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select ap.codice_operativo, ap.ruolo,
         coalesce(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), ''), ap.codice_operativo)
  from public._agente_me() ap limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public._meli_condivisa_consentita(p_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.agenti_pde ap
    left join public.rpn_credentials rc on rc.rpn_username = ap.rpn_username and rc.user_id = p_user_id
    left join auth.users u on u.id = p_user_id and lower(u.email) = lower(ap.email)
    where ap.puo_usare_meli_condivisa and ap.attivo is not false
      and (rc.user_id is not null or u.id is not null));
$function$
;

CREATE OR REPLACE FUNCTION public._normalize_codice_editore(c text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case when c ~ '^[0-9]+$' then lpad(c,3,'0') else c end;
$function$
;

CREATE OR REPLACE FUNCTION public._rpn_credentials_check_utenza()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_atteso text; v_email text;
begin
  select u.email into v_email from auth.users u where u.id = new.user_id;
  select ap.rpn_username into v_atteso from public.agenti_pde ap
   where lower(ap.email) = lower(v_email) and ap.rpn_username is not null order by ap.id limit 1;
  if v_atteso is not null and new.rpn_username is not null
     and upper(trim(new.rpn_username)) <> upper(trim(v_atteso)) then
    raise exception 'UTENZA_RPN_NON_ASSEGNATA: all''utente % è assegnata l''utenza RPN %', v_email, v_atteso
      using errcode = 'P0001';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public._sync_prenotazione_manuale_to_prenotato()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_titolo_id integer;
  v_canale_id integer;
  v_row_id integer;
begin
  select id into v_titolo_id from titoli where ean = NEW.ean and n_cedola = NEW.n_cedola limit 1;
  if v_titolo_id is null then
    return NEW; -- il titolo manuale non è (ancora) specchiato in titoli: niente da fare
  end if;

  select canale_id into v_canale_id from prenotato_clienti
    where codice_cliente = NEW.codice_cliente and canale_id is not null limit 1;
  if v_canale_id is null then
    select id into v_canale_id from canali where codice = 'DA_CLASSIFICARE' limit 1;
  end if;

  select id into v_row_id from prenotato_clienti
    where codice_cliente = NEW.codice_cliente and titolo_id = v_titolo_id and canale_id = v_canale_id limit 1;

  if v_row_id is null then
    insert into prenotato_clienti (codice_cliente, nome_cliente, canale_id, quantita, titolo_id, sconto_occasionale, pagamento_occasionale, num_ordine_cliente, importato_at)
    values (NEW.codice_cliente, NEW.codice_cliente, v_canale_id, NEW.quantita, v_titolo_id, NEW.sconto_occasionale, NEW.pagamento_occasionale, NEW.numero_ordine_cliente, now());
  else
    update prenotato_clienti set quantita = NEW.quantita, sconto_occasionale = NEW.sconto_occasionale,
      pagamento_occasionale = NEW.pagamento_occasionale, num_ordine_cliente = NEW.numero_ordine_cliente, importato_at = now()
    where id = v_row_id;
  end if;
  return NEW;
end;
$function$
;

CREATE OR REPLACE FUNCTION public._sync_titolo_manuale_to_titoli()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id integer;
begin
  select id into v_id from titoli where ean = NEW.ean and n_cedola = NEW.n_cedola limit 1;
  if v_id is null then
    insert into titoli (ean, titolo, autore, codice_editore, editore_nome, prezzo, n_cedola, giro_label, note)
    values (NEW.ean, NEW.titolo, NEW.autore, NEW.editore_codice, NEW.editore_nome, NEW.prezzo, NEW.n_cedola, NEW.giro_label, 'Editore new entry (inserito da BookUp)');
  else
    update titoli set titolo = NEW.titolo, autore = NEW.autore, editore_nome = NEW.editore_nome,
      prezzo = NEW.prezzo, updated_at = now()
    where id = v_id;
  end if;
  return NEW;
end;
$function$
;

CREATE OR REPLACE FUNCTION public._trg_meli_credentials_check()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- refresh token di una riga già esistente con lo stesso username: consentito
  if tg_op = 'UPDATE' and lower(coalesce(old.meli_username,'')) = lower(coalesce(new.meli_username,'')) then
    return new;
  end if;
  if public._is_meli_utenza_condivisa(new.meli_username)
     and not public._meli_condivisa_consentita(new.user_id) then
    raise exception 'MELI_UTENZA_CONDIVISA_NON_CONSENTITA: gli agenti devono collegare la propria utenza Messaggerie personale'
      using errcode = 'P0001';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_utenze_agenti()
 RETURNS TABLE(agente_id integer, nome text, email text, rpn_username text, codice_agente text, codice_operativo text, ruolo text, attivo boolean, user_id uuid, ruolo_app text, ultimo_accesso timestamp with time zone, rpn_collegata text, rpn_password_salvata boolean, rpn_ruolo text, rpn_aggiornata timestamp with time zone, rpn_token_scade timestamp with time zone, rpn_errore boolean, meli_collegata text, n_clienti integer, n_editori integer, anomalia text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._bookup_is_admin() then raise exception 'FORBIDDEN'; end if;
  return query
  with t as (select agente_codice, count(distinct codice_cliente)::int nc, count(distinct codice_editore)::int ne
               from agente_cliente_editore group by agente_codice),
  righe as (
    select ap.id, coalesce(nullif(trim(coalesce(ap.nome,'')||' '||coalesce(ap.cognome,'')),''), ap.codice_operativo) nome,
           ap.email, ap.rpn_username, ap.codice_agente, ap.codice_operativo, ap.ruolo, ap.attivo,
           u.id uid, u.raw_user_meta_data->>'role' ruolo_app, u.last_sign_in_at
    from agenti_pde ap left join auth.users u on lower(u.email) = lower(ap.email)
    where ap.email is not null and ap.email not ilike '%@test.com'
    union all
    select null, u.email, u.email, null, null, null, null, null, u.id, u.raw_user_meta_data->>'role', u.last_sign_in_at
    from auth.users u
    where u.raw_user_meta_data->>'role' = 'agente'
      and not exists (select 1 from agenti_pde ap where lower(ap.email) = lower(u.email))
  )
  select r.id, r.nome, r.email, r.rpn_username, r.codice_agente, r.codice_operativo, r.ruolo, r.attivo,
         r.uid, r.ruolo_app, r.last_sign_in_at,
         rc.rpn_username, rc.rpn_password is not null, rc.role, rc.updated_at, rc.expires_at,
         coalesce(rc.login_backoff_until > now(), false),
         mc.meli_username, coalesce(t.nc,0), coalesce(t.ne,0),
         case
           when r.id is null then 'Utente agente senza anagrafica in agenti_pde: non vede nessun dato'
           when r.uid is null then 'Nessun account BookUp/Hub con questa email'
           when rc.rpn_username is not null and upper(rc.rpn_username) <> upper(coalesce(r.rpn_username,'')) then 'Utenza RPN collegata diversa da quella assegnata'
           when coalesce(t.nc,0) = 0 and r.ruolo = 'Agente' then 'Nessuna terna caricata'
           else null end
  from righe r
  left join rpn_credentials rc on rc.user_id = r.uid
  left join meli_credentials mc on mc.user_id = r.uid
  left join t on t.agente_codice = r.codice_operativo
  order by (r.ruolo = 'Agente') desc nulls first, r.nome;
end $function$
;

CREATE OR REPLACE FUNCTION public.bookup_codice_agente()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select codice_operativo from public._agente_me() limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.bookup_miei_editori()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when public._bookup_is_admin() then null
    else coalesce((select array_agg(distinct ace.codice_editore)
                     from public.agente_cliente_editore ace
                    where ace.agente_codice = (select codice_operativo from public._agente_me() limit 1)), '{}'::text[])
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.bookup_mio_codice_agente()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select codice_agente from public._agente_me() limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.cleanup_lancio_orphans(p_anno integer, p_num integer, p_eans text[])
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Non cancella righe con dati inseriti a mano (cedole_manual, pren_fine_giro_manual,
  -- pren_amazon_manual, giorno_uscita_override) o già confermate come trasmesse
  -- (trasmesso_confermato), anche se l'EAN non è più tra quelli restituiti da Messaggerie.
  DELETE FROM lanci_settimanali
  WHERE anno_lancio = p_anno
    AND num_lancio = p_num
    AND NOT (ean = ANY(p_eans))
    AND cedole_manual IS NULL
    AND pren_fine_giro_manual IS NULL
    AND pren_amazon_manual IS NULL
    AND giorno_uscita_override IS NULL
    AND trasmesso_confermato IS NOT TRUE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.fn_notifica_novita_fuori_lancio()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  update novita_fuori_lancio
  set stato = 'notificato',
      lancio_id = new.id
  where ean = new.ean
    and stato = 'da_gestire';
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_agenti_lista_admin()
 RETURNS TABLE(agente_codice text, agente_nome text, n_clienti bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select ace.agente_codice,
         coalesce(max(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), '')), ace.agente_codice) as agente_nome,
         count(distinct ace.codice_cliente) as n_clienti
  from public.agente_cliente_editore ace
  left join public.agenti_pde ap on ap.codice_operativo = ace.agente_codice
  where (select ruolo from public._me_ruolo_operativo()) = 'Amministratore'
  group by ace.agente_codice
  order by agente_nome;
$function$
;

CREATE OR REPLACE FUNCTION public.get_condizioni_librai_campioni()
 RETURNS TABLE(editore_nome text, codice_editore text, eans text[], titoli text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with ed as (
    select distinct on (upper(trim(r.editore_nome))) trim(r.editore_nome) as editore_nome, r.codice_editore
    from ranking_editori r
    where r.editore_nome is not null and r.editore_nome !~ '_R$'
    order by upper(trim(r.editore_nome)), r.id
  ),
  cand as (
    select e.editore_nome, n.ean, n.titolo, 1 as prio, n.data_messa_in_vendita::text as ord
      from ed e join titoli_novita n on upper(trim(n.editore)) = upper(e.editore_nome)
     where n.ean ~ '^\d{13}$' and n.data_messa_in_vendita is not null
    union all
    select e.editore_nome, t.ean, t.titolo, 2, lpad(t.id::text, 12, '0')
      from ed e join titoli t on upper(trim(t.editore_nome)) = upper(e.editore_nome)
     where t.ean ~ '^\d{13}$'
    union all
    select e.editore_nome, t.ean, t.titolo, 3, lpad(t.id::text, 12, '0')
      from ed e join titoli t on t.codice_editore = e.codice_editore
     where t.ean ~ '^\d{13}$' and e.codice_editore is not null
  ),
  ranked as (
    select c.editore_nome, c.ean, c.titolo,
           row_number() over (partition by c.editore_nome order by c.prio, c.ord desc) rn
      from (select distinct on (editore_nome, ean) * from cand order by editore_nome, ean, prio) c
  )
  select e.editore_nome, e.codice_editore,
         coalesce(array_agg(r.ean order by r.rn) filter (where r.ean is not null), '{}'),
         coalesce(array_agg(coalesce(r.titolo,'') order by r.rn) filter (where r.ean is not null), '{}')
    from ed e left join ranked r on r.editore_nome = e.editore_nome and r.rn <= 4
   group by e.editore_nome, e.codice_editore
   order by e.editore_nome;
$function$
;

CREATE OR REPLACE FUNCTION public.get_mia_utenza_bookup()
 RETURNS TABLE(nome text, codice_agente text, codice_operativo text, ruolo text, rpn_username text, is_admin boolean, n_editori integer, n_clienti integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), ''), ap.codice_operativo),
         ap.codice_agente, ap.codice_operativo, ap.ruolo, ap.rpn_username, public._bookup_is_admin(),
         (select count(distinct codice_editore)::int from agente_cliente_editore where agente_codice = ap.codice_operativo),
         (select count(distinct codice_cliente)::int from agente_cliente_editore where agente_codice = ap.codice_operativo)
  from public._agente_me() ap limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.get_my_codice_operativo()
 RETURNS TABLE(codice_operativo text, ruolo text, nome_display text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select * from public._me_ruolo_operativo();
$function$
;

CREATE OR REPLACE FUNCTION public.get_obiettivi_agente()
 RETURNS TABLE(titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text, n_cedola text, giro_label text, prezzo numeric, uscita text, formato text, obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric, agente_codice text, agente_nome text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_obiettivi_per_agente_admin(p_agente_codice text)
 RETURNS TABLE(titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text, n_cedola text, giro_label text, prezzo numeric, uscita text, formato text, obiettivo_nazionale integer, obiettivo_agente numeric, peso_coperto numeric)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_prenotato_agente(p_codice_cliente text DEFAULT NULL::text, p_ean text DEFAULT NULL::text, p_giro_label text DEFAULT NULL::text, p_cedola_nomi text[] DEFAULT NULL::text[])
 RETURNS TABLE(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_codice_operativo text;
  v_sql text;
  v_filtri text;
begin
  select codice_operativo into v_codice_operativo from public._agente_me() limit 1;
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_prenotato_cliente(p_codice_cliente text, p_giro_label text DEFAULT NULL::text)
 RETURNS TABLE(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_prenotato_clienti_cedole(p_cedole text[])
 RETURNS TABLE(codice_cliente text, nome_cliente text, quantita integer, importato_at timestamp with time zone, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, titoli jsonb)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_prenotato_recap(p_cedola_nomi text[], p_codice_cliente text DEFAULT NULL::text, p_ean text DEFAULT NULL::text)
 RETURNS TABLE(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_prenotato_titolo(p_ean text, p_cedola_nomi text[] DEFAULT NULL::text[], p_codice_cliente text DEFAULT NULL::text)
 RETURNS TABLE(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_scheda_cliente(p_codice_cliente text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_titoli_manuali_per_cedole(p_cedole text[])
 RETURNS SETOF titoli_manuali
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select * from public.titoli_manuali
  where attivo = true and cedola_nome = any(p_cedole);
$function$
;

CREATE OR REPLACE FUNCTION public.get_titoli_obiettivo_nazionale()
 RETURNS TABLE(titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text, n_cedola text, giro_label text, prezzo numeric, uscita text, formato text, posizione integer, ranking_editore numeric, ranking_titolo integer, obiettivo_nazionale integer, prenotato_nazionale bigint, top_100 boolean, il_triangolo boolean, note_comunicazione text, note text, ean_gemello_1 text, ean_gemello_2 text, ean_gemello_3 text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with ed as (select public.bookup_miei_editori() e)
  select t.id, t.ean, t.titolo, t.autore, t.editore_nome, t.codice_editore, t.n_cedola, t.giro_label,
    t.prezzo, t.uscita, t.formato, t.posizione, t.ranking_editore, t.ranking_titolo, t.obiettivo_assegnato,
    coalesce((select sum(p.quantita) from public.prenotato p where p.titolo_id = t.id), 0),
    t.top_100, t.il_triangolo, t.note_comunicazione, t.note,
    t.ean_gemello_1, t.ean_gemello_2, t.ean_gemello_3
  from public.titoli t cross join ed
  where t.obiettivo_assegnato is not null
    and auth.uid() is not null
    and (ed.e is null or public._normalize_codice_editore(t.codice_editore) = any(ed.e));
$function$
;

CREATE OR REPLACE FUNCTION public.is_bookup_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from rpn_credentials rc where rc.user_id = auth.uid() and rc.role = 'amministratore');
$function$
;

CREATE OR REPLACE FUNCTION public.materiali_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.is_bookup_admin()
      or coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false);
$function$
;

CREATE OR REPLACE FUNCTION public.migra_editore_new_entry_su_rpn(p_codice_editore text)
 RETURNS TABLE(titoli_disattivati integer, righe_finegiro_rimosse integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_titoli_disattivati integer;
  v_righe_rimosse integer;
begin
  if not public._is_admin_pde() then
    raise exception 'Solo amministratore/responsabile possono migrare un editore new entry.';
  end if;

  update titoli_manuali set attivo = false
    where editore_codice = p_codice_editore and attivo = true;
  get diagnostics v_titoli_disattivati = row_count;

  delete from prenotato_clienti
    where titolo_id in (
      select id from titoli where giro_id is null and codice_editore = p_codice_editore
    );
  get diagnostics v_righe_rimosse = row_count;

  update editori_new_entry set attivo = false where codice_editore = p_codice_editore;

  return query select v_titoli_disattivati, v_righe_rimosse;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.ou_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
  select coalesce((select u.raw_app_meta_data->>'role' = 'admin' from auth.users u where u.id = auth.uid()), false);
$function$
;

CREATE OR REPLACE FUNCTION public.ou_norm_comune(s text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select regexp_replace(regexp_replace(
           trim(regexp_replace(
             translate(lower(coalesce(s,'')), 'àáâäèéêëìíîïòóôöùúûüçñ', 'aaaaeeeeiiiioooouuuucn'),
             '[^a-z0-9]+', ' ', 'g')),
         '^(san|santa|santo|sant|s) ', 's '),
         ' (san|santa|santo|sant|s) ', ' s ', 'g');
$function$
;

CREATE OR REPLACE FUNCTION public.ou_set_admin(p_email text, p_admin boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
begin
  if not public.ou_is_admin() then raise exception 'Solo un amministratore può cambiare i ruoli'; end if;
  update auth.users
     set raw_app_meta_data = case when p_admin
           then coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
           else coalesce(raw_app_meta_data,'{}'::jsonb) - 'role' end,
         raw_user_meta_data = case when p_admin
           then coalesce(raw_user_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
           else coalesce(raw_user_meta_data,'{}'::jsonb) - 'role' end
   where lower(email) = lower(p_email);
  if not found then raise exception 'Utente % non trovato', p_email; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.ou_trova_provincia(p_citta text, p_cap text DEFAULT NULL::text)
 RETURNS TABLE(sigla text, provincia text, comune text, fonte text)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare n text := ou_norm_comune(p_citta); c text := nullif(regexp_replace(coalesce(p_cap,''), '\D', '', 'g'), '');
begin
  -- 1) nome comune (+ CAP per distinguere gli omonimi)
  if n <> '' then
    return query
      select ci.sigla, ci.provincia, ci.nome, 'comune'::text from comuni_italiani ci
      where ci.nomi_norm @> array[n]
      order by (c is not null and ci.cap @> array[c]) desc, ci.codice_istat
      limit case when c is null and (select count(distinct x.sigla) from comuni_italiani x where x.nomi_norm @> array[n]) > 1 then 0 else 1 end;
    if found then return; end if;
  end if;
  -- 2) solo CAP (se appartiene a una sola provincia)
  if c is not null then
    return query
      select min(ci.sigla), min(ci.provincia), string_agg(ci.nome, ', '), 'cap'::text from comuni_italiani ci
      where ci.cap @> array[c] having count(distinct ci.sigla) = 1;
    if found then return; end if;
    -- CAP generici tipo 20100: provincia dal prefisso a 3 cifre
    return query
      select min(ci.sigla), min(ci.provincia), null::text, 'cap-prefisso'::text from comuni_italiani ci, unnest(ci.cap) k
      where left(k,3) = left(c,3) having count(distinct ci.sigla) = 1;
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.prefissi_ean_editori()
 RETURNS TABLE(prefisso text, editore_nome text, n bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select left(t.ean, l) as prefisso, t.editore_nome, count(*) as n
  from titoli t cross join generate_series(7,10) l
  where t.ean ~ '^97[89][0-9]{10}$' and t.editore_nome is not null
  group by 1, 2;
$function$
;

CREATE OR REPLACE FUNCTION public.ranking_editori_salva(p_righe jsonb, p_elimina integer[] DEFAULT '{}'::integer[], p_aggiorna_titoli boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$
;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.terne_stato()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'terne', (select count(*) from public.agente_cliente_editore),
    'agenti', (select count(distinct agente_codice) from public.agente_cliente_editore),
    'storico', coalesce((select jsonb_agg(to_jsonb(l) order by l.started_at desc)
       from (select id, origine, file_nome, esito, righe_rpn, righe_prima, aggiunte, rimosse, righe_dopo, errore, started_at, finished_at
             from public.terne_sync_log order by started_at desc limit 8) l), '[]'::jsonb));
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_carica(p_sessione uuid, p_righe jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.terne_sync_log where sessione = p_sessione and esito = 'in_corso') then
    raise exception 'Sessione di sync non valida o già chiusa';
  end if;
  insert into public.agente_cliente_editore_staging (sessione, agente_codice, codice_editore, codice_cliente)
  select p_sessione, trim(r->>0), trim(r->>1), trim(r->>2)
  from jsonb_array_elements(p_righe) r
  where coalesce(trim(r->>0),'') <> '' and coalesce(trim(r->>1),'') <> '' and coalesce(trim(r->>2),'') <> '';
  get diagnostics n = row_count;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_chiudi(p_sessione uuid, p_esito text, p_errore text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  update public.terne_sync_log set esito = p_esito, errore = p_errore, finished_at = now(),
    righe_dopo = (select count(*) from public.agente_cliente_editore)
  where sessione = p_sessione;
  delete from public.agente_cliente_editore_staging where sessione = p_sessione;
  return (select to_jsonb(l) from public.terne_sync_log l where sessione = p_sessione);
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_inizia(p_origine text, p_file_nome text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v uuid := gen_random_uuid();
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  delete from public.agente_cliente_editore_staging where created_at < now() - interval '1 day';
  insert into public.terne_sync_log (sessione, user_id, origine, file_nome, righe_prima)
  values (v, auth.uid(), p_origine, p_file_nome, (select count(*) from public.agente_cliente_editore));
  return v;
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_inserisci(p_sessione uuid, p_da bigint, p_a bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  insert into public.agente_cliente_editore (agente_codice, codice_cliente, codice_editore)
  select distinct s.agente_codice, s.codice_cliente, s.codice_editore
  from public.agente_cliente_editore_staging s
  where s.sessione = p_sessione and s.id between p_da and p_a
  on conflict (agente_codice, codice_cliente, codice_editore) do nothing;
  get diagnostics n = row_count;
  update public.terne_sync_log set aggiunte = coalesce(aggiunte,0) + n where sessione = p_sessione;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_range(p_sessione uuid)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when public._is_terne_admin() then
    (select jsonb_build_object('min', min(id), 'max', max(id)) from public.agente_cliente_editore_staging where sessione = p_sessione)
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_rimuovi(p_sessione uuid, p_limite integer DEFAULT 20000)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.agente_cliente_editore_staging where sessione = p_sessione) then
    raise exception 'Staging vuota: rimozione annullata per sicurezza';
  end if;
  delete from public.agente_cliente_editore a
  where a.id in (
    select a2.id from public.agente_cliente_editore a2
    where not exists (select 1 from public.agente_cliente_editore_staging s
      where s.sessione = p_sessione and s.agente_codice = a2.agente_codice
        and s.codice_cliente = a2.codice_cliente and s.codice_editore = a2.codice_editore)
    limit p_limite);
  get diagnostics n = row_count;
  update public.terne_sync_log set rimosse = coalesce(rimosse,0) + n where sessione = p_sessione;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.terne_sync_verifica(p_sessione uuid, p_attese integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_stg int; v_dist int; v_prima int; v_min int;
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  select count(*) into v_stg from public.agente_cliente_editore_staging where sessione = p_sessione;
  select count(*) into v_dist from (select distinct agente_codice, codice_cliente, codice_editore
    from public.agente_cliente_editore_staging where sessione = p_sessione) x;
  select righe_prima into v_prima from public.terne_sync_log where sessione = p_sessione;
  v_min := greatest(1000, (coalesce(v_prima,0) * 0.5)::int);
  update public.terne_sync_log set righe_rpn = v_stg where sessione = p_sessione;
  return jsonb_build_object('caricate', v_stg, 'distinte', v_dist, 'attese', p_attese, 'prima', v_prima,
    'ok', v_stg = p_attese and v_dist >= v_min,
    'motivo', case when v_stg <> p_attese then 'Righe caricate diverse da quelle lette dal file'
                   when v_dist < v_min then format('Troppe poche terne (%s): meno del 50%% delle attuali (%s). Sync bloccata per sicurezza.', v_dist, v_prima)
              end);
end $function$
;

CREATE OR REPLACE FUNCTION public.update_lanci_timestamp()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.upsert_lanci(payload jsonb[])
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  INSERT INTO lanci_settimanali (
    anno_lancio, num_lancio, ean, codice_editore, editore,
    titolo, autore, prezzo, prenotato_iscrizione, prenotato_trasmesso
  )
  SELECT
    (r->>'anno_lancio')::int,
    (r->>'num_lancio')::int,
    r->>'ean',
    r->>'codice_editore',
    r->>'editore',
    r->>'titolo',
    r->>'autore',
    (r->>'prezzo')::numeric,
    (r->>'prenotato_iscrizione')::int,
    (r->>'prenotato_iscrizione')::int
  FROM unnest(payload) AS r
  ON CONFLICT (anno_lancio, num_lancio, ean)
  DO UPDATE SET
    codice_editore = EXCLUDED.codice_editore,
    editore = EXCLUDED.editore,
    titolo = EXCLUDED.titolo,
    autore = EXCLUDED.autore,
    prezzo = EXCLUDED.prezzo,
    prenotato_iscrizione = EXCLUDED.prenotato_iscrizione,
    -- prenotato_trasmesso si aggiorna SOLO se non è ancora stato confermato
    -- da un caricamento reale del file Trasmesso (Meli)
    prenotato_trasmesso = CASE
      WHEN lanci_settimanali.trasmesso_confermato THEN lanci_settimanali.prenotato_trasmesso
      ELSE EXCLUDED.prenotato_trasmesso
    END;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.upsert_prenotato(payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO prenotato (titolo_id, canale_id, quantita)
  SELECT
    (r->>'titolo_id')::int,
    (r->>'canale_id')::int,
    (r->>'quantita')::int
  FROM jsonb_array_elements(payload) r
  ON CONFLICT (titolo_id, canale_id) DO UPDATE SET
    quantita = EXCLUDED.quantita,
    importato_at = now();
END;
$function$
;

CREATE OR REPLACE FUNCTION public.upsert_prenotato_clienti(payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  INSERT INTO prenotato_clienti (
    codice_cliente, nome_cliente, canale_id, titolo_id, quantita,
    sconto_occasionale, pagamento_occasionale, num_ordine_cliente
  )
  SELECT
    (el->>'codice_cliente'),
    (el->>'nome_cliente'),
    (el->>'canale_id')::bigint,
    (el->>'titolo_id')::bigint,
    (el->>'quantita')::int,
    NULLIF(el->>'sconto_occasionale', '')::numeric,
    NULLIF(el->>'pagamento_occasionale', ''),
    NULLIF(el->>'num_ordine_cliente', '')
  FROM jsonb_array_elements(payload) AS el
  ON CONFLICT (codice_cliente, titolo_id, canale_id)
  DO UPDATE SET
    quantita = EXCLUDED.quantita,
    nome_cliente = EXCLUDED.nome_cliente,
    sconto_occasionale = EXCLUDED.sconto_occasionale,
    pagamento_occasionale = EXCLUDED.pagamento_occasionale,
    num_ordine_cliente = EXCLUDED.num_ordine_cliente;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.upsert_titoli(payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO titoli (
    giro_id, ean, titolo, autore, codice_editore, editore_nome,
    prezzo, uscita, formato, eta, n_cedola, giro_label, ranking_editore, ranking_titolo,
    posizione,
    obiettivo_assegnato, il_triangolo, top_100, account_editore, promozione,
    note_comunicazione, note, ean_gemello_1, titolo_gemello_1,
    ean_gemello_2, titolo_gemello_2, ean_gemello_3, titolo_gemello_3
  )
  SELECT
    (r->>'giro_id')::int, r->>'ean', r->>'titolo', r->>'autore',
    r->>'codice_editore', r->>'editore_nome', (r->>'prezzo')::numeric,
    r->>'uscita', r->>'formato', r->>'eta', r->>'n_cedola', r->>'giro_label',
    (r->>'ranking_editore')::numeric, (r->>'ranking_titolo')::int,
    (r->>'posizione')::int,
    (r->>'obiettivo_assegnato')::int, (r->>'il_triangolo')::boolean,
    (r->>'top_100')::boolean, r->>'account_editore', r->>'promozione',
    r->>'note_comunicazione', r->>'note', r->>'ean_gemello_1',
    r->>'titolo_gemello_1', r->>'ean_gemello_2', r->>'titolo_gemello_2',
    r->>'ean_gemello_3', r->>'titolo_gemello_3'
  FROM jsonb_array_elements(payload) r
  ON CONFLICT (ean, giro_id) DO UPDATE SET
    titolo = EXCLUDED.titolo, autore = EXCLUDED.autore,
    codice_editore = EXCLUDED.codice_editore,
    prezzo = EXCLUDED.prezzo, uscita = EXCLUDED.uscita,
    formato = EXCLUDED.formato, ranking_editore = EXCLUDED.ranking_editore,
    ranking_titolo = EXCLUDED.ranking_titolo, n_cedola = EXCLUDED.n_cedola,
    giro_label = EXCLUDED.giro_label,
    posizione = EXCLUDED.posizione,
    obiettivo_assegnato = EXCLUDED.obiettivo_assegnato,
    il_triangolo = EXCLUDED.il_triangolo, top_100 = EXCLUDED.top_100,
    account_editore = EXCLUDED.account_editore, promozione = EXCLUDED.promozione,
    note = EXCLUDED.note, note_comunicazione = EXCLUDED.note_comunicazione,
    ean_gemello_1 = EXCLUDED.ean_gemello_1, titolo_gemello_1 = EXCLUDED.titolo_gemello_1,
    ean_gemello_2 = EXCLUDED.ean_gemello_2, titolo_gemello_2 = EXCLUDED.titolo_gemello_2,
    ean_gemello_3 = EXCLUDED.ean_gemello_3, titolo_gemello_3 = EXCLUDED.titolo_gemello_3,
    updated_at = now();
END;
$function$
;
