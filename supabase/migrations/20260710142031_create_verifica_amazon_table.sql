
CREATE TABLE IF NOT EXISTS public.verifica_amazon (
  id bigint generated always as identity primary key,
  anno_lancio integer NOT NULL,
  num_lancio integer NOT NULL,
  ean text NOT NULL,
  proposta_amaz integer,
  proposta_pde integer,
  copie integer,
  evaso integer,
  inevaso integer,
  note text,
  preorder integer,
  richiesta_rifornimento boolean NOT NULL DEFAULT false,
  rottura_stock boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (anno_lancio, num_lancio, ean)
);

ALTER TABLE public.verifica_amazon ENABLE ROW LEVEL SECURITY;

CREATE POLICY "verifica_amazon_all_authenticated" ON public.verifica_amazon
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_verifica_amazon_updated_at ON public.verifica_amazon;
CREATE TRIGGER trg_verifica_amazon_updated_at
BEFORE UPDATE ON public.verifica_amazon
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

NOTIFY pgrst, 'reload schema';
