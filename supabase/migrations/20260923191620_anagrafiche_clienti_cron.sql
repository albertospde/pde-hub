create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'anagrafiche_clienti_sync_notturno';
select cron.schedule(
  'anagrafiche_clienti_sync_notturno',
  '30 1 * * *',
  $$select net.http_post(
      url := 'https://tdflwenlylhctxssatax.supabase.co/functions/v1/rpn-clienti-sync/sync',
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer <REDACTED_SECRET>'),
      body := '{"origine":"cron"}'::jsonb,
      timeout_milliseconds := 150000
  );$$
);
