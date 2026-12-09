CREATE OR REPLACE FUNCTION cleanup_lancio_orphans(p_anno int, p_num int, p_eans text[])
RETURNS void AS $$
BEGIN
  DELETE FROM lanci_settimanali
  WHERE anno_lancio = p_anno
    AND num_lancio = p_num
    AND NOT (ean = ANY(p_eans));
END;
$$ LANGUAGE plpgsql;
