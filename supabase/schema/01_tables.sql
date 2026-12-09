create table public.agente_cliente_editore (
  id bigint generated always as identity not null,
  agente_codice text not null,
  codice_cliente text not null,
  codice_editore text not null,
  constraint agente_cliente_editore_unique UNIQUE (agente_codice, codice_cliente, codice_editore),
  constraint agente_cliente_editore_pkey PRIMARY KEY (id)
);
alter table public.agente_cliente_editore enable row level security;

create table public.agente_cliente_editore_staging (
  id bigint default nextval('agente_cliente_editore_staging_id_seq'::regclass) not null,
  sessione uuid not null,
  agente_codice text not null,
  codice_cliente text not null,
  codice_editore text not null,
  created_at timestamp with time zone default now() not null,
  constraint agente_cliente_editore_staging_pkey PRIMARY KEY (id)
);
alter table public.agente_cliente_editore_staging enable row level security;

create table public.agenti_pde (
  id integer not null,
  rpn_username text not null,
  email text,
  nome text,
  cognome text,
  codice_agente text,
  ruolo text,
  attivo boolean default true,
  codice_operativo text,
  puo_usare_meli_condivisa boolean default false not null,
  constraint agenti_pde_pkey PRIMARY KEY (id)
);
alter table public.agenti_pde enable row level security;

create table public.alias_editori (
  alias text not null,
  editore_nome text not null,
  created_at timestamp with time zone default now() not null,
  constraint alias_editori_pkey PRIMARY KEY (alias)
);
alter table public.alias_editori enable row level security;

create table public.anagrafiche_clienti (
  codice_cliente text not null,
  rpn_id integer,
  ragione_sociale text,
  indirizzo text,
  cap text,
  citta text,
  provincia text,
  regione text,
  partita_iva text,
  gruppo_codice text,
  gruppo_desc text,
  stato text,
  motivo text,
  agenti text[] default '{}'::text[] not null,
  agenti_codici text[] default '{}'::text[] not null,
  synced_at timestamp with time zone default now() not null,
  constraint anagrafiche_clienti_pkey PRIMARY KEY (codice_cliente)
);
alter table public.anagrafiche_clienti enable row level security;

create table public.anagrafiche_clienti_sync_log (
  id bigint default nextval('anagrafiche_clienti_sync_log_id_seq'::regclass) not null,
  started_at timestamp with time zone default now() not null,
  finished_at timestamp with time zone,
  esito text,
  n_clienti integer,
  n_rimossi integer,
  errore text,
  origine text,
  constraint anagrafiche_clienti_sync_log_pkey PRIMARY KEY (id)
);
alter table public.anagrafiche_clienti_sync_log enable row level security;

create table public.app_secrets (
  name text not null,
  value text not null,
  constraint app_secrets_pkey PRIMARY KEY (name)
);
alter table public.app_secrets enable row level security;

create table public.calendario_giri (
  id uuid default gen_random_uuid() not null,
  giro integer,
  mese_uscita text,
  consegna_materiali date,
  riunioni text,
  inizio_giro date,
  fine_giro date,
  dati_a_editori date,
  ordine integer default 0,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  anno integer,
  constraint calendario_lanci_pkey PRIMARY KEY (id)
);
alter table public.calendario_giri enable row level security;

create table public.calendario_lanci (
  id uuid default gen_random_uuid() not null,
  numero_lancio numeric not null,
  anno integer not null,
  data_iscrizione date not null,
  note text,
  created_at timestamp with time zone default now() not null,
  constraint calendario_lanci_numero_lancio_anno_key UNIQUE (numero_lancio, anno),
  constraint calendario_lanci_pkey1 PRIMARY KEY (id)
);
alter table public.calendario_lanci enable row level security;

create table public.calendario_lanci_file (
  id uuid default gen_random_uuid() not null,
  nome text not null,
  storage_path text not null,
  caricato_il timestamp with time zone default now() not null,
  constraint calendario_lanci_file_pkey PRIMARY KEY (id)
);
alter table public.calendario_lanci_file enable row level security;

create table public.canali (
  id integer default nextval('canali_id_seq'::regclass) not null,
  codice text not null,
  nome text not null,
  gruppo text,
  constraint canali_codice_key UNIQUE (codice),
  constraint canali_pkey PRIMARY KEY (id)
);
alter table public.canali enable row level security;

