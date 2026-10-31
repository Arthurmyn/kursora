-- Run once in the Supabase SQL editor AFTER deploying the telegram-reminders function.
-- Replace YOUR-PROJECT-REF and YOUR-CRON-SECRET (the same value you set as the CRON_SECRET function secret).
-- Runs every 10 minutes; the function itself decides whether a reminder time has come.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'lexis-reminders',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/telegram-reminders',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "YOUR-CRON-SECRET"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- To stop: select cron.unschedule('lexis-reminders');
