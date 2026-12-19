-- Scenario tests for accounts, consent, devices, row level security, Telegram linking, admin functions
-- and quotas. Run with: npm run test:db (needs Docker).
\set ON_ERROR_STOP 1
\set QUIET 1
-- helpers: act as a user (claims + device header) or reset to postgres
create or replace function pg_temp.as_user(uid text, dev text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', uid, false), set_config('request.headers', json_build_object('x-device-id', dev)::text, false);
$$;
create or replace function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

-- 1. sign-ups
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'student@x.kz', '{"consent_version":"2026-12-13","adult":true}'),
  ('00000000-0000-0000-0000-0000000000a2', 'nocons@x.kz', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@x.kz', '{"consent_version":"2026-12-13","adult":true}'),
  ('00000000-0000-0000-0000-0000000000a3', 'minor@x.kz', '{"consent_version":"2026-12-13","adult":"false"}');
select pg_temp.check((select count(*) from public.accounts) = 5, 'every user has an account row, old user backfilled');
select pg_temp.check((select count(*) from public.consents where user_id = '00000000-0000-0000-0000-0000000000a1') = 2, 'sign-up consent stored (policy + adult)');
select pg_temp.check((select count(*) from public.consents where user_id in ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000a3')) = 0, 'no consent rows without both statements');
update public.accounts set is_admin = true where user_id = '00000000-0000-0000-0000-0000000000ad';

set role authenticated;
-- 2. student: no access yet
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'devAAAAAAAAAAAAAAAA1');
select pg_temp.check(public.claim_device('devAAAAAAAAAAAAAAAA1', 'Chrome on macOS', '2026-12-13') ->> 'reason' = 'no_access', 'new account: no_access');
select pg_temp.check((select count(*) from public.devices) = 0, 'no device registered without access');
-- consent version bump asks again
select pg_temp.check(public.claim_device('devAAAAAAAAAAAAAAAA1', '', '2027-01-01') ->> 'reason' = 'no_access', 'new policy version does not ask for consent again');
-- cannot make itself admin or extend access
update public.accounts set is_admin = true, access_until = now() + interval '1 year';
select pg_temp.check((select not is_admin and access_until is null from public.accounts where user_id = auth.uid()), 'user cannot change own account row');
do $$ begin perform public.admin_extend_access(auth.uid(), 12); raise exception 'FAIL admin_extend by non-admin'; exception when insufficient_privilege then raise notice 'ok  non-admin cannot call admin functions'; end $$;
do $$ begin perform public.take_quota(auth.uid(), 'transcribe', 100); raise exception 'FAIL take_quota by user'; exception when insufficient_privilege then raise notice 'ok  users cannot call take_quota'; end $$;

-- 3. admin grants 1 month
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad', 'devADMINADMINADMIN01');
select pg_temp.check((public.claim_device('devADMINADMINADMIN01', 'Admin Mac', '2026-12-13') ->> 'ok')::boolean, 'admin gets in without access_until');
select pg_temp.check((select count(*) from public.admin_list_accounts()) = 5, 'admin lists all accounts');
insert into public.user_data (key, value) values ('settings', '{}');
select pg_temp.check((select count(*) from public.user_data) = 1, 'admin without an access date can sync');
select pg_temp.check(public.content_access(), 'admin may open content files');
select public.admin_extend_access('00000000-0000-0000-0000-0000000000a1', 1) as got, now() as now_;
select pg_temp.check((select access_until from public.admin_list_accounts() where email='student@x.kz') between now() + interval '27 days' and now() + interval '32 days', 'extend from today by 1 month');
select public.admin_extend_access('00000000-0000-0000-0000-0000000000a1', 3) as got;
select pg_temp.check((select access_until from public.admin_list_accounts() where email='student@x.kz') between now() + interval '119 days' and now() + interval '124 days', 'extend adds to the running period');

-- 4. student devices
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'devAAAAAAAAAAAAAAAA1');
select pg_temp.check((public.claim_device('devAAAAAAAAAAAAAAAA1', 'Chrome on macOS', '2026-12-13') ->> 'ok')::boolean, 'device 1 ok');
select pg_temp.check((public.claim_device('devAAAAAAAAAAAAAAAA1', 'Chrome on macOS', '2026-12-13') ->> 'ok')::boolean, 'device 1 again ok');
select pg_temp.check((public.claim_device('devBBBBBBBBBBBBBBBB2', 'Safari on iOS', '2026-12-13') ->> 'ok')::boolean, 'device 2 ok');
select pg_temp.check(public.claim_device('devCCCCCCCCCCCCCCCC3', 'Edge', '2026-12-13') ->> 'reason' = 'device_limit', 'device 3 refused');
do $$ begin perform public.claim_device(null, '', '2026-12-13'); raise exception 'FAIL null device'; exception when invalid_parameter_value then raise notice 'ok  null device id rejected'; end $$;

-- 5. synced data needs access + a registered device header
insert into public.user_data (key, value) values ('items', '[]');
select pg_temp.check((select count(*) from public.user_data) = 1, 'write from registered device');
select pg_temp.check(public.content_access(), 'student with access may open content files');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'devCCCCCCCCCCCCCCCC3');
select pg_temp.check((select count(*) from public.user_data) = 0, 'unregistered device reads nothing');
select pg_temp.check(not public.content_access(), 'unregistered device may not open content files');
do $$ begin insert into public.user_data (key, value) values ('progress', '{}'); raise exception 'FAIL write from 3rd device'; exception when insufficient_privilege then raise notice 'ok  unregistered device cannot write'; end $$;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'devAAAAAAAAAAAAAAAA1');
do $$ begin insert into public.user_data (key, value) values ('anything', '{}'); raise exception 'FAIL unknown key'; exception when check_violation then raise notice 'ok  unknown data key refused'; end $$;
insert into storage.objects (bucket_id, name) values ('recordings', '00000000-0000-0000-0000-0000000000a1/r1.webm');
select pg_temp.check((select count(*) from storage.objects) = 1, 'recording upload with access');