create table public.clienti (
  codice_cliente text not null,
  ragione_sociale text,
  regione text,
  constraint clienti_pkey PRIMARY KEY (codice_cliente)
);
alter table public.clienti enable row level security;

create table public.comuni_italiani (
  codice_istat text not null,
  nome text not null,
  nomi_norm text[] not null,
  sigla text not null,
  provincia text not null,
  regione text,
  cap text[] default '{}'::text[] not null,
  constraint comuni_italiani_pkey PRIMARY KEY (codice_istat)
);
alter table public.comuni_italiani enable row level security;
comment on table public.comuni_italiani is 'Elenco ISTAT comuni (fonte matteocontrini/comuni-json) per ricavare la provincia da città/CAP — usato da Ordini Urgenti in BookUp';

create table public.condizioni_librai_campioni_cache (
  editore_nome text not null,
  codice_editore text,
  ean text,
  checked_at timestamp with time zone default now() not null,
  account text,
  constraint condizioni_librai_campioni_cache_pkey PRIMARY KEY (editore_nome)
);
alter table public.condizioni_librai_campioni_cache enable row level security;

create table public.condizioni_richieste (
  id bigint generated always as identity not null,
  created_at timestamp with time zone default now() not null,
  tipo_richiesta text,
  data_decorrenza date,
  clienti jsonb,
  editori jsonb,
  utente_email text,
  constraint condizioni_richieste_pkey PRIMARY KEY (id)
);
alter table public.condizioni_richieste enable row level security;

create table public.diretti_editore (
  id uuid default gen_random_uuid() not null,
  agente text not null,
  ean text not null,
  titolo text not null,
  editore_cod text,
  editore_nome text,
  editore_email text,
  quantita integer not null,
  sconto text,
  pagamento text,
  oda text,
  data_richiesta date not null,
  motivo text not null,
  inviato boolean default false not null,
  data_invio timestamp with time zone,
  inviato_da text,
  created_at timestamp with time zone default now(),
  cod_meli text,
  nome_libreria text,
  indirizzo text,
  cap text,
  citta text,
  provincia text,
  constraint diretti_editore_pkey PRIMARY KEY (id)
);
alter table public.diretti_editore enable row level security;

create table public.editore_promozione (
  id bigint default nextval('editore_promozione_id_seq'::regclass) not null,
  editore_gfk text not null,
  promo_2026 text not null,
  promo_2025 text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  constraint editore_promozione_editore_gfk_key UNIQUE (editore_gfk),
  constraint editore_promozione_pkey PRIMARY KEY (id)
);
alter table public.editore_promozione enable row level security;

create table public.editori (
  id integer default nextval('editori_id_seq'::regclass) not null,
  codice text not null,
  nome text not null,
  ranking numeric,
  account text,
  promozione text,
  constraint editori_codice_nome_key UNIQUE (codice, nome),
  constraint editori_pkey PRIMARY KEY (id)
);
alter table public.editori enable row level security;

create table public.editori_new_entry (
  id uuid default gen_random_uuid() not null,
  codice_editore text not null,
  nome_editore text not null,
  attivo boolean default true not null,
  data_ingresso_rpn date,
  created_at timestamp with time zone default now() not null,
  constraint editori_new_entry_codice_editore_key UNIQUE (codice_editore),
  constraint editori_new_entry_pkey PRIMARY KEY (id)
);
alter table public.editori_new_entry enable row level security;
comment on table public.editori_new_entry is 'Editori in ingresso nel perimetro PDE dal 2027, non ancora visibili su RPN';

create table public.fatturato_lanci_mensile (
  id bigint default nextval('fatturato_lanci_mensile_id_seq'::regclass) not null,
  anno integer not null,
  mese integer not null,
  fatturato numeric(12,2) default 0,
  constraint fatturato_lanci_mensile_anno_mese_key UNIQUE (anno, mese),
  constraint fatturato_lanci_mensile_pkey PRIMARY KEY (id),
  constraint fatturato_lanci_mensile_mese_check CHECK (((mese >= 1) AND (mese <= 12)))
);
alter table public.fatturato_lanci_mensile enable row level security;

