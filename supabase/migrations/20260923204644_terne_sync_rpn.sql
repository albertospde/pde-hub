-- Sync terne RPN <-> Supabase (GiroManager, sezione Import > Aggiorna terne)

create or replace function public._is_terne_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_profiles up where up.id = auth.uid() and lower(up.ruolo) = 'admin')
      or public.is_bookup_admin();
$$;

create table if not exists public.agente_cliente_editore_staging (
  id bigserial primary key,
  sessione uuid not null,
  agente_codice text not null,
  codice_cliente text not null,
  codice_editore text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_ace_stg_sess on public.agente_cliente_editore_staging (sessione, id);
create index if not exists idx_ace_stg_key on public.agente_cliente_editore_staging (sessione, agente_codice, codice_cliente, codice_editore);
alter table public.agente_cliente_editore_staging enable row level security;

create table if not exists public.terne_sync_log (
  id bigserial primary key,
  sessione uuid unique,
  user_id uuid,
  origine text,              -- 'rpn_export' | 'upload_file'
  file_nome text,
  esito text not null default 'in_corso',  -- in_corso | ok | errore
  righe_rpn int,
  righe_prima int,
  aggiunte int default 0,
  rimosse int default 0,
  righe_dopo int,
  errore text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.terne_sync_log enable row level security;
drop policy if exists terne_sync_log_read on public.terne_sync_log;
create policy terne_sync_log_read on public.terne_sync_log for select using (public._is_terne_admin());

-- 1) apre una sessione di riallineamento
create or replace function public.terne_sync_inizia(p_origine text, p_file_nome text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid := gen_random_uuid();
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  delete from public.agente_cliente_editore_staging where created_at < now() - interval '1 day';
  insert into public.terne_sync_log (sessione, user_id, origine, file_nome, righe_prima)
  values (v, auth.uid(), p_origine, p_file_nome, (select count(*) from public.agente_cliente_editore));
  return v;
end $$;

-- 2) carica un blocco di righe [[agente, editore, libreria], ...] (stesso ordine colonne dell'export RPN)
create or replace function public.terne_sync_carica(p_sessione uuid, p_righe jsonb)
returns int language plpgsql security definer set search_path = public as $$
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
end $$;

-- 3) verifica: righe distinte caricate vs attese, con blocco di sicurezza
create or replace function public.terne_sync_verifica(p_sessione uuid, p_attese int)
returns jsonb language plpgsql security definer set search_path = public as $$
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
end $$;

-- 4a) inserisce le nuove terne (a blocchi per id di staging)
create or replace function public.terne_sync_inserisci(p_sessione uuid, p_da bigint, p_a bigint)
returns int language plpgsql security definer set search_path = public as $$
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
end $$;

-- range id della sessione (per i blocchi di inserimento)
create or replace function public.terne_sync_range(p_sessione uuid)
returns jsonb language sql security definer set search_path = public as $$
  select case when public._is_terne_admin() then
    (select jsonb_build_object('min', min(id), 'max', max(id)) from public.agente_cliente_editore_staging where sessione = p_sessione)
  end;
$$;

-- 4b) rimuove le terne non più presenti su RPN (a blocchi, richiamare finché restituisce 0)
create or replace function public.terne_sync_rimuovi(p_sessione uuid, p_limite int default 20000)
returns int language plpgsql security definer set search_path = public as $$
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
end $$;

-- 5) chiusura sessione
create or replace function public.terne_sync_chiudi(p_sessione uuid, p_esito text, p_errore text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._is_terne_admin() then raise exception 'FORBIDDEN'; end if;
  update public.terne_sync_log set esito = p_esito, errore = p_errore, finished_at = now(),
    righe_dopo = (select count(*) from public.agente_cliente_editore)
  where sessione = p_sessione;
  delete from public.agente_cliente_editore_staging where sessione = p_sessione;
  return (select to_jsonb(l) from public.terne_sync_log l where sessione = p_sessione);
end $$;

revoke all on function public.terne_sync_inizia(text,text), public.terne_sync_carica(uuid,jsonb), public.terne_sync_verifica(uuid,int),
  public.terne_sync_inserisci(uuid,bigint,bigint), public.terne_sync_range(uuid), public.terne_sync_rimuovi(uuid,int), public.terne_sync_chiudi(uuid,text,text) from public, anon;
grant execute on function public.terne_sync_inizia(text,text), public.terne_sync_carica(uuid,jsonb), public.terne_sync_verifica(uuid,int),
  public.terne_sync_inserisci(uuid,bigint,bigint), public.terne_sync_range(uuid), public.terne_sync_rimuovi(uuid,int), public.terne_sync_chiudi(uuid,text,text) to authenticated;
