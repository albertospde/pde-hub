ALTER TABLE calendario_giri ADD COLUMN IF NOT EXISTS anno int;
-- backfill righe già esistenti con l'anno di inizio_giro, se presente
UPDATE calendario_giri SET anno = EXTRACT(YEAR FROM inizio_giro)::int WHERE anno IS NULL AND inizio_giro IS NOT NULL;
NOTIFY pgrst, 'reload schema';