create table public.giri (
  id integer default nextval('giri_id_seq'::regclass) not null,
  numero integer not null,
  anno integer not null,
  label text not null,
  sub_giro text,
  attivo boolean default true,
  constraint giri_numero_anno_sub_giro_key UNIQUE (numero, anno, sub_giro),
  constraint giri_pkey PRIMARY KEY (id)
);
alter table public.giri enable row level security;

create table public.giro_cedola_stato (
  tipo text not null,
  chiave text not null,
  chiuso boolean default false not null,
  updated_at timestamp with time zone default now() not null,
  constraint giro_cedola_stato_pkey PRIMARY KEY (tipo, chiave),
  constraint giro_cedola_stato_tipo_check CHECK ((tipo = ANY (ARRAY['giro'::text, 'extra'::text])))
);
alter table public.giro_cedola_stato enable row level security;

create table public.gruppi_clienti (
  id integer default nextval('gruppi_clienti_id_seq'::regclass) not null,
  codice_gruppo integer not null,
  nome_raggruppamento text,
  gruppo_cliente text,
  categoria text,
  canale_codice text,
  constraint gruppi_clienti_codice_gruppo_gruppo_cliente_key UNIQUE (codice_gruppo, gruppo_cliente),
  constraint gruppi_clienti_pkey PRIMARY KEY (id)
);
alter table public.gruppi_clienti enable row level security;

create table public.incontri_editori (
  id bigint generated by default as identity not null,
  persone text not null,
  editore text,
  data_incontro text,
  luogo text,
  note_motivo text,
  constraint incontri_data_editore_unique UNIQUE (data_incontro, editore),
  constraint incontri_editori_pkey PRIMARY KEY (id)
);
alter table public.incontri_editori enable row level security;

create table public.lanci_settimanali (
  id bigint default nextval('lanci_settimanali_id_seq'::regclass) not null,
  anno_lancio integer not null,
  num_lancio integer not null,
  ean text not null,
  codice_editore text,
  editore text,
  titolo text,
  autore text,
  prezzo numeric(10,2) default 0,
  prenotato_iscrizione integer default 0,
  prenotato_trasmesso integer,
  giorno_uscita_override text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  cedole_manual text,
  pren_fine_giro_manual integer,
  pren_amazon_manual integer,
  trasmesso_confermato boolean default false not null,
  ced_integrativa_manual integer,
  ced_integrativa_nota text,
  constraint lanci_settimanali_anno_lancio_num_lancio_ean_key UNIQUE (anno_lancio, num_lancio, ean),
  constraint lanci_settimanali_pkey PRIMARY KEY (id)
);
alter table public.lanci_settimanali enable row level security;

create table public.livelli_servizio (
  id integer default nextval('livelli_servizio_id_seq'::regclass) not null,
  sigla text not null,
  provincia text not null,
  regione text,
  giorni_capoluogo integer,
  giorni_provincia integer,
  note text,
  constraint livelli_servizio_sigla_key UNIQUE (sigla),
  constraint livelli_servizio_pkey PRIMARY KEY (id)
);
alter table public.livelli_servizio enable row level security;

create table public.mail_templates (
  key text not null,
  oggetto text,
  corpo text,
  updated_at timestamp with time zone default now(),
  constraint mail_templates_pkey PRIMARY KEY (key)
);
alter table public.mail_templates enable row level security;

create table public.materiali_download_log (
  id bigint generated always as identity not null,
  materiale_id uuid,
  user_id uuid default auth.uid() not null,
  user_email text default (auth.jwt() ->> 'email'::text),
  scaricato_il timestamp with time zone default now() not null,
  constraint materiali_download_log_pkey PRIMARY KEY (id),
  constraint materiali_download_log_materiale_id_fkey FOREIGN KEY (materiale_id) REFERENCES materiali_pdf(id) ON DELETE CASCADE
);
alter table public.materiali_download_log enable row level security;

create table public.materiali_pdf (
  id uuid default gen_random_uuid() not null,
  cartella text default 'Generale'::text not null,
  ranking numeric not null,
  editore text not null,
  codice_editore text,
  nome_file text not null,
  storage_path text not null,
  dimensione bigint,
  caricato_da uuid default auth.uid(),
  caricato_il timestamp with time zone default now() not null,
  constraint materiali_pdf_cartella_ranking_editore_key UNIQUE (cartella, ranking, editore),
  constraint materiali_pdf_storage_path_key UNIQUE (storage_path),
  constraint materiali_pdf_pkey PRIMARY KEY (id)
);
alter table public.materiali_pdf enable row level security;

