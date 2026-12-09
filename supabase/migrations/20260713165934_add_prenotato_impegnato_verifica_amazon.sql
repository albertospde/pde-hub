ALTER TABLE verifica_amazon
  ADD COLUMN IF NOT EXISTS prenotato integer,
  ADD COLUMN IF NOT EXISTS impegnato integer;
