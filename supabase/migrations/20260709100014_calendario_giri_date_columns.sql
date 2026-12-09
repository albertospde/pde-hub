ALTER TABLE calendario_giri
  ALTER COLUMN consegna_materiali TYPE date USING NULLIF(consegna_materiali, '')::date;
-- i valori esistenti sono in formato dd/mm/yyyy, serve un parsing esplicito