create table public.meli_credentials (
  user_id uuid not null,
  meli_username text,
  cookie_header text,
  updated_at timestamp with time zone default now() not null,
  access_token text,
  refresh_token text,
  expires_at timestamp with time zone,
  meli_password text,
  constraint meli_credentials_pkey PRIMARY KEY (user_id),
  constraint meli_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
alter table public.meli_credentials enable row level security;

create table public.meli_shared_credentials (
  id text not null,
  username text not null,
  password text not null,
  access_token text,
  refresh_token text,
  expires_at timestamp with time zone,
  updated_at timestamp with time zone default now() not null,
  constraint meli_shared_credentials_pkey PRIMARY KEY (id)
);
alter table public.meli_shared_credentials enable row level security;

create table public.note_credito (
  id uuid default gen_random_uuid() not null,
  cod_cliente text not null,
  nota text,
  creato_da text,
  data_inserimento timestamp with time zone default now(),
  esportato boolean default false,
  data_export timestamp with time zone,
  editori jsonb default '[]'::jsonb,
  constraint note_credito_pkey PRIMARY KEY (id)
);
alter table public.note_credito enable row level security;

create table public.novita_fuori_lancio (
  id uuid default gen_random_uuid() not null,
  codice_cliente text not null,
  ean text not null,
  quantita integer not null,
  sconto_occasionale numeric,
  pagamento_occasionale text,
  numero_ordine text,
  note text,
  stato text default 'da_gestire'::text,
  lancio_id bigint,
  creato_da text,
  created_at timestamp with time zone default now(),
  gestito_at timestamp with time zone,
  data_consegna_desiderata date,
  titolo text,
  autore text,
  editore text,
  prezzo numeric(10,2),
  constraint novita_fuori_lancio_pkey PRIMARY KEY (id),
  constraint novita_fuori_lancio_lancio_id_fkey FOREIGN KEY (lancio_id) REFERENCES lanci_settimanali(id) ON DELETE SET NULL
);
alter table public.novita_fuori_lancio enable row level security;

create table public.ordini_sospesi (
  id uuid default gen_random_uuid() not null,
  creato_da text not null,
  data_creazione timestamp with time zone default now(),
  nota text,
  destinatari jsonb not null,
  trasferito boolean default false,
  data_trasferimento timestamp with time zone,
  trasferito_da text,
  turno_trasferimento text,
  constraint ordini_sospesi_pkey PRIMARY KEY (id)
);
alter table public.ordini_sospesi enable row level security;

create table public.ordini_urgenti (
  id uuid default gen_random_uuid() not null,
  agente text not null,
  turno text not null,
  data_richiesta timestamp with time zone default now(),
  destinatari jsonb not null,
  esportato boolean default false,
  turno_esportazione text,
  data_esportazione timestamp with time zone,
  esportato_da text,
  aggiornato_il timestamp with time zone,
  da_sospeso uuid,
  data_invio date,
  constraint ordini_urgenti_pkey PRIMARY KEY (id)
);
alter table public.ordini_urgenti enable row level security;

create table public.prenotato (
  id integer default nextval('prenotato_id_seq'::regclass) not null,
  titolo_id integer,
  canale_id integer,
  quantita integer default 0,
  importato_at timestamp with time zone default now(),
  constraint prenotato_titolo_id_canale_id_key UNIQUE (titolo_id, canale_id),
  constraint prenotato_pkey PRIMARY KEY (id),
  constraint prenotato_canale_id_fkey FOREIGN KEY (canale_id) REFERENCES canali(id),
  constraint prenotato_titolo_id_fkey FOREIGN KEY (titolo_id) REFERENCES titoli(id) ON DELETE CASCADE
);
alter table public.prenotato enable row level security;

create table public.prenotato_clienti (
  id integer default nextval('prenotato_clienti_id_seq'::regclass) not null,
  codice_cliente text not null,
  nome_cliente text,
  canale_id integer,
  quantita integer default 0,
  importato_at timestamp with time zone default now(),
  titolo_id integer,
  sconto_occasionale numeric(5,2) default NULL::numeric,
  pagamento_occasionale text,
  num_ordine_cliente text,
  constraint prenotato_clienti_unique UNIQUE (codice_cliente, canale_id, titolo_id),
  constraint prenotato_clienti_pkey PRIMARY KEY (id),
  constraint prenotato_clienti_canale_id_fkey FOREIGN KEY (canale_id) REFERENCES canali(id),
  constraint prenotato_clienti_titolo_id_fkey FOREIGN KEY (titolo_id) REFERENCES titoli(id) ON DELETE CASCADE
);
alter table public.prenotato_clienti enable row level security;

create table public.prenotazioni_manuali (
  id uuid default gen_random_uuid() not null,
  n_cedola text not null,
  cedola_nome text not null,
  codice_cliente text not null,
  ean text not null,
  quantita integer not null,
  sconto_occasionale numeric,
  pagamento_occasionale text,
  numero_ordine_cliente text,
  agente_codice text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  constraint prenotazioni_manuali_n_cedola_codice_cliente_ean_agente_cod_key UNIQUE (n_cedola, codice_cliente, ean, agente_codice),
  constraint prenotazioni_manuali_pkey PRIMARY KEY (id),
  constraint prenotazioni_manuali_quantita_check CHECK ((quantita >= 0))
);
alter table public.prenotazioni_manuali enable row level security;
comment on table public.prenotazioni_manuali is 'Prenotazioni raccolte dagli agenti per EAN di editori new entry, non scritte su RPN';

create table public.presenze (
  id bigint generated by default as identity not null,
  week_key text not null,
  persona text,
  day_idx integer,
  tipo text,
  nota text,
  constraint presenze_week_persona_day_unique UNIQUE (week_key, persona, day_idx),
  constraint presenze_pkey PRIMARY KEY (id)
);
alter table public.presenze enable row level security;

create table public.prev_editori (
  id uuid default gen_random_uuid() not null,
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
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  constraint prev_editori_pkey PRIMARY KEY (id)
);
alter table public.prev_editori enable row level security;

create table public.prev_preventivi (
  id uuid default gen_random_uuid() not null,
  numero text,
  data date default CURRENT_DATE,
  editore_id uuid,
  stampatore_id uuid,
  tipo_stampa_id uuid,
  nome_lavoro text,
  specifiche jsonb default '{}'::jsonb,
  tiratura integer,
  prezzo_unitario numeric,
  totale_netto numeric,
  spese_accessorie numeric default 0,
  spese_spedizione numeric default 0,
  iva_percent numeric default 4,
  iva_importo numeric,
  totale_lordo numeric,
  confermato boolean default false,
  note text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  ean text,
  larghezza_cm numeric,
  altezza_cm numeric,
  facciate integer,
  colore text,
  constraint prev_preventivi_pkey PRIMARY KEY (id),
  constraint prev_preventivi_editore_id_fkey FOREIGN KEY (editore_id) REFERENCES prev_editori(id),
  constraint prev_preventivi_stampatore_id_fkey FOREIGN KEY (stampatore_id) REFERENCES prev_stampatori(id),
  constraint prev_preventivi_tipo_stampa_id_fkey FOREIGN KEY (tipo_stampa_id) REFERENCES prev_tipi_stampa(id)
);
alter table public.prev_preventivi enable row level security;

create table public.prev_stampatori (
  id uuid default gen_random_uuid() not null,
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
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  constraint prev_stampatori_pkey PRIMARY KEY (id)
);
alter table public.prev_stampatori enable row level security;

create table public.prev_tipi_stampa (
  id uuid default gen_random_uuid() not null,
  stampatore_id uuid not null,
  nome text not null,
  formato text,
  facciate integer,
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
  tempi_consegna_giorni integer,
  costi_accessori jsonb default '[]'::jsonb,
  note text,
  attivo boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  larghezza_cm numeric,
  altezza_cm numeric,
  facciate_riferimento integer,
  costo_per_16_pagine numeric default 0,
  constraint prev_tipi_stampa_pkey PRIMARY KEY (id),
  constraint prev_tipi_stampa_stampatore_id_fkey FOREIGN KEY (stampatore_id) REFERENCES prev_stampatori(id) ON DELETE CASCADE
);
alter table public.prev_tipi_stampa enable row level security;

create table public.prev_tipi_stampa_prezzi (
  id uuid default gen_random_uuid() not null,
  tipo_stampa_id uuid not null,
  tiratura integer not null,
  prezzo_unitario numeric not null,
  created_at timestamp with time zone default now(),
  constraint prev_tipi_stampa_prezzi_pkey PRIMARY KEY (id),
  constraint prev_tipi_stampa_prezzi_tipo_stampa_id_fkey FOREIGN KEY (tipo_stampa_id) REFERENCES prev_tipi_stampa(id) ON DELETE CASCADE
);
alter table public.prev_tipi_stampa_prezzi enable row level security;

create table public.qdm_generi (
  id bigint default nextval('qdm_generi_id_seq'::regclass) not null,
  week_key text not null,
  tipo text not null,
  genre_id text,
  genre text not null,
  value_26 numeric,
  value_pct_26 numeric,
  units_26 numeric,
  pm_26 numeric,
  value_25 numeric,
  value_pct_25 numeric,
  units_25 numeric,
  pm_25 numeric,
  delta_value numeric,
  delta_units numeric,
  constraint qdm_generi_week_key_tipo_genre_key UNIQUE (week_key, tipo, genre),
  constraint qdm_generi_pkey PRIMARY KEY (id),
  constraint qdm_generi_week_key_fkey FOREIGN KEY (week_key) REFERENCES qdm_settimane(week_key) ON DELETE CASCADE
);
alter table public.qdm_generi enable row level security;

create table public.qdm_recap (
  id bigint default nextval('qdm_recap_id_seq'::regclass) not null,
  week_key text not null,
  promozione text not null,
  value_26 numeric,
  units_26 numeric,
  pm_26 numeric,
  qdm_value_26 numeric,
  qdm_units_26 numeric,
  value_25p numeric,
  units_25p numeric,
  pm_25p numeric,
  qdm_value_25p numeric,
  qdm_units_25p numeric,
  value_25q numeric,
  units_25q numeric,
  pm_25q numeric,
  qdm_value_25q numeric,
  qdm_units_25q numeric,
  constraint qdm_recap_week_key_promozione_key UNIQUE (week_key, promozione),
  constraint qdm_recap_pkey PRIMARY KEY (id),
  constraint qdm_recap_week_key_fkey FOREIGN KEY (week_key) REFERENCES qdm_settimane(week_key) ON DELETE CASCADE
);
alter table public.qdm_recap enable row level security;

create table public.qdm_settimane (
  id bigint default nextval('qdm_settimane_id_seq'::regclass) not null,
  week_key text not null,
  anno integer not null,
  cw_from integer,
  cw_to integer,
  uploaded_at timestamp with time zone default now(),
  constraint qdm_settimane_week_key_key UNIQUE (week_key),
  constraint qdm_settimane_pkey PRIMARY KEY (id)
);
alter table public.qdm_settimane enable row level security;

create table public.qdm_top20 (
  id bigint default nextval('qdm_top20_id_seq'::regclass) not null,
  week_key text not null,
  tipo text not null,
  rank_pos integer,
  title text,
  author text,
  publisher text,
  promozione text,
  ean text,
  cover_price numeric,
  genre text,
  value numeric,
  value_pct numeric,
  units integer,
  units_pct numeric,
  pm numeric,
  constraint qdm_top20_week_key_tipo_rank_pos_key UNIQUE (week_key, tipo, rank_pos),
  constraint qdm_top20_pkey PRIMARY KEY (id),
  constraint qdm_top20_week_key_fkey FOREIGN KEY (week_key) REFERENCES qdm_settimane(week_key) ON DELETE CASCADE
);
alter table public.qdm_top20 enable row level security;

create table public.ranking_editori (
  id integer default nextval('ranking_editori_id_seq'::regclass) not null,
  codice_editore text,
  editore_nome text not null,
  ranking numeric not null,
  promozione text,
  account_editore text,
  cedola text,
  stato_rpn text default 'attivo'::text not null,
  data_ingresso_rpn date,
  note text,
  updated_at timestamp with time zone default now() not null,
  attivo boolean default true not null,
  data_uscita date,
  constraint ranking_editori_codice_editore_editore_nome_key UNIQUE (codice_editore, editore_nome),
  constraint ranking_editori_pkey PRIMARY KEY (id),
  constraint ranking_editori_stato_rpn_check CHECK ((stato_rpn = ANY (ARRAY['attivo'::text, 'in_arrivo'::text])))
);
alter table public.ranking_editori enable row level security;

create table public.rifornimento_accounts (
  id text not null,
  display_name text not null,
  username text not null,
  password text not null,
  updated_at timestamp with time zone default now() not null,
  updated_by uuid,
  constraint rifornimento_accounts_pkey PRIMARY KEY (id),
  constraint rifornimento_accounts_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id)
);
alter table public.rifornimento_accounts enable row level security;

