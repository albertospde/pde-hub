CREATE INDEX anag_cli_agenti_codici_idx ON public.anagrafiche_clienti USING gin (agenti_codici);
CREATE INDEX anag_cli_gruppo_idx ON public.anagrafiche_clienti USING btree (gruppo_codice);
CREATE INDEX anag_cli_piva_idx ON public.anagrafiche_clienti USING btree (partita_iva);
CREATE INDEX anag_cli_ragsoc_idx ON public.anagrafiche_clienti USING btree (lower(ragione_sociale));
CREATE INDEX comuni_italiani_cap_gin ON public.comuni_italiani USING gin (cap);
CREATE INDEX comuni_italiani_nomi_norm_gin ON public.comuni_italiani USING gin (nomi_norm);
CREATE INDEX idx_ace_agente ON public.agente_cliente_editore USING btree (agente_codice);
CREATE INDEX idx_ace_cliente_editore ON public.agente_cliente_editore USING btree (codice_cliente, codice_editore);
CREATE INDEX idx_ace_composite ON public.agente_cliente_editore USING btree (agente_codice, codice_cliente, codice_editore);
CREATE INDEX idx_ace_stg_key ON public.agente_cliente_editore_staging USING btree (sessione, agente_codice, codice_cliente, codice_editore);
CREATE INDEX idx_ace_stg_sess ON public.agente_cliente_editore_staging USING btree (sessione, id);
CREATE INDEX idx_agenti_pde_codice_agente ON public.agenti_pde USING btree (codice_agente);
CREATE INDEX idx_agenti_pde_rpn_username ON public.agenti_pde USING btree (rpn_username);
CREATE INDEX idx_editore_gfk ON public.editore_promozione USING btree (editore_gfk);
CREATE INDEX idx_lanci_anno_num ON public.lanci_settimanali USING btree (anno_lancio DESC, num_lancio DESC);
CREATE INDEX idx_lanci_ean ON public.lanci_settimanali USING btree (ean);
CREATE INDEX idx_novita_data ON public.titoli_novita USING btree (data_messa_in_vendita);
CREATE INDEX idx_novita_editore ON public.titoli_novita USING btree (editore);
CREATE INDEX idx_novita_fuori_lancio_ean ON public.novita_fuori_lancio USING btree (ean);
CREATE INDEX idx_novita_fuori_lancio_stato ON public.novita_fuori_lancio USING btree (stato);
CREATE INDEX idx_novita_lancio ON public.titoli_novita USING btree (num_lancio);
CREATE INDEX idx_pren_cli_cod ON public.prenotato_clienti USING btree (codice_cliente);
CREATE INDEX idx_pren_cli_titolo_id ON public.prenotato_clienti USING btree (titolo_id);
CREATE INDEX idx_pren_man_agente ON public.prenotazioni_manuali USING btree (agente_codice);
CREATE INDEX idx_pren_man_cedola ON public.prenotazioni_manuali USING btree (n_cedola);
CREATE INDEX idx_pren_man_ean ON public.prenotazioni_manuali USING btree (ean);
CREATE INDEX idx_prev_preventivi_confermato ON public.prev_preventivi USING btree (confermato);
CREATE INDEX idx_prev_preventivi_editore ON public.prev_preventivi USING btree (editore_id);
CREATE INDEX idx_prev_preventivi_stampatore ON public.prev_preventivi USING btree (stampatore_id);
CREATE INDEX idx_prev_prezzi_tipo ON public.prev_tipi_stampa_prezzi USING btree (tipo_stampa_id);
CREATE INDEX idx_prev_tipi_stampa_stampatore ON public.prev_tipi_stampa USING btree (stampatore_id);
CREATE INDEX idx_rifornimento_trasmessi_lookup ON public.rifornimento_trasmessi USING btree (ean, cliente_code, cedola_nome);
CREATE INDEX idx_titoli_manuali_cedola ON public.titoli_manuali USING btree (n_cedola);
CREATE INDEX idx_titoli_manuali_ean ON public.titoli_manuali USING btree (ean);
CREATE INDEX idx_titoli_n_cedola ON public.titoli USING btree (n_cedola);
CREATE INDEX idx_trasm_log_ean_cedola ON public.trasm_titoli_log USING btree (ean, cedola_nome, data_trasmissione DESC);
CREATE INDEX materiali_download_log_mat_idx ON public.materiali_download_log USING btree (materiale_id);
CREATE INDEX materiali_pdf_cartella_idx ON public.materiali_pdf USING btree (cartella, ranking);
CREATE INDEX ordini_urgenti_data_invio_idx ON public.ordini_urgenti USING btree (data_invio, turno, esportato);
CREATE INDEX ordini_urgenti_turno_data_idx ON public.ordini_urgenti USING btree (data_richiesta DESC, turno);
CREATE UNIQUE INDEX trasm_titoli_log_ean_cedola_uniq ON public.trasm_titoli_log USING btree (ean, cedola_nome);

