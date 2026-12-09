ALTER TABLE verifica_amazon
  ADD COLUMN IF NOT EXISTS asin text,
  ADD COLUMN IF NOT EXISTS proposta_vendor integer,
  ADD COLUMN IF NOT EXISTS filtro_reti text,
  ADD COLUMN IF NOT EXISTS preordini_vendor integer;

NOTIFY pgrst, 'reload schema';