create table public.rifornimento_editore_routing (
  editore text not null,
  account text not null,
  status text default 'resolved'::text not null,
  updated_at timestamp with time zone default now() not null,
  constraint rifornimento_editore_routing_pkey PRIMARY KEY (editore)
);
alter table public.rifornimento_editore_routing enable row level security;

create table public.rifornimento_trasmessi (
  id bigint generated always as identity not null,
  ean text not null,
  cliente_code text not null,
  cedola_nome text,
  giro_nome text,
  qta integer,
  data_trasmissione timestamp with time zone default now() not null,
  utente text,
  constraint rifornimento_trasmessi_pkey PRIMARY KEY (id)
);
alter table public.rifornimento_trasmessi enable row level security;

create table public.rpn_cedole_sync (
  n_cedola text not null,
  rpn_cedola_id integer,
  rpn_giro_id integer,
  rpn_stato text,
  data_inizio date,
  data_fine date,
  titoli_gm integer,
  titoli_rpn integer,
  mancanti jsonb default '[]'::jsonb not null,
  ultimo_esito jsonb,
  ultimo_sync timestamp with time zone,
  ultimo_utente uuid,
  retry_auto boolean default true not null,
  created_at timestamp with time zone default now() not null,
  constraint rpn_cedole_sync_pkey PRIMARY KEY (n_cedola)
);
alter table public.rpn_cedole_sync enable row level security;

