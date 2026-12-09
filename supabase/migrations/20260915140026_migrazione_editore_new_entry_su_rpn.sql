
-- Da chiamare quando un editore new entry è entrato per davvero su RPN e le
-- sue prenotazioni_manuali sono già state ricaricate su RPN (via BookUp,
-- "Carica tante prenotazioni insieme"). Effetti:
--  1) disattiva editore e i suoi titoli_manuali (spariscono dal merge in
--     "Inserisci prenotazioni" — l'EAN ora arriva solo da RPN, niente doppioni)
--  2) rimuove SOLO le righe "ombra" specchiate in prenotato_clienti dal
--     trigger (riconoscibili: titoli con giro_id NULL e quello
--     codice_editore) — evita il doppio conteggio nel Fine Giro una volta
--     che l'import RPN reale porta gli stessi numeri sotto un titolo_id vero.
--     prenotazioni_manuali NON viene toccata: resta lo storico di chi ha
--     prenotato cosa, consultabile a mano su Supabase.
create or replace function public.migra_editore_new_entry_su_rpn(p_codice_editore text)
returns table(titoli_disattivati integer, righe_finegiro_rimosse integer)
language plpgsql security definer set search_path to 'public'
as $$
declare
  v_titoli_disattivati integer;
  v_righe_rimosse integer;
begin
  if not public._is_admin_pde() then
    raise exception 'Solo amministratore/responsabile possono migrare un editore new entry.';
  end if;

  update titoli_manuali set attivo = false
    where editore_codice = p_codice_editore and attivo = true;
  get diagnostics v_titoli_disattivati = row_count;

  delete from prenotato_clienti
    where titolo_id in (
      select id from titoli where giro_id is null and codice_editore = p_codice_editore
    );
  get diagnostics v_righe_rimosse = row_count;

  update editori_new_entry set attivo = false where codice_editore = p_codice_editore;

  return query select v_titoli_disattivati, v_righe_rimosse;
end;
$$;
