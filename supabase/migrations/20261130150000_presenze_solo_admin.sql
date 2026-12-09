-- Presenze, trasferte e incontri con gli editori: solo admin e responsabili (utenti con ruolo admin nel PDE Hub).
-- Prima erano aperte a chiunque avesse la chiave pubblica (policy "allow all" su public), perché PDE Planning
-- scriveva con la chiave anonima; ora PDE Planning usa il token dell'utente collegato e accetta solo gli admin.

do $$
declare t text;
begin
  foreach t in array array['presenze', 'trasferte', 'incontri_editori'] loop
    execute format('drop policy if exists "allow all" on public.%I', t);
    execute format('drop policy if exists "allow_all" on public.%I', t);
    execute format('drop policy if exists "solo autenticati" on public.%I', t);
    execute format('drop policy if exists %I on public.%I', t || '_solo_admin', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
      with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')$p$, t || '_solo_admin', t);
  end loop;
end $$;
