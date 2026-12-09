ALTER TABLE lanci_settimanali
  ADD COLUMN IF NOT EXISTS ced_integrativa_manual integer,
  ADD COLUMN IF NOT EXISTS ced_integrativa_nota text;
