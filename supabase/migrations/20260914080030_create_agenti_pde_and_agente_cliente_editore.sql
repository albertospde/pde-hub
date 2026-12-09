
create table if not exists public.agenti_pde (
  id integer primary key,
  rpn_username text not null,
  email text,
  nome text,
  cognome text,
  codice_agente text,
  ruolo text,
  attivo boolean default true
);
create index if not exists idx_agenti_pde_rpn_username on public.agenti_pde (rpn_username);
create index if not exists idx_agenti_pde_codice_agente on public.agenti_pde (codice_agente);

create table if not exists public.agente_cliente_editore (
  id bigint generated always as identity primary key,
  agente_codice text not null,
  codice_cliente text not null,
  codice_editore text not null
);
create index if not exists idx_ace_agente on public.agente_cliente_editore (agente_codice);
create index if not exists idx_ace_cliente_editore on public.agente_cliente_editore (codice_cliente, codice_editore);

alter table public.agenti_pde enable row level security;
alter table public.agente_cliente_editore enable row level security;
