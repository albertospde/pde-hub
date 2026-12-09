-- Sostituisce rpn_session (token unico condiviso) con una riga per utente
CREATE TABLE IF NOT EXISTS rpn_credentials (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  rpn_username text,          -- solo per riferimento/debug, non la password
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE rpn_credentials ENABLE ROW LEVEL SECURITY;

-- Ogni utente può vedere/modificare SOLO la propria riga (via client con anon key + sessione).
-- La Edge Function usa comunque la service role key, quindi bypassa RLS di suo,
-- ma questa policy protegge in caso di accesso diretto dal client.
CREATE POLICY "users manage own rpn credentials"
  ON rpn_credentials
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Tabella vecchia (token unico condiviso) non più necessaria con lo schema multi-utente
DROP TABLE IF EXISTS rpn_session;

NOTIFY pgrst, 'reload schema';
