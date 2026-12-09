# Supabase — backend PDE Hub

Snapshot scaricato il 2026-09-29 dal progetto Supabase **presenze** (`tdflwenlylhctxssatax`, eu-west-3).

- `schema/01_tables.sql` — tutte le tabelle `public` (colonne, PK, FK, unique, check, RLS)
- `schema/02_functions.sql` — tutte le funzioni/RPC `public`
- `schema/03_indexes_triggers_policies_cron.sql` — indici, trigger, policy RLS (anche storage), bucket, estensioni, job pg_cron
- `migrations/` — le 100 migrazioni registrate (dal 2026-06-29; le tabelle più vecchie esistono solo nello schema)
- `functions/<slug>/index.ts` — sorgente delle 18 edge function (`_meta.json` riporta versione e `verify_jwt`)

Solo struttura e codice: nessun dato delle tabelle.
Chiavi segrete (JWT service role, API key Resend) sostituite con `<REDACTED_SECRET>`.
