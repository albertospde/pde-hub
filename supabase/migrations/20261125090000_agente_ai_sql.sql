-- PDE Agent AI (home del PDE Hub): esegue una SELECT scritta dall'agente.
-- Sicurezza:
--   - solo gli indirizzi in lista (oggi solo Alberto), letti dal login di chi chiede;
--   - gira con i permessi e la RLS di chi chiede (security invoker), mai come service_role;
--   - una sola query, solo SELECT / WITH, racchiusa in una sottoquery (niente CTE che scrivono);
--   - transazione forzata in sola lettura: qualunque scrittura, anche dentro una funzione, fallisce;
--   - tabelle di credenziali e schemi di sistema bloccati; al massimo 500 righe.
-- Il timeout è quello del ruolo authenticated (8 s).

create or replace function public.agente_ai_sql(q text)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  testo text := btrim(coalesce(q, ''));
  risultato jsonb;
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> all (array['alberto.simola@pde.it']) then
    raise exception 'Agent AI: utente non abilitato';
  end if;

  testo := regexp_replace(testo, '[;[:space:]]+$', '');
  if testo = '' then
    raise exception 'Agent AI: query vuota';
  end if;
  if position(';' in testo) > 0 then
    raise exception 'Agent AI: una sola query alla volta, senza punto e virgola';
  end if;
  if testo !~* '^(select|with)[[:space:](]' then
    raise exception 'Agent AI: sono ammesse solo SELECT';
  end if;
  -- Blocco per parola, non per elenco di tabelle: vale anche per quelle di credenziali create in futuro.
  if testo ~* '(credential|secret|passw|_token|rifornimento_accounts|parking_chiave|sftp_config)'
     or testo ~* '\m(pg_read_file|pg_read_binary_file|pg_ls_dir|pg_stat_file|lo_import|lo_export|dblink|pg_sleep|set_config)\M'
     -- niente SQL dentro stringhe o nomi scritti con codici unicode, che aggirerebbero i blocchi
     or testo ~* '(_to_xml|u&["''])'
     or testo ~* '\m(auth|storage|vault|net|cron|supabase_functions|extensions|pgsodium)[[:space:]]*\.' then
    raise exception 'Agent AI: tabella o funzione non consentita';
  end if;

  perform set_config('transaction_read_only', 'on', true);

  execute format(
    'select coalesce(jsonb_agg(r), ''[]''::jsonb) from (select * from (%s) s limit 500) r',
    testo
  ) into risultato;

  return risultato;
end;
$$;

revoke all on function public.agente_ai_sql(text) from public, anon;
grant execute on function public.agente_ai_sql(text) to authenticated;

comment on function public.agente_ai_sql(text) is
  'PDE Agent AI: SELECT in sola lettura per gli utenti abilitati (oggi solo alberto.simola@pde.it). Usata dalla edge function agente-ai.';