-- 6. reminders: settings yes, chat_id no
insert into public.reminders (user_id, enabled, times, tz) values (auth.uid(), true, array['09:00'], 'Asia/Almaty');
do $$ begin update public.reminders set chat_id = 12345; raise exception 'FAIL chat_id write'; exception when insufficient_privilege then raise notice 'ok  browser cannot set chat_id'; end $$;
do $$ begin update public.reminders set link_code = 'abc'; raise exception 'FAIL link_code write'; exception when insufficient_privilege then raise notice 'ok  browser cannot set link_code'; end $$;
update public.reminders set times = array['09:00','13:00'];
-- the same statement PostgREST runs for the app's upsert (user_id left to its default)
insert into public.reminders (enabled, times, tz) values (true, array['10:00'], 'Asia/Almaty')
  on conflict (user_id) do update set enabled = excluded.enabled, times = excluded.times, tz = excluded.tz;
select pg_temp.check((select times = array['10:00'] from public.reminders), 'app upsert of reminder settings works');
do $$ begin insert into public.reminders (user_id, enabled) values (auth.uid(), true) on conflict (user_id) do update set user_id = excluded.user_id; raise exception 'FAIL user_id update'; exception when insufficient_privilege then raise notice 'ok  upsert must not send user_id'; end $$;
select pg_temp.check(length(public.telegram_link_code()) = 32, 'link code made by the server');
select pg_temp.check((select link_expires_at > now() from public.reminders), 'link code expires');
select public.telegram_disconnect();
select pg_temp.check((select link_code is null and chat_id is null from public.reminders), 'disconnect clears link');

-- 7. access ends: everything closes
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad', 'devADMINADMINADMIN01');
select public.admin_set_access_until('00000000-0000-0000-0000-0000000000a1', now() - interval '1 minute');
select public.admin_set_max_devices('00000000-0000-0000-0000-0000000000a1', 1::smallint);
select public.admin_reset_devices('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select devices = 0 and max_devices = 1 from public.admin_list_accounts() where email = 'student@x.kz'), 'admin reset devices and set limit 1');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'devAAAAAAAAAAAAAAAA1');
select pg_temp.check(public.claim_device('devAAAAAAAAAAAAAAAA1', '', '2026-12-13') ->> 'reason' = 'no_access', 'expired: no_access');
select pg_temp.check((select count(*) from public.user_data) = 0, 'expired: data not readable');
select pg_temp.check(not public.content_access(), 'expired: content files closed');
select pg_temp.check((select count(*) from storage.objects) = 0, 'expired: recordings not readable');
do $$ begin perform public.telegram_link_code(); raise exception 'FAIL link without access'; exception when insufficient_privilege then raise notice 'ok  no Telegram link without access'; end $$;

-- 8. consent accept for an account created without it
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'devDDDDDDDDDDDDDDDD4');
select pg_temp.check(public.claim_device('devDDDDDDDDDDDDDDDD4', '', '2026-12-13') ->> 'reason' = 'consent', 'missing consent asked first');
select public.accept_consents('2026-12-13');
select pg_temp.check(public.claim_device('devDDDDDDDDDDDDDDDD4', '', '2026-12-13') ->> 'reason' = 'no_access', 'after consent: no_access');

