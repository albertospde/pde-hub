-- I pesi cliente/editore sono dati sensibili (territori/competenze commerciali):
-- niente accesso diretto via REST, solo tramite funzioni SECURITY DEFINER
-- che verificano il ruolo (come già avviene per agente_cliente_editore/agenti_pde).
drop policy if exists "solo autenticati" on public.pesi_cliente_editore;
