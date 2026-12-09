
create table if not exists editori_new_entry (
  id uuid primary key default gen_random_uuid(),
  codice_editore text unique not null,
  nome_editore text not null,
  attivo boolean not null default true,
  data_ingresso_rpn date,
  created_at timestamptz not null default now()
);

create table if not exists titoli_manuali (
  id uuid primary key default gen_random_uuid(),
  ean text not null,
  titolo text not null,
  autore text,
  editore_codice text not null references editori_new_entry(codice_editore) on delete restrict,
  editore_nome text not null,
  prezzo numeric,
  n_cedola text not null,
  cedola_nome text not null,
  giro_label text,
  attivo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (ean, n_cedola)
);
create index if not exists idx_titoli_manuali_ean on titoli_manuali(ean);
create index if not exists idx_titoli_manuali_cedola on titoli_manuali(n_cedola);

create table if not exists prenotazioni_manuali (
  id uuid primary key default gen_random_uuid(),
  n_cedola text not null,
  cedola_nome text not null,
  codice_cliente text not null,
  ean text not null,
  quantita integer not null check (quantita >= 0),
  sconto_occasionale numeric,
  pagamento_occasionale text,
  numero_ordine_cliente text,
  agente_codice text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (n_cedola, codice_cliente, ean, agente_codice)
);
create index if not exists idx_pren_man_cedola on prenotazioni_manuali(n_cedola);
create index if not exists idx_pren_man_ean on prenotazioni_manuali(ean);
create index if not exists idx_pren_man_agente on prenotazioni_manuali(agente_codice);

alter table editori_new_entry enable row level security;
alter table titoli_manuali enable row level security;
alter table prenotazioni_manuali enable row level security;

create policy "read_editori_new_entry" on editori_new_entry for select to authenticated using (true);
create policy "read_titoli_manuali" on titoli_manuali for select to authenticated using (true);
create policy "read_prenotazioni_manuali" on prenotazioni_manuali for select to authenticated using (true);
create policy "write_prenotazioni_manuali" on prenotazioni_manuali for all to authenticated using (true) with check (true);

comment on table editori_new_entry is 'Editori in ingresso nel perimetro PDE dal 2027, non ancora visibili su RPN';
comment on table titoli_manuali is 'EAN inseriti manualmente per editori new entry, agganciati a cedole RPN reali (stesso n_cedola/cedola_nome)';
comment on table prenotazioni_manuali is 'Prenotazioni raccolte dagli agenti per EAN di editori new entry, non scritte su RPN';
