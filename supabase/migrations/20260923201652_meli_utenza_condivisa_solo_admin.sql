-- Flag esplicito (indipendente dal ruolo RPN) per chi può usare le utenze Messaggerie condivise
alter table public.agenti_pde add column if not exists puo_usare_meli_condivisa boolean not null default false;

update public.agenti_pde set puo_usare_meli_condivisa = true
where ruolo = 'Amministratore'
   or lower(email) in (
     select lower(u.email) from public.meli_credentials mc join auth.users u on u.id = mc.user_id
     where lower(mc.meli_username) = 'rppsv01');

-- true se lo username è un'utenza condivisa (RPPSV01 o una sotto-utenza rifornimento)
create or replace function public._is_meli_utenza_condivisa(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select lower(coalesce(p_username,'')) = 'rppsv01'
      or exists (select 1 from public.meli_shared_credentials s where lower(s.username) = lower(p_username))
      or exists (select 1 from public.rifornimento_accounts r where lower(r.username) = lower(p_username));
$$;

create or replace function public._meli_condivisa_consentita(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.agenti_pde ap
    left join public.rpn_credentials rc on rc.rpn_username = ap.rpn_username and rc.user_id = p_user_id
    left join auth.users u on u.id = p_user_id and lower(u.email) = lower(ap.email)
    where ap.puo_usare_meli_condivisa and ap.attivo is not false
      and (rc.user_id is not null or u.id is not null));
$$;

create or replace function public._trg_meli_credentials_check()
returns trigger language plpgsql security definer set search_path = public as $$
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
$$;

drop trigger if exists meli_credentials_check on public.meli_credentials;
create trigger meli_credentials_check
before insert or update on public.meli_credentials
for each row execute function public._trg_meli_credentials_check();