-- 9. anon can do nothing
reset role; set role anon;
do $$ begin perform public.claim_device('devEEEEEEEEEEEEEEEE5', '', '2026-12-13'); raise exception 'FAIL anon claim'; exception when insufficient_privilege then raise notice 'ok  anon cannot claim'; end $$;
do $$ begin perform public.content_access(); raise exception 'FAIL anon content'; exception when insufficient_privilege then raise notice 'ok  anon cannot ask for content'; end $$;

-- 9b. lesson requests: anyone may send, nobody may read; invalid input and floods are refused
select public.request_lesson('aigerim-s', 'Test Student', 'Lead@X.kz', '+7 700 000 00 00', 6.0, 7.0, 'online', 'Exam in May', 'ru', '2026-12-19');
do $$ begin perform count(*) from public.lesson_requests; raise exception 'FAIL anon read lesson_requests'; exception when insufficient_privilege then raise notice 'ok  anon cannot read lesson requests'; end $$;
do $$ begin perform public.request_lesson('aigerim-s', 'Test', 'not-an-email', '+7 700 000 00 00', null, 7.0, 'online', '', 'en', '2026-12-19'); raise exception 'FAIL bad email accepted'; exception when invalid_parameter_value then raise notice 'ok  bad email refused'; end $$;
do $$ begin perform public.request_lesson('aigerim-s', 'Test', 'a@x.kz', '123', null, 7.0, 'online', '', 'en', '2026-12-19'); raise exception 'FAIL bad phone accepted'; exception when invalid_parameter_value then raise notice 'ok  bad phone refused'; end $$;
do $$ begin perform public.request_lesson('aigerim-s', 'Test', 'a@x.kz', '+77000000000', 7.0, 6.5, 'online', '', 'en', '2026-12-19'); raise exception 'FAIL target below current'; exception when invalid_parameter_value then raise notice 'ok  target below current refused'; end $$;
select public.request_lesson('aigerim-s', 'Test Student', 'lead@x.kz', '+77000000000', null, 7.5, 'either', '', 'en', '2026-12-19');
select public.request_lesson('aigerim-s', 'Test Student', 'lead@x.kz', '+77000000000', null, 7.5, 'either', '', 'en', '2026-12-19');
do $$ begin perform public.request_lesson('aigerim-s', 'Test Student', 'LEAD@x.kz', '+77000000000', null, 7.5, 'either', '', 'en', '2026-12-19'); raise exception 'FAIL fourth request accepted'; exception when raise_exception then raise notice 'ok  fourth request from one email a day refused'; end $$;
reset role;
select pg_temp.check((select count(*) from public.lesson_requests where email = 'lead@x.kz' and user_id is null) = 3, 'lesson requests stored with a normalised email');
set role anon;

-- 10. quota as service role
reset role; set role service_role;
select pg_temp.check(public.take_quota('00000000-0000-0000-0000-0000000000a1', 'transcribe', 2) and public.take_quota('00000000-0000-0000-0000-0000000000a1', 'transcribe', 2), 'quota: first two allowed');
select pg_temp.check(public.take_quota('00000000-0000-0000-0000-0000000000a1', 'transcribe', 2) is null, 'quota: third refused');
reset role;
-- 11. deleting the user removes everything
delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.check((select count(*) from public.accounts where user_id = '00000000-0000-0000-0000-0000000000a1') + (select count(*) from public.consents where user_id = '00000000-0000-0000-0000-0000000000a1') + (select count(*) from public.usage_daily) + (select count(*) from public.reminders) + (select count(*) from public.user_data where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'account deletion cascades');
\echo ALL TESTS PASSED
