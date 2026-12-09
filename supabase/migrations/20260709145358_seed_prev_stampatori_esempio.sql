
with dt as (
  insert into public.prev_stampatori (ragione_sociale, indirizzo, cap, citta, provincia, piva, telefono, email, iban, banca, pagamento_condizioni, note)
  values (
    'Digital Team S.r.l Unipersonale',
    'Via dei Platani, 4',
    '61032',
    'Fano',
    'PU',
    '01147800419',
    '+39 0721 825870',
    'info@digital-team.com',
    'IT58S0521624327000000041024',
    'Unicredit Banca SpA',
    'Ric. Banc. 30 gg',
    'Imballo: scatole normali. Trasporto: consegna e costi da concordare con conferma via email. Pagamento anticipato per i primi ordini di nuovi clienti.'
  )
  returning id
),
dt_tipo as (
  insert into public.prev_tipi_stampa (
    stampatore_id, nome, formato, facciate, colore, carta_tipo, carta_grammatura,
    rilegatura, stampa_copertina, plastificazione, carta_copertina_tipo, carta_copertina_grammatura,
    aletta, aletta_misura_mm, dorso_mm, iva_percent, costi_accessori, note
  )
  select id,
    'Libro B/N Brossura Filo Refe (mod. Trotula)',
    '14x20 cm (personalizzato)',
    480,
    'Bianco e Nero',
    'Uso mano avoriata spessorata',
    80,
    'Brossura Filo Refe (16)',
    'Colori (fronte e retro)',
    'Plastificazione Opaca (solo fronte)',
    'Patinata lucida',
    300,
    true, 110, 37, 4,
    '[{"label":"Certificazione FSC (logo Digital Team o cliente)","importo":80,"unita":"a commessa"},{"label":"Cellophanatura","importo":0.30,"unita":"a copia"},{"label":"Bozza digitale","importo":0,"unita":"omaggio"},{"label":"Bozza non rilegata","importo":25,"unita":"a bozza, trasporto compreso"},{"label":"Bozza rilegata","importo":45,"unita":"a bozza, trasporto compreso"}]'::jsonb,
    'Validità preventivo 30 gg. Prezzi validi con carte disponibili a magazzino.'
  from dt
  returning id
)
insert into public.prev_tipi_stampa_prezzi (tipo_stampa_id, tiratura, prezzo_unitario)
select id, t, p from dt_tipo, (values
  (250, 3.550), (300, 3.410), (350, 3.360), (400, 3.310), (450, 3.260), (500, 3.230)
) as v(t, p);

with mg as (
  insert into public.prev_stampatori (ragione_sociale, indirizzo, cap, citta, provincia, piva, telefono, email, note)
  values (
    'Mediagraf S.p.A.',
    'Viale della Navigazione Interna, 89',
    '35027',
    'Noventa Padovana',
    'PD',
    '02078290281',
    '+39 049 8991511',
    'commerciale@mediagrafspa.it',
    'Preventivi tramite portale online printbee.it. Registro Imprese REA 201481 PD.'
  )
  returning id
),
mg_tipo as (
  insert into public.prev_tipi_stampa (
    stampatore_id, nome, formato, facciate, colore, carta_tipo, carta_grammatura,
    rilegatura, stampa_copertina, plastificazione, carta_copertina_tipo, carta_copertina_grammatura,
    aletta, aletta_misura_mm, dorso_mm, iva_percent, tempi_consegna_giorni, costi_accessori, note
  )
  select id,
    'Libro B/N Brossura Fresata (mod. Trotula)',
    '14x20 cm (personalizzato)',
    480,
    'Bianco e Nero',
    'Usomano avoriata - bulk 1.8',
    80,
    'Brossura Fresata',
    'Colori (fronte retro)',
    'Plastificazione Opaca (solo fronte)',
    'Patinata lucida',
    300,
    true, 140, 36.6, 4, 6,
    '[{"label":"Prova di stampa digitale","importo":4.90,"unita":"cad"},{"label":"Controllo Files - verifica di base","importo":0,"unita":"gratis"},{"label":"Spedizione (rif. tiratura 250)","importo":43.75,"unita":"a preventivo"}]'::jsonb,
    'Preventivo valido 15 giorni. Inbound MeLi: SI.'
  from mg
  returning id
)
insert into public.prev_tipi_stampa_prezzi (tipo_stampa_id, tiratura, prezzo_unitario)
select id, 250, 2.360 from mg_tipo;