create table public.rpn_credentials (
  user_id uuid not null,
  rpn_username text,
  access_token text,
  refresh_token text,
  expires_at timestamp with time zone,
  updated_at timestamp with time zone default now(),
  role text,
  rpn_password text,
  refreshing_until timestamp with time zone,
  login_backoff_until timestamp with time zone,
  constraint rpn_credentials_pkey PRIMARY KEY (user_id),
  constraint rpn_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);
alter table public.rpn_credentials enable row level security;

create table public.spalmatura_obiettivo (
  id integer default nextval('spalmatura_obiettivo_id_seq'::regclass) not null,
  editore_nome text not null,
  formato text not null,
  canale_codice text not null,
  percentuale numeric(6,4) default 0,
  constraint spalmatura_obiettivo_editore_nome_formato_canale_codice_key UNIQUE (editore_nome, formato, canale_codice),
  constraint spalmatura_obiettivo_pkey PRIMARY KEY (id)
);
alter table public.spalmatura_obiettivo enable row level security;

create table public.terne_sync_log (
  id bigint default nextval('terne_sync_log_id_seq'::regclass) not null,
  sessione uuid,
  user_id uuid,
  origine text,
  file_nome text,
  esito text default 'in_corso'::text not null,
  righe_rpn integer,
  righe_prima integer,
  aggiunte integer default 0,
  rimosse integer default 0,
  righe_dopo integer,
  errore text,
  started_at timestamp with time zone default now() not null,
  finished_at timestamp with time zone,
  constraint terne_sync_log_sessione_key UNIQUE (sessione),
  constraint terne_sync_log_pkey PRIMARY KEY (id)
);
alter table public.terne_sync_log enable row level security;

