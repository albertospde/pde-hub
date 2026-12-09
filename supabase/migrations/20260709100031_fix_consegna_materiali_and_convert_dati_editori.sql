-- correggo il valore mal interpretato (10/09/2025 = 10 settembre, non 9 ottobre)
UPDATE calendario_giri SET consegna_materiali = '2025-09-10' WHERE id = '7ff99457-cce7-4619-a92b-2c314354f492' AND consegna_materiali = '2025-10-09';

-- converto dati_a_editori usando parsing esplicito dd/mm/yyyy
ALTER TABLE calendario_giri
  ALTER COLUMN dati_a_editori TYPE date USING to_date(NULLIF(dati_a_editori, ''), 'DD/MM/YYYY');

NOTIFY pgrst, 'reload schema';