-- TRIGGERS
CREATE TRIGGER lanci_updated_at BEFORE UPDATE ON public.lanci_settimanali FOR EACH ROW EXECUTE FUNCTION update_lanci_timestamp();
CREATE TRIGGER trg_verifica_amazon_updated_at BEFORE UPDATE ON public.verifica_amazon FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_notifica_novita_fuori_lancio AFTER INSERT OR UPDATE OF ean ON public.lanci_settimanali FOR EACH ROW EXECUTE FUNCTION fn_notifica_novita_fuori_lancio();
CREATE TRIGGER trg_sync_titolo_manuale AFTER INSERT OR UPDATE ON public.titoli_manuali FOR EACH ROW EXECUTE FUNCTION _sync_titolo_manuale_to_titoli();
CREATE TRIGGER trg_sync_pren_manuale AFTER INSERT OR UPDATE ON public.prenotazioni_manuali FOR EACH ROW EXECUTE FUNCTION _sync_prenotazione_manuale_to_prenotato();
CREATE TRIGGER meli_credentials_check BEFORE INSERT OR UPDATE ON public.meli_credentials FOR EACH ROW EXECUTE FUNCTION _trg_meli_credentials_check();
CREATE TRIGGER trg_rpn_credentials_check_utenza BEFORE INSERT OR UPDATE OF rpn_username ON public.rpn_credentials FOR EACH ROW EXECUTE FUNCTION _rpn_credentials_check_utenza();

-- POLICIES
create policy "solo autenticati" on public.alias_editori as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy anag_cli_select on public.anagrafiche_clienti as PERMISSIVE for SELECT to authenticated using ((is_bookup_admin() OR (bookup_codice_agente() = ANY (agenti_codici)) OR (EXISTS ( SELECT 1
   FROM agente_cliente_editore ace
  WHERE ((ace.agente_codice = bookup_codice_agente()) AND (ace.codice_cliente = anagrafiche_clienti.codice_cliente))))));
create policy anag_cli_log_select on public.anagrafiche_clienti_sync_log as PERMISSIVE for SELECT to authenticated using (true);
create policy calendario_lanci_all_authenticated on public.calendario_giri as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy read on public.calendario_lanci as PERMISSIVE for SELECT to public using (true);
create policy write on public.calendario_lanci as PERMISSIVE for ALL to public using (true) with check (true);
create policy read on public.calendario_lanci_file as PERMISSIVE for SELECT to public using (true);
create policy write on public.calendario_lanci_file as PERMISSIVE for ALL to public using (true) with check (true);
create policy "solo autenticati" on public.canali as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "lettura autenticati" on public.comuni_italiani as PERMISSIVE for SELECT to authenticated using (true);
create policy authenticated_all on public.condizioni_richieste as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "de admin tutto" on public.diretti_editore as PERMISSIVE for ALL to authenticated using (ou_is_admin()) with check (ou_is_admin());
create policy "de agente inserisce" on public.diretti_editore as PERMISSIVE for INSERT to authenticated with check ((agente = (auth.jwt() ->> 'email'::text)));
create policy "de agente legge e inserisce le proprie" on public.diretti_editore as PERMISSIVE for SELECT to authenticated using ((agente = (auth.jwt() ->> 'email'::text)));
create policy "Enable insert for authenticated users only" on public.editore_promozione as PERMISSIVE for INSERT to authenticated with check (true);
create policy "solo autenticati" on public.editore_promozione as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.editori as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy admin_write_editori_new_entry on public.editori_new_entry as PERMISSIVE for ALL to authenticated using (_is_admin_pde()) with check (_is_admin_pde());
create policy read_editori_new_entry on public.editori_new_entry as PERMISSIVE for SELECT to authenticated using (true);
create policy "solo autenticati" on public.fatturato_lanci_mensile as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.giri as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.giro_cedola_stato as PERMISSIVE for ALL to public using (true) with check (true);
create policy "solo autenticati" on public.gruppi_clienti as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "allow all" on public.incontri_editori as PERMISSIVE for ALL to public using (true) with check (true);
create policy allow_all on public.incontri_editori as PERMISSIVE for ALL to public using (true) with check (true);
create policy "solo autenticati" on public.incontri_editori as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.lanci_settimanali as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "Tutti gli autenticati possono leggere" on public.livelli_servizio as PERMISSIVE for SELECT to authenticated using (true);
create policy "livelli modifica solo admin" on public.livelli_servizio as PERMISSIVE for ALL to authenticated using (ou_is_admin()) with check (ou_is_admin());
create policy "authenticated access" on public.mail_templates as PERMISSIVE for ALL to authenticated using (true);
create policy mdl_insert on public.materiali_download_log as PERMISSIVE for INSERT to authenticated with check ((user_id = auth.uid()));
create policy mdl_select on public.materiali_download_log as PERMISSIVE for SELECT to authenticated using ((materiali_is_admin() OR (user_id = auth.uid())));
create policy materiali_pdf_select on public.materiali_pdf as PERMISSIVE for SELECT to authenticated using ((materiali_is_admin() OR _bookup_is_admin() OR (_normalize_codice_editore(codice_editore) = ANY (COALESCE(bookup_miei_editori(), '{}'::text[])))));
create policy materiali_pdf_write on public.materiali_pdf as PERMISSIVE for ALL to authenticated using (materiali_is_admin()) with check (materiali_is_admin());
create policy "auth only" on public.note_credito as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "authenticated access" on public.novita_fuori_lancio as PERMISSIVE for ALL to authenticated using (true);
create policy "calendari-lanci read" on storage.objects as PERMISSIVE for SELECT to public using ((bucket_id = 'calendari-lanci'::text));
create policy "calendari-lanci write" on storage.objects as PERMISSIVE for INSERT to public with check ((bucket_id = 'calendari-lanci'::text));
create policy "materiali-agenti delete admin" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'materiali-agenti'::text) AND materiali_is_admin()));
create policy "materiali-agenti insert admin" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'materiali-agenti'::text) AND materiali_is_admin()));
create policy "materiali-agenti read" on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'materiali-agenti'::text) AND (materiali_is_admin() OR (EXISTS ( SELECT 1
   FROM materiali_pdf m
  WHERE (m.storage_path = objects.name))))));
