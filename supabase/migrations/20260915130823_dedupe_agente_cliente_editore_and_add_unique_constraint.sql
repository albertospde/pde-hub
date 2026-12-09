
delete from public.agente_cliente_editore a
using public.agente_cliente_editore b
where a.ctid < b.ctid
  and a.agente_codice = b.agente_codice
  and a.codice_cliente = b.codice_cliente
  and a.codice_editore = b.codice_editore;

alter table public.agente_cliente_editore
  add constraint agente_cliente_editore_unique unique (agente_codice, codice_cliente, codice_editore);
