ALTER TABLE lanci_settimanali
  ADD COLUMN IF NOT EXISTS trasmesso_confermato boolean NOT NULL DEFAULT false;

-- Le righe che hanno già un prenotato_trasmesso valorizzato le marchiamo come confermate,
-- per non sovrascriverle alla prossima ricarica del file Lancio
UPDATE lanci_settimanali
SET trasmesso_confermato = true
WHERE prenotato_trasmesso IS NOT NULL;
