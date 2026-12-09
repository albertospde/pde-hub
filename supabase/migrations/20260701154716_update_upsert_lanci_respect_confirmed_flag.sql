CREATE OR REPLACE FUNCTION public.upsert_lanci(payload jsonb[])
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  INSERT INTO lanci_settimanali (
    anno_lancio, num_lancio, ean, codice_editore, editore,
    titolo, autore, prezzo, prenotato_iscrizione, prenotato_trasmesso
  )
  SELECT
    (r->>'anno_lancio')::int,
    (r->>'num_lancio')::int,
    r->>'ean',
    r->>'codice_editore',
    r->>'editore',
    r->>'titolo',
    r->>'autore',
    (r->>'prezzo')::numeric,
    (r->>'prenotato_iscrizione')::int,
    (r->>'prenotato_iscrizione')::int
  FROM unnest(payload) AS r
  ON CONFLICT (anno_lancio, num_lancio, ean)
  DO UPDATE SET
    codice_editore = EXCLUDED.codice_editore,
    editore = EXCLUDED.editore,
    titolo = EXCLUDED.titolo,
    autore = EXCLUDED.autore,
    prezzo = EXCLUDED.prezzo,
    prenotato_iscrizione = EXCLUDED.prenotato_iscrizione,
    -- prenotato_trasmesso si aggiorna SOLO se non è ancora stato confermato
    -- da un caricamento reale del file Trasmesso (Meli)
    prenotato_trasmesso = CASE
      WHEN lanci_settimanali.trasmesso_confermato THEN lanci_settimanali.prenotato_trasmesso
      ELSE EXCLUDED.prenotato_trasmesso
    END;
END;
$function$;
