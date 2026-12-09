
create index if not exists idx_ace_composite on public.agente_cliente_editore (agente_codice, codice_cliente, codice_editore);
analyze public.agente_cliente_editore;
analyze public.prenotato_clienti;
analyze public.titoli;
