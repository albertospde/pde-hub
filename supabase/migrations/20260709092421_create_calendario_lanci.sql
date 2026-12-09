CREATE TABLE IF NOT EXISTS calendario_lanci (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  giro int,
  mese_uscita text,
  consegna_materiali text,
  riunioni text,
  inizio_giro date,
  fine_giro date,
  dati_a_editori text,
  ordine int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE calendario_lanci ENABLE ROW LEVEL SECURITY;

CREATE POLICY "calendario_lanci_all_authenticated"
ON calendario_lanci
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