create policy "materiali-agenti update admin" on storage.objects as PERMISSIVE for UPDATE to authenticated using (((bucket_id = 'materiali-agenti'::text) AND materiali_is_admin()));
create policy "solo admin" on public.ordini_sospesi as PERMISSIVE for ALL to authenticated using (ou_is_admin()) with check (ou_is_admin());
create policy "ou admin vede e gestisce tutto" on public.ordini_urgenti as PERMISSIVE for ALL to authenticated using (ou_is_admin()) with check (ou_is_admin());
create policy "ou agente cancella le proprie non esportate" on public.ordini_urgenti as PERMISSIVE for DELETE to authenticated using (((agente = (auth.jwt() ->> 'email'::text)) AND (COALESCE(esportato, false) = false)));
create policy "ou agente inserisce le proprie" on public.ordini_urgenti as PERMISSIVE for INSERT to authenticated with check (((agente = (auth.jwt() ->> 'email'::text)) AND (COALESCE(esportato, false) = false)));
create policy "ou agente legge le proprie" on public.ordini_urgenti as PERMISSIVE for SELECT to authenticated using ((agente = (auth.jwt() ->> 'email'::text)));
create policy "ou agente modifica le proprie non esportate" on public.ordini_urgenti as PERMISSIVE for UPDATE to authenticated using (((agente = (auth.jwt() ->> 'email'::text)) AND (COALESCE(esportato, false) = false))) with check (((agente = (auth.jwt() ->> 'email'::text)) AND (COALESCE(esportato, false) = false)));
create policy "solo autenticati" on public.prenotato as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.prenotato_clienti as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy delete_prenotazioni_manuali on public.prenotazioni_manuali as PERMISSIVE for DELETE to authenticated using (_can_prenotare_manuale(codice_cliente, ean));
create policy insert_prenotazioni_manuali on public.prenotazioni_manuali as PERMISSIVE for INSERT to authenticated with check (_can_prenotare_manuale(codice_cliente, ean));
create policy read_prenotazioni_manuali on public.prenotazioni_manuali as PERMISSIVE for SELECT to authenticated using (((( SELECT _me_ruolo_operativo.ruolo
   FROM _me_ruolo_operativo() _me_ruolo_operativo(codice_operativo, ruolo, nome_display)) = ANY (ARRAY['Amministratore'::text, 'Responsabile'::text])) OR (agente_codice = ( SELECT _me_ruolo_operativo.codice_operativo
   FROM _me_ruolo_operativo() _me_ruolo_operativo(codice_operativo, ruolo, nome_display)))));
