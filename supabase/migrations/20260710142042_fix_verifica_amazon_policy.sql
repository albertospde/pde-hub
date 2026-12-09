
DROP POLICY IF EXISTS "verifica_amazon_all_authenticated" ON public.verifica_amazon;
CREATE POLICY "solo autenticati" ON public.verifica_amazon
  FOR ALL
  USING (true)
  WITH CHECK (true);
NOTIFY pgrst, 'reload schema';