create table public.titoli (
  id integer default nextval('titoli_id_seq'::regclass) not null,
  giro_id integer,
  editore_id integer,
  ean text not null,
  titolo text not null,
  autore text,
  codice_editore text,
  editore_nome text,
  prezzo numeric(8,2),
  uscita text,
  formato text,
  eta text,
  n_cedola text,
  ranking_editore numeric,
  ranking_titolo integer,
  obiettivo_assegnato integer default 0,
  obiettivo_raggiunto integer default 0,
  il_triangolo boolean default false,
  top_100 boolean default false,
  is_riproposta boolean default false,
  note_comunicazione text,
  note text,
  account_editore text,
  promozione text,
  ean_gemello_1 text,
  titolo_gemello_1 text,
  ean_gemello_2 text,
  titolo_gemello_2 text,
  ean_gemello_3 text,
  titolo_gemello_3 text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  giro_label text,
  posizione integer,
  constraint titoli_ean_giro_unique UNIQUE (ean, giro_id),
  constraint titoli_pkey PRIMARY KEY (id),
  constraint titoli_editore_id_fkey FOREIGN KEY (editore_id) REFERENCES editori(id),
  constraint titoli_giro_id_fkey FOREIGN KEY (giro_id) REFERENCES giri(id) ON DELETE CASCADE
);
alter table public.titoli enable row level security;

