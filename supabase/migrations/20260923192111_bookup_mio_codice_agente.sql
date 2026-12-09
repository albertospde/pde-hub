create or replace function public.bookup_mio_codice_agente()
returns text language sql stable security definer set search_path = public as $$
  select ap.codice_agente from rpn_credentials rc join agenti_pde ap on ap.rpn_username = rc.rpn_username where rc.user_id = auth.uid() limit 1;
$$;
grant execute on function public.bookup_mio_codice_agente() to authenticated;
revoke execute on function public.get_scheda_cliente(text) from anon;
revoke execute on function public.bookup_mio_codice_agente() from anon;
