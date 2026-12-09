CREATE OR REPLACE FUNCTION public.upsert_titoli(payload jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO titoli (
    giro_id, ean, titolo, autore, codice_editore, editore_nome,
    prezzo, uscita, formato, eta, n_cedola, giro_label, ranking_editore, ranking_titolo,
    posizione,
    obiettivo_assegnato, il_triangolo, top_100, account_editore, promozione,
    note_comunicazione, note, ean_gemello_1, titolo_gemello_1,
    ean_gemello_2, titolo_gemello_2, ean_gemello_3, titolo_gemello_3
  )
  SELECT
    (r->>'giro_id')::int, r->>'ean', r->>'titolo', r->>'autore',
    r->>'codice_editore', r->>'editore_nome', (r->>'prezzo')::numeric,
    r->>'uscita', r->>'formato', r->>'eta', r->>'n_cedola', r->>'giro_label',
    (r->>'ranking_editore')::numeric, (r->>'ranking_titolo')::int,
    (r->>'posizione')::int,
    (r->>'obiettivo_assegnato')::int, (r->>'il_triangolo')::boolean,
    (r->>'top_100')::boolean, r->>'account_editore', r->>'promozione',
    r->>'note_comunicazione', r->>'note', r->>'ean_gemello_1',
    r->>'titolo_gemello_1', r->>'ean_gemello_2', r->>'titolo_gemello_2',
    r->>'ean_gemello_3', r->>'titolo_gemello_3'
  FROM jsonb_array_elements(payload) r
  ON CONFLICT (ean, giro_id) DO UPDATE SET
    titolo = EXCLUDED.titolo, autore = EXCLUDED.autore,
    codice_editore = EXCLUDED.codice_editore,
    prezzo = EXCLUDED.prezzo, uscita = EXCLUDED.uscita,
    formato = EXCLUDED.formato, ranking_editore = EXCLUDED.ranking_editore,
    ranking_titolo = EXCLUDED.ranking_titolo, n_cedola = EXCLUDED.n_cedola,
    giro_label = EXCLUDED.giro_label,
    posizione = COALESCE(titoli.posizione, EXCLUDED.posizione),
    obiettivo_assegnato = EXCLUDED.obiettivo_assegnato,
    il_triangolo = EXCLUDED.il_triangolo, top_100 = EXCLUDED.top_100,
    account_editore = EXCLUDED.account_editore, promozione = EXCLUDED.promozione,
    note = EXCLUDED.note, note_comunicazione = EXCLUDED.note_comunicazione,
    ean_gemello_1 = EXCLUDED.ean_gemello_1, titolo_gemello_1 = EXCLUDED.titolo_gemello_1,
    ean_gemello_2 = EXCLUDED.ean_gemello_2, titolo_gemello_2 = EXCLUDED.titolo_gemello_2,
    ean_gemello_3 = EXCLUDED.ean_gemello_3, titolo_gemello_3 = EXCLUDED.titolo_gemello_3,
    updated_at = now();
END;
$function$;
