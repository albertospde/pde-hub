-- Gestione utenti: quanti editori e clienti ha ogni agente nelle terne (scheda utente, collegamento agente)
create or replace function public.hub_conteggio_terne()
returns table (agente_codice text, editori bigint, clienti bigint)
language sql stable security definer set search_path = public as $$
  select agente_codice::text, count(distinct codice_editore), count(distinct codice_cliente)
  from public.agente_cliente_editore group by agente_codice
$$;
revoke all on function public.hub_conteggio_terne() from public, anon, authenticated;
grant execute on function public.hub_conteggio_terne() to service_role;
