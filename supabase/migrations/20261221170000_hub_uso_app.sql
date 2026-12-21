-- PDE Counter: contatore di utilizzo delle app del PDE Hub (pagina utilizzo/, solo Alberto, Elisa ed Emidio).
-- Solo totali per giorno, app e gruppo: nessun nome, email, id utente o indirizzo IP viene salvato in questa tabella.
-- Scrive il kit assets/pde-accesso.js con hub_uso_conta: un "utilizzo" = primo gesto nell'app dopo 30 minuti di pausa.
-- persone = primi utilizzi del giorno per browser (stima delle persone: chi usa due dispositivi conta due volte).
create table if not exists public.hub_uso_app (
  giorno date not null,
  app text not null,
  gruppo text not null check (gruppo in ('gest','team','agenti','editori','librai')),
  utilizzi integer not null default 0,
  persone integer not null default 0,
  primary key (giorno, app, gruppo)
);
alter table public.hub_uso_app enable row level security;   -- nessuna policy: si passa solo dalle due funzioni
revoke all on public.hub_uso_app from public, anon, authenticated;

create or replace function public.hub_uso_conta(p_app text, p_nuovo boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_ruolo text := coalesce(auth.jwt() -> 'app_metadata' ->> 'role', ''); v_gruppo text;
begin
  if auth.uid() is null then return; end if;
  -- solo app del Hub e siti esterni con la card nel Hub
  if p_app is null or not (p_app ~ '^https://albertospde\.github\.io/([A-Za-z0-9_-]+/){1,2}$' or p_app in (
    'https://bi.gfk-e.com/signin/', 'https://rpn.feltrinelli.it/#/auth/login', 'https://www.messaggerielibri.it',
    'https://saas.hrzucchetti.it/hrpfeltrinelli/jsp/login.jsp')) then return; end if;
  v_gruppo := case when public._hub_permessi_gestore() then 'gest' when v_ruolo = 'agente' then 'agenti'
    when v_ruolo = 'editore' then 'editori' when v_ruolo = 'libraio' then 'librai' else 'team' end;
  insert into public.hub_uso_app as u (giorno, app, gruppo, utilizzi, persone)
  values ((now() at time zone 'Europe/Rome')::date, p_app, v_gruppo, 1, case when p_nuovo then 1 else 0 end)
  on conflict (giorno, app, gruppo) do update set utilizzi = u.utilizzi + 1, persone = u.persone + excluded.persone;
end $function$;

-- Lettura: solo i tre gestori
create or replace function public.hub_uso_leggi(p_dal date, p_al date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not public._hub_permessi_gestore() then raise exception 'Pagina riservata' using errcode = '42501'; end if;
  return jsonb_build_object(
    'inizio', (select min(giorno) from public.hub_uso_app),
    'righe', coalesce((select jsonb_agg(jsonb_build_object('g', giorno, 'a', app, 'r', gruppo, 'u', utilizzi, 'p', persone) order by giorno)
      from public.hub_uso_app where giorno between p_dal and p_al), '[]'::jsonb));
end $function$;

revoke all on function public.hub_uso_conta(text, boolean) from public, anon;
revoke all on function public.hub_uso_leggi(date, date) from public, anon;
grant execute on function public.hub_uso_conta(text, boolean) to authenticated;
grant execute on function public.hub_uso_leggi(date, date) to authenticated;
