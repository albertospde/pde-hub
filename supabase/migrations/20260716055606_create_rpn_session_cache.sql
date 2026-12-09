CREATE TABLE IF NOT EXISTS rpn_session (
  id integer PRIMARY KEY DEFAULT 1,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);
ALTER TABLE rpn_session ENABLE ROW LEVEL SECURITY;
-- Nessuna policy per client/anon: solo la Edge Function (service role) puo' leggere/scrivere questa tabella.
NOTIFY pgrst, 'reload schema';