create policy update_prenotazioni_manuali on public.prenotazioni_manuali as PERMISSIVE for UPDATE to authenticated using (_can_prenotare_manuale(codice_cliente, ean)) with check (_can_prenotare_manuale(codice_cliente, ean));
create policy "allow all" on public.presenze as PERMISSIVE for ALL to public using (true) with check (true);
create policy allow_all on public.presenze as PERMISSIVE for ALL to public using (true) with check (true);
create policy "solo autenticati" on public.presenze as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy auth_all_prev_editori on public.prev_editori as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy auth_all_prev_preventivi on public.prev_preventivi as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy auth_all_prev_stampatori on public.prev_stampatori as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy auth_all_prev_tipi_stampa on public.prev_tipi_stampa as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy auth_all_prev_tipi_stampa_prezzi on public.prev_tipi_stampa_prezzi as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.qdm_generi as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.qdm_recap as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.qdm_settimane as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati" on public.qdm_top20 as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy admin_write_ranking_editori on public.ranking_editori as PERMISSIVE for ALL to authenticated using (_is_admin_pde()) with check (_is_admin_pde());
create policy read_all on public.ranking_editori as PERMISSIVE for SELECT to authenticated using (true);
create policy "authenticated read" on public.rifornimento_editore_routing as PERMISSIVE for SELECT to authenticated using (true);
create policy "Consenti tutto agli utenti autenticati" on public.rifornimento_trasmessi as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "solo autenticati lettura" on public.rpn_cedole_sync as PERMISSIVE for SELECT to authenticated using (true);
create policy "users manage own rpn credentials" on public.rpn_credentials as PERMISSIVE for ALL to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "solo autenticati" on public.spalmatura_obiettivo as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy terne_sync_log_read on public.terne_sync_log as PERMISSIVE for SELECT to public using (_is_terne_admin());
create policy "solo autenticati" on public.titoli as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy admin_write_titoli_manuali on public.titoli_manuali as PERMISSIVE for ALL to authenticated using (_is_admin_pde()) with check (_is_admin_pde());
create policy read_titoli_manuali on public.titoli_manuali as PERMISSIVE for SELECT to authenticated using (true);
create policy "Authenticated users can delete titoli_novita" on public.titoli_novita as PERMISSIVE for DELETE to authenticated using (true);
create policy "Authenticated users can insert titoli_novita" on public.titoli_novita as PERMISSIVE for INSERT to authenticated with check (true);
create policy "Authenticated users can read titoli_novita" on public.titoli_novita as PERMISSIVE for SELECT to authenticated using (true);
create policy "Authenticated users can update titoli_novita" on public.titoli_novita as PERMISSIVE for UPDATE to authenticated using (true) with check (true);
create policy "allow all" on public.trasferte as PERMISSIVE for ALL to public using (true) with check (true);
create policy allow_all on public.trasferte as PERMISSIVE for ALL to public using (true) with check (true);
create policy "solo autenticati" on public.trasferte as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "Consenti tutto agli utenti autenticati" on public.trasm_titoli_esclusi as PERMISSIVE for ALL to authenticated using (true) with check (true);
create policy "authenticated read/write" on public.trasm_titoli_log as PERMISSIVE for ALL to public using ((auth.role() = 'authenticated'::text));
create policy "admin legge tutti" on public.user_profiles as PERMISSIVE for ALL to authenticated using (true);
create policy "utente legge il proprio profilo" on public.user_profiles as PERMISSIVE for SELECT to authenticated using ((auth.uid() = id));
create policy "solo autenticati" on public.verifica_amazon as PERMISSIVE for ALL to public using (true) with check (true);

-- STORAGE BUCKETS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('Template', 'Template', t, null, NULL);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('calendari-lanci', 'calendari-lanci', t, null, NULL);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('materiali-agenti', 'materiali-agenti', f, 52428800, '{application/pdf}');

-- EXTENSIONS
create extension if not exists plpgsql with schema pg_catalog; -- v1.0
create extension if not exists pg_stat_statements with schema extensions; -- v1.11
create extension if not exists "uuid-ossp" with schema extensions; -- v1.1
create extension if not exists pgcrypto with schema extensions; -- v1.3
create extension if not exists supabase_vault with schema vault; -- v0.3.1
create extension if not exists pg_cron with schema pg_catalog; -- v1.6.4
create extension if not exists pg_net with schema public; -- v0.20.0

-- CRON JOBS
select cron.schedule('anagrafiche_clienti_sync_notturno', '30 1 * * *', 'select net.http_post(
      url := ''https://tdflwenlylhctxssatax.supabase.co/functions/v1/rpn-clienti-sync/sync'',
      headers := jsonb_build_object(''Content-Type'',''application/json'',''Authorization'',''Bearer <REDACTED_KEY>''),
      body := ''{"origine":"cron"}''::jsonb,
      timeout_milliseconds := 150000
  );');
select cron.schedule('rpn-cedola-retry-mancanti', '17 1 * * *', '
  select net.http_post(
    url := ''https://tdflwenlylhctxssatax.supabase.co/functions/v1/rpn-cedola-sync/cron'',
    body := ''{}''::jsonb,
    headers := jsonb_build_object(''Content-Type'',''application/json'',
      ''Authorization'',''Bearer <REDACTED_KEY>'',
      ''x-cron-key'', (select value from public.app_secrets where name=''rpn_cedola_cron'')),
    timeout_milliseconds := 140000);
');
