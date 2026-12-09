
-- Codice operativo (terne) dell'utente loggato, per il client
create or replace function public.get_my_codice_operativo()
returns table(codice_operativo text, ruolo text, nome_display text)
language sql security definer set search_path to 'public'
as $$
  select * from public._me_ruolo_operativo();
$$;

-- Titoli manuali attivi per una o più cedole (per nome cedola, coerente
-- con lo stesso n_cedola/cedola_nome usato da RPN)
create or replace function public.get_titoli_manuali_per_cedole(p_cedole text[])
returns setof titoli_manuali
language sql security definer set search_path to 'public'
as $$
  select * from public.titoli_manuali
  where attivo = true and cedola_nome = any(p_cedole);
$$;

-- Verifica se l'utente corrente può prenotare per (cliente, ean manuale):
-- admin/responsabile vedono tutto; agente solo se la terna esiste
create or replace function public._can_prenotare_manuale(p_codice_cliente text, p_ean text)
returns boolean
language sql security definer set search_path to 'public'
as $$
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
$$;

drop policy if exists "write_prenotazioni_manuali" on prenotazioni_manuali;
create policy "insert_prenotazioni_manuali" on prenotazioni_manuali
  for insert to authenticated
  with check (public._can_prenotare_manuale(codice_cliente, ean));
create policy "update_prenotazioni_manuali" on prenotazioni_manuali
  for update to authenticated
  using (public._can_prenotare_manuale(codice_cliente, ean))
  with check (public._can_prenotare_manuale(codice_cliente, ean));
create policy "delete_prenotazioni_manuali" on prenotazioni_manuali
  for delete to authenticated
  using (public._can_prenotare_manuale(codice_cliente, ean));
