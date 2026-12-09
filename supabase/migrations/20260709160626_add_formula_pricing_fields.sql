
alter table public.prev_tipi_stampa
  add column if not exists larghezza_cm numeric,
  add column if not exists altezza_cm numeric,
  add column if not exists facciate_riferimento int,
  add column if not exists costo_per_16_pagine numeric default 0;

-- backfill da colonne esistenti
update public.prev_tipi_stampa set facciate_riferimento = facciate where facciate_riferimento is null;

update public.prev_tipi_stampa
set larghezza_cm = 14, altezza_cm = 20
where nome ilike '%Trotula%';

-- costo_per_16_pagine di default = prezzo medio degli scaglioni / numero di sedicesimi del riferimento
-- (stima di partenza, modificabile a mano per ogni stampatore)
update public.prev_tipi_stampa t
set costo_per_16_pagine = round(
  (select avg(p.prezzo_unitario) from public.prev_tipi_stampa_prezzi p where p.tipo_stampa_id = t.id)
  / greatest(ceil(coalesce(t.facciate_riferimento,480)::numeric / 16), 1)
, 4)
where facciate_riferimento is not null;

alter table public.prev_preventivi add column if not exists ean text;
alter table public.prev_preventivi add column if not exists larghezza_cm numeric;
alter table public.prev_preventivi add column if not exists altezza_cm numeric;
alter table public.prev_preventivi add column if not exists facciate int;
alter table public.prev_preventivi add column if not exists colore text;
