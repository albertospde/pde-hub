
create extension if not exists pgcrypto;

create table if not exists public.prev_stampatori (
  id uuid primary key default gen_random_uuid(),
  ragione_sociale text not null,
  indirizzo text,
  cap text,
  citta text,
  provincia text,
  piva text,
  cf text,
  telefono text,
  email text,
  referente text,
  iban text,
  banca text,
  pagamento_condizioni text,
  note text,
  attivo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.prev_tipi_stampa (
  id uuid primary key default gen_random_uuid(),
  stampatore_id uuid not null references public.prev_stampatori(id) on delete cascade,
  nome text not null,
  formato text,
  facciate int,
  colore text,
  carta_tipo text,
  carta_grammatura numeric,
  rilegatura text,
  stampa_copertina text,
  plastificazione text,
  carta_copertina_tipo text,
  carta_copertina_grammatura numeric,
  aletta boolean default false,
  aletta_misura_mm numeric,
  dorso_mm numeric,
  iva_percent numeric default 4,
  tempi_consegna_giorni int,
  costi_accessori jsonb default '[]'::jsonb,
  note text,
  attivo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.prev_tipi_stampa_prezzi (
  id uuid primary key default gen_random_uuid(),
  tipo_stampa_id uuid not null references public.prev_tipi_stampa(id) on delete cascade,
  tiratura int not null,
  prezzo_unitario numeric not null,
  created_at timestamptz default now()
);

create table if not exists public.prev_editori (
  id uuid primary key default gen_random_uuid(),
  ragione_sociale text not null,
  indirizzo text,
  cap text,
  citta text,
  provincia text,
  piva text,
  cf text,
  telefono text,
  email text,
  referente text,
  note text,
  attivo boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.prev_preventivi (
  id uuid primary key default gen_random_uuid(),
  numero text,
  data date default current_date,
  editore_id uuid references public.prev_editori(id),
  stampatore_id uuid references public.prev_stampatori(id),
  tipo_stampa_id uuid references public.prev_tipi_stampa(id),
  nome_lavoro text,
  specifiche jsonb default '{}'::jsonb,
  tiratura int,
  prezzo_unitario numeric,
  totale_netto numeric,
  spese_accessorie numeric default 0,
  spese_spedizione numeric default 0,
  iva_percent numeric default 4,
  iva_importo numeric,
  totale_lordo numeric,
  confermato boolean default false,
  note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.prev_stampatori enable row level security;
alter table public.prev_tipi_stampa enable row level security;
alter table public.prev_tipi_stampa_prezzi enable row level security;
alter table public.prev_editori enable row level security;
alter table public.prev_preventivi enable row level security;

create policy "auth_all_prev_stampatori" on public.prev_stampatori for all to authenticated using (true) with check (true);
create policy "auth_all_prev_tipi_stampa" on public.prev_tipi_stampa for all to authenticated using (true) with check (true);
create policy "auth_all_prev_tipi_stampa_prezzi" on public.prev_tipi_stampa_prezzi for all to authenticated using (true) with check (true);
create policy "auth_all_prev_editori" on public.prev_editori for all to authenticated using (true) with check (true);
create policy "auth_all_prev_preventivi" on public.prev_preventivi for all to authenticated using (true) with check (true);

create index if not exists idx_prev_tipi_stampa_stampatore on public.prev_tipi_stampa(stampatore_id);
create index if not exists idx_prev_prezzi_tipo on public.prev_tipi_stampa_prezzi(tipo_stampa_id);
create index if not exists idx_prev_preventivi_editore on public.prev_preventivi(editore_id);
create index if not exists idx_prev_preventivi_stampatore on public.prev_preventivi(stampatore_id);
create index if not exists idx_prev_preventivi_confermato on public.prev_preventivi(confermato);
