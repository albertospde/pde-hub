CREATE OR REPLACE FUNCTION cleanup_lancio_orphans(p_anno integer, p_num integer, p_eans text[])
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Non cancella righe con dati inseriti a mano (cedole_manual, pren_fine_giro_manual,
  -- pren_amazon_manual, giorno_uscita_override) o già confermate come trasmesse
  -- (trasmesso_confermato), anche se l'EAN non è più tra quelli restituiti da Messaggerie.
  DELETE FROM lanci_settimanali
  WHERE anno_lancio = p_anno
    AND num_lancio = p_num
    AND NOT (ean = ANY(p_eans))
    AND cedole_manual IS NULL
    AND pren_fine_giro_manual IS NULL
    AND pren_amazon_manual IS NULL
    AND giorno_uscita_override IS NULL
    AND trasmesso_confermato IS NOT TRUE;
END;
$$;