create table public.titoli_manuali (
  id uuid default gen_random_uuid() not null,
  ean text not null,
  titolo text not null,
  autore text,
  editore_codice text not null,
  editore_nome text not null,
  prezzo numeric,
  n_cedola text not null,
  cedola_nome text not null,
  giro_label text,
  attivo boolean default true not null,
  created_at timestamp with time zone default now() not null,
  constraint titoli_manuali_ean_n_cedola_key UNIQUE (ean, n_cedola),
  constraint titoli_manuali_pkey PRIMARY KEY (id),
  constraint titoli_manuali_editore_codice_fkey FOREIGN KEY (editore_codice) REFERENCES editori_new_entry(codice_editore) ON DELETE RESTRICT
);
alter table public.titoli_manuali enable row level security;
comment on table public.titoli_manuali is 'EAN inseriti manualmente per editori new entry, agganciati a cedole RPN reali (stesso n_cedola/cedola_nome)';

create table public.titoli_novita (
  ean text not null,
  titolo text,
  autore text,
  editore text,
  prezzo numeric(10,2) default 0,
  num_lancio integer,
  copie_lanciate integer default 0,
  valore_lancio numeric(12,2) default 0,
  data_messa_in_vendita date,
  manuale boolean default false,
  created_at timestamp with time zone default now(),
  stato_vendita text,
  risposta_editore text,
  constraint titoli_novita_pkey PRIMARY KEY (ean)
);
alter table public.titoli_novita enable row level security;

create table public.trasferte (
  id bigint generated by default as identity not null,
  persone text not null,
  destinazione text,
  dal_data text,
  al_data text,
  motivo text,
  pernottamento text,
  cena_ospite text,
  constraint trasferte_persone_dal_unique UNIQUE (persone, dal_data),
  constraint trasferte_pkey PRIMARY KEY (id)
);
alter table public.trasferte enable row level security;

create table public.trasm_titoli_esclusi (
  ean text not null,
  cedola_nome text not null,
  updated_at timestamp with time zone default now(),
  constraint trasm_titoli_esclusi_pkey PRIMARY KEY (ean, cedola_nome)
);
alter table public.trasm_titoli_esclusi enable row level security;

create table public.trasm_titoli_log (
  id bigint generated always as identity not null,
  ean text not null,
  cedola_nome text not null,
  lancio numeric not null,
  data_trasmissione timestamp with time zone default now() not null,
  utente text,
  constraint trasm_titoli_log_pkey PRIMARY KEY (id)
);
alter table public.trasm_titoli_log enable row level security;

create table public.user_profiles (
  id uuid not null,
  ruolo text default 'agente'::text not null,
  nome text,
  account_editore text,
  constraint user_profiles_pkey PRIMARY KEY (id),
  constraint user_profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);
alter table public.user_profiles enable row level security;

create table public.verifica_amazon (
  id bigint generated always as identity not null,
  anno_lancio integer not null,
  num_lancio integer not null,
  ean text not null,
  proposta_amaz integer,
  proposta_pde integer,
  copie integer,
  evaso integer,
  inevaso integer,
  note text,
  preorder integer,
  richiesta_rifornimento boolean default false not null,
  rottura_stock boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  prenotato integer,
  impegnato integer,
  asin text,
  proposta_vendor integer,
  filtro_reti text,
  preordini_vendor integer,
  constraint verifica_amazon_anno_lancio_num_lancio_ean_key UNIQUE (anno_lancio, num_lancio, ean),
  constraint verifica_amazon_pkey PRIMARY KEY (id)
);
alter table public.verifica_amazon enable row level security;
