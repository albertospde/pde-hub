
-- 1) Identità dell'utente BookUp: si ricava dall'EMAIL di login (agenti_pde.email),
--    non più dall'utenza RPN digitata. Fallback sull'utenza RPN solo se l'email
--    non è in anagrafica agenti.
create or replace function public._agente_me()
returns setof public.agenti_pde
language sql stable security definer set search_path to 'public' as $$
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
$$;

create or replace function public._me_ruolo_operativo()
returns table(codice_operativo text, ruolo text, nome_display text)
language sql security definer set search_path to 'public' as $$
  select ap.codice_operativo, ap.ruolo,
         coalesce(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), ''), ap.codice_operativo)
  from public._agente_me() ap limit 1;
$$;

create or replace function public.bookup_codice_agente()
returns text language sql stable security definer set search_path to 'public' as $$
  select codice_operativo from public._agente_me() limit 1;
$$;

create or replace function public.bookup_mio_codice_agente()
returns text language sql stable security definer set search_path to 'public' as $$
  select codice_agente from public._agente_me() limit 1;
$$;

-- Amministratore BookUp (qualsiasi delle fonti già usate nelle app)
create or replace function public._bookup_is_admin()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.is_bookup_admin()
      or coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false)
      or coalesce((select ruolo from public._agente_me() limit 1) in ('Amministratore','Responsabile'), false);
$$;

-- Editori visibili: NULL = tutti (admin); altrimenti i codici editore delle terne dell'agente
create or replace function public.bookup_miei_editori()
returns text[] language sql stable security definer set search_path to 'public' as $$
  select case when public._bookup_is_admin() then null
    else coalesce((select array_agg(distinct ace.codice_editore)
                     from public.agente_cliente_editore ace
                    where ace.agente_codice = (select codice_operativo from public._agente_me() limit 1)), '{}'::text[])
  end;
$$;

-- La mia utenza (per la tendina Accessi: username RPN precompilato e bloccato)
create or replace function public.get_mia_utenza_bookup()
returns table(nome text, codice_agente text, codice_operativo text, ruolo text, rpn_username text, is_admin boolean, n_editori int, n_clienti int)
language sql stable security definer set search_path to 'public' as $$
  select coalesce(nullif(trim(coalesce(ap.nome,'') || ' ' || coalesce(ap.cognome,'')), ''), ap.codice_operativo),
         ap.codice_agente, ap.codice_operativo, ap.ruolo, ap.rpn_username, public._bookup_is_admin(),
         (select count(distinct codice_editore)::int from agente_cliente_editore where agente_codice = ap.codice_operativo),
         (select count(distinct codice_cliente)::int from agente_cliente_editore where agente_codice = ap.codice_operativo)
  from public._agente_me() ap limit 1;
$$;

-- 2) get_prenotato_agente: stessa logica, identità da email
create or replace function public.get_prenotato_agente(p_codice_cliente text DEFAULT NULL::text, p_ean text DEFAULT NULL::text, p_giro_label text DEFAULT NULL::text, p_cedola_nomi text[] DEFAULT NULL::text[])
 RETURNS TABLE(codice_cliente text, nome_cliente text, ean text, titolo text, autore text, editore_nome text, n_cedola text, giro_id integer, giro_label text, canale_id integer, quantita integer, sconto_occasionale numeric, pagamento_occasionale text, num_ordine_cliente text, importato_at timestamp with time zone)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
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
$function$;

-- 3) Giri Vendita: l'agente vede solo i titoli dei propri editori
create or replace function public.get_titoli_obiettivo_nazionale()
 RETURNS TABLE(titolo_id integer, ean text, titolo text, autore text, editore_nome text, codice_editore text, n_cedola text, giro_label text, prezzo numeric, uscita text, formato text, posizione integer, ranking_editore numeric, ranking_titolo integer, obiettivo_nazionale integer, prenotato_nazionale bigint, top_100 boolean, il_triangolo boolean, note_comunicazione text, note text, ean_gemello_1 text, ean_gemello_2 text, ean_gemello_3 text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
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
$function$;

-- 4) Materiali PDF: l'agente vede solo i PDF dei propri editori
drop policy if exists materiali_pdf_select on public.materiali_pdf;
create policy materiali_pdf_select on public.materiali_pdf for select to authenticated
  using (public.materiali_is_admin() or public._bookup_is_admin()
         or public._normalize_codice_editore(codice_editore) = any(coalesce(public.bookup_miei_editori(), '{}')));

drop policy if exists "materiali-agenti read" on storage.objects;
create policy "materiali-agenti read" on storage.objects for select to authenticated
  using (bucket_id = 'materiali-agenti'
         and (public.materiali_is_admin()
              or exists (select 1 from public.materiali_pdf m where m.storage_path = storage.objects.name)));

-- 5) Utenza RPN bloccata sull'email: per un'email presente in anagrafica agenti
--    si può salvare solo l'utenza RPN assegnata a quell'email.
create or replace function public._rpn_credentials_check_utenza()
returns trigger language plpgsql security definer set search_path to 'public' as $$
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
end $$;
drop trigger if exists trg_rpn_credentials_check_utenza on public.rpn_credentials;
create trigger trg_rpn_credentials_check_utenza before insert or update of rpn_username on public.rpn_credentials
  for each row execute function public._rpn_credentials_check_utenza();

-- 6) Pannello admin: agenti e utenze collegate
create or replace function public.admin_utenze_agenti()
returns table(agente_id int, nome text, email text, rpn_username text, codice_agente text, codice_operativo text, ruolo text, attivo boolean,
              user_id uuid, ruolo_app text, ultimo_accesso timestamptz,
              rpn_collegata text, rpn_password_salvata boolean, rpn_ruolo text, rpn_aggiornata timestamptz, rpn_token_scade timestamptz, rpn_errore boolean,
              meli_collegata text, n_clienti int, n_editori int, anomalia text)
language plpgsql stable security definer set search_path to 'public' as $$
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
end $$;

revoke all on function public.admin_utenze_agenti() from anon;
revoke all on function public._agente_me() from anon;
