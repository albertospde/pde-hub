
drop policy if exists "read_prenotazioni_manuali" on prenotazioni_manuali;
create policy "read_prenotazioni_manuali" on prenotazioni_manuali
  for select to authenticated
  using (
    (select ruolo from public._me_ruolo_operativo()) in ('Amministratore','Responsabile')
    or agente_codice = (select codice_operativo from public._me_ruolo_operativo())
  );
