create table novita_fuori_lancio (
  id uuid primary key default gen_random_uuid(),
  codice_cliente text not null,
  ean text not null,
  quantita integer not null,
  sconto_occasionale numeric,
  pagamento_occasionale text,
  numero_ordine text,
  note text,
  stato text default 'da_gestire', -- 'da_gestire' | 'notificato' | 'gestito'
  lancio_id bigint references lanci_settimanali(id),
  creato_da text,
  created_at timestamptz default now(),
  gestito_at timestamptz
);

alter table novita_fuori_lancio enable row level security;
create policy "authenticated access" on novita_fuori_lancio
  for all to authenticated using (true);

create index idx_novita_fuori_lancio_ean on novita_fuori_lancio(ean);
create index idx_novita_fuori_lancio_stato on novita_fuori_lancio(stato);
