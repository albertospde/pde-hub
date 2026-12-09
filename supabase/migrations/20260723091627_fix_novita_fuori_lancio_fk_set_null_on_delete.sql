ALTER TABLE novita_fuori_lancio
  DROP CONSTRAINT novita_fuori_lancio_lancio_id_fkey,
  ADD CONSTRAINT novita_fuori_lancio_lancio_id_fkey
    FOREIGN KEY (lancio_id) REFERENCES lanci_settimanali(id) ON DELETE SET NULL;
