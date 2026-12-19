-- Kursora cloud backup. Run this once in Supabase: Dashboard -> SQL Editor -> New query -> Run.
-- Every table is protected by row level security: a signed-in user can only see and change their own rows.

-- Progress, vocabulary, sentences, test results, settings. One row per data slice and user.
create table if not exists public.user_data (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Metadata for voice recordings; the audio files live in Storage (bucket "recordings").
create table if not exists public.recordings (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  part smallint not null,
  topic text not null default '',
  question text not null default '',
  duration_sec integer not null default 0,
  mime text not null default 'audio/webm',
  path text not null
);

alter table public.user_data enable row level security;
alter table public.recordings enable row level security;

drop policy if exists "own user_data" on public.user_data;
create policy "own user_data" on public.user_data
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own recordings" on public.recordings;
create policy "own recordings" on public.recordings
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private bucket for the audio. Files are stored under "<user id>/<recording id>.<ext>".
insert into storage.buckets (id, name, public)
values ('recordings', 'recordings', false)
on conflict (id) do nothing;

drop policy if exists "own recording files" on storage.objects;
create policy "own recording files" on storage.objects
  for all to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);

-- Telegram reminders. One row per user: which chat to message, at which local times.
-- The Edge Function "telegram-reminders" (see supabase/functions) reads this table with the service role.
create table if not exists public.reminders (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  enabled boolean not null default true,
  chat_id bigint,
  link_code text,
  times text[] not null default array['09:00', '12:30', '16:00', '19:30', '22:00'],
  tz text not null default 'Europe/Moscow',
  last_slot text
);

alter table public.reminders enable row level security;

drop policy if exists "own reminders" on public.reminders;
create policy "own reminders" on public.reminders
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ===========================================================================================
-- Access, devices, consents and limits.
-- Safe to run again on an existing project: every statement is idempotent.
-- ===========================================================================================

-- One row per user, created by the trigger below. Only an admin changes it (through the admin_* functions).
-- access_until: the platform opens while it is in the future. null = no access yet (new sign-ups).
create table if not exists public.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  access_until timestamptz,
  max_devices smallint not null default 2 check (max_devices between 1 and 2),
  is_admin boolean not null default false,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.accounts enable row level security;
drop policy if exists "read own account" on public.accounts;
create policy "read own account" on public.accounts for select to authenticated using (auth.uid() = user_id);

-- What the user agreed to and when: the privacy policy (with consent to processing) and being 18 or older.
create table if not exists public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('privacy_policy', 'adult')),
  version text not null check (char_length(version) between 1 and 32),
  accepted_at timestamptz not null default now()
);
create index if not exists consents_user_idx on public.consents (user_id);
alter table public.consents enable row level security;
drop policy if exists "read own consents" on public.consents;
create policy "read own consents" on public.consents for select to authenticated using (auth.uid() = user_id);

-- Browsers an account is used on. A browser is identified by a random id it keeps in localStorage.
create table if not exists public.devices (
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null check (device_id ~ '^[A-Za-z0-9-]{16,64}$'),
  label text not null default '' check (char_length(label) <= 120),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (user_id, device_id)
);
alter table public.devices enable row level security;
drop policy if exists "read own devices" on public.devices;
create policy "read own devices" on public.devices for select to authenticated using (auth.uid() = user_id);

-- Daily counters for paid third-party calls (speech to text). Only the service role touches it.
create table if not exists public.usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  kind text not null,
  n integer not null default 0,
  primary key (user_id, day, kind)
);
alter table public.usage_daily enable row level security;

-- New users get an account row (no access yet). Consent given on the sign-up form arrives as user metadata.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v text := left(nullif(new.raw_user_meta_data ->> 'consent_version', ''), 32);
begin
  insert into public.accounts (user_id) values (new.id) on conflict (user_id) do nothing;
  if v is not null and new.raw_user_meta_data ->> 'adult' = 'true' then
    insert into public.consents (user_id, kind, version) values (new.id, 'privacy_policy', v), (new.id, 'adult', v);
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Users who signed up before this section existed.
insert into public.accounts (user_id) select id from auth.users on conflict (user_id) do nothing;

-- Admins always count as having access (claim_device lets them in too), so their own data syncs.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.accounts a where a.user_id = auth.uid() and (a.is_admin or a.access_until > now()));
$$;

-- The browser sends its device id in the x-device-id header (see src/lib/cloud/client.ts).
create or replace function public.has_device() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.devices d
    where d.user_id = auth.uid()
      and d.device_id = (coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-device-id')
  );
$$;

-- Asked by src/proxy.ts before it serves a test, guide or material file from public/.
create or replace function public.content_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_access() and public.has_device();
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.accounts a where a.user_id = auth.uid() and a.is_admin);
$$;

-- Called by the app on every start. Checks consent, access and the device limit, and registers this browser.
-- Returns { ok, reason?, access_until, max_devices, used, is_admin }.
create or replace function public.claim_device(p_device_id text, p_label text, p_consent_version text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  acc public.accounts;
  used integer;
  base jsonb;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_device_id is null or p_device_id !~ '^[A-Za-z0-9-]{16,64}$' then raise exception 'bad device id' using errcode = '22023'; end if;

  -- Locks the account row so two browsers signing in at once cannot both take the last free slot.
  select * into acc from public.accounts where user_id = uid for update;
  if not found then
    insert into public.accounts (user_id) values (uid) returning * into acc;
  end if;
  select count(*) into used from public.devices where user_id = uid;
  base := jsonb_build_object('access_until', acc.access_until, 'max_devices', acc.max_devices, 'used', used, 'is_admin', acc.is_admin);

  -- Consent is asked once, at sign-up (or on first sign-in for accounts made by the admin or through
  -- Google/Apple). A new policy version does not ask again; p_consent_version is kept for old clients.
  if not (exists (select 1 from public.consents where user_id = uid and kind = 'privacy_policy')
          and exists (select 1 from public.consents where user_id = uid and kind = 'adult')) then
    return base || jsonb_build_object('ok', false, 'reason', 'consent');
  end if;
  -- Admins always get in, so they can never lock themselves out of the admin page.
  if not acc.is_admin and (acc.access_until is null or acc.access_until <= now()) then
    return base || jsonb_build_object('ok', false, 'reason', 'no_access');
  end if;

  update public.devices set last_seen = now(), label = coalesce(nullif(left(p_label, 120), ''), label)
  where user_id = uid and device_id = p_device_id;
  if found then return base || jsonb_build_object('ok', true); end if;

  if not acc.is_admin and used >= acc.max_devices then
    return base || jsonb_build_object('ok', false, 'reason', 'device_limit');
  end if;
  insert into public.devices (user_id, device_id, label) values (uid, p_device_id, left(coalesce(p_label, ''), 120));
  return base || jsonb_build_object('ok', true, 'used', used + 1);
end $$;

create or replace function public.accept_consents(p_version text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  insert into public.consents (user_id, kind, version) values (auth.uid(), 'privacy_policy', p_version), (auth.uid(), 'adult', p_version);
end $$;

-- One call to a metered service. Returns true while under the daily limit, null once it is reached.
create or replace function public.take_quota(p_user uuid, p_kind text, p_limit integer) returns boolean
language sql security definer set search_path = '' as $$
  insert into public.usage_daily as u (user_id, day, kind, n) values (p_user, current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set n = u.n + 1 where u.n < p_limit
  returning true;
$$;

-- Synced data, recordings and reminders need an active account on a registered device.
-- These policies are restrictive: they are added (AND) to the "own rows" policies above.
drop policy if exists "active account" on public.user_data;
create policy "active account" on public.user_data as restrictive for all to authenticated
  using ((select public.has_access()) and (select public.has_device()))
  with check ((select public.has_access()) and (select public.has_device()));

drop policy if exists "active account" on public.recordings;
create policy "active account" on public.recordings as restrictive for all to authenticated
  using ((select public.has_access()) and (select public.has_device()))
  with check ((select public.has_access()) and (select public.has_device()));

drop policy if exists "active account" on public.reminders;
create policy "active account" on public.reminders as restrictive for all to authenticated
  using ((select public.has_access())) with check ((select public.has_access()));

drop policy if exists "active account recordings" on storage.objects;
create policy "active account recordings" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'recordings' or (select public.has_access()))
  with check (bucket_id <> 'recordings' or (select public.has_access()));

-- Storage limits: only the data slices the app knows, at most 5 MB each; at most 500 recordings of 10 MB.
alter table public.user_data drop constraint if exists user_data_known_key;
alter table public.user_data add constraint user_data_known_key
  check (key in ('items', 'progress', 'sentences', 'activity', 'topics', 'attempts', 'practice', 'settings')) not valid;
alter table public.user_data drop constraint if exists user_data_value_size;
alter table public.user_data add constraint user_data_value_size check (pg_column_size(value) <= 5242880) not valid;

create or replace function public.recording_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.recordings where user_id = auth.uid();
$$;
drop policy if exists "recording limit" on public.recordings;
create policy "recording limit" on public.recordings as restrictive for insert to authenticated
  with check ((select public.recording_count()) < 500);

update storage.buckets set file_size_limit = 10485760, allowed_mime_types = array['audio/*'] where id = 'recordings';

-- Telegram linking. The app may only change enabled, times and tz. The chat is set by the bot alone,
-- after the user opens a one-time code made here; before, any client could point reminders at any chat.
alter table public.reminders add column if not exists link_expires_at timestamptz;
create unique index if not exists reminders_link_code_key on public.reminders (link_code) where link_code is not null;
alter table public.reminders drop constraint if exists reminders_times_limit;
alter table public.reminders add constraint reminders_times_limit check (cardinality(times) between 1 and 12) not valid;

revoke insert, update on public.reminders from anon, authenticated;
grant insert (user_id, enabled, times, tz) on public.reminders to authenticated;
grant update (enabled, times, tz) on public.reminders to authenticated;

create or replace function public.telegram_link_code() returns text
language plpgsql security definer set search_path = '' as $$
declare code text := replace(gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not public.has_access() then raise exception 'no active access' using errcode = '42501'; end if;
  insert into public.reminders (user_id, link_code, link_expires_at) values (auth.uid(), code, now() + interval '30 minutes')
  on conflict (user_id) do update set link_code = excluded.link_code, link_expires_at = excluded.link_expires_at;
  return code;
end $$;

create or replace function public.telegram_disconnect() returns void
language sql security definer set search_path = '' as $$
  update public.reminders set chat_id = null, link_code = null, link_expires_at = null where user_id = auth.uid();
$$;

-- Admin functions. Each one checks is_admin itself.
-- Make yourself admin once, in the SQL editor:
--   update public.accounts set is_admin = true where user_id = (select id from auth.users where email = 'you@example.com');
create or replace function public.admin_list_accounts()
returns table (user_id uuid, email text, created_at timestamptz, access_until timestamptz, max_devices smallint,
               is_admin boolean, note text, devices integer, last_seen timestamptz, consented boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return query
    select a.user_id, u.email::text, u.created_at, a.access_until, a.max_devices, a.is_admin, a.note,
           (select count(*)::integer from public.devices d where d.user_id = a.user_id),
           (select max(d.last_seen) from public.devices d where d.user_id = a.user_id),
           exists (select 1 from public.consents c where c.user_id = a.user_id and c.kind = 'privacy_policy')
    from public.accounts a join auth.users u on u.id = a.user_id
    order by u.created_at desc;
end $$;

-- Adds months to the access period, counting from today if it already ended.
create or replace function public.admin_extend_access(p_user uuid, p_months integer) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare result timestamptz;
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_months not between 1 and 24 then raise exception 'months must be 1 to 24' using errcode = '22023'; end if;
  update public.accounts set access_until = greatest(coalesce(access_until, now()), now()) + make_interval(months => p_months)
  where user_id = p_user returning access_until into result;
  return result;
end $$;

-- Sets the end of the access period exactly; null closes access now.
create or replace function public.admin_set_access_until(p_user uuid, p_until timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  update public.accounts set access_until = p_until where user_id = p_user;
end $$;

create or replace function public.admin_set_max_devices(p_user uuid, p_max smallint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  update public.accounts set max_devices = p_max where user_id = p_user;
end $$;

create or replace function public.admin_reset_devices(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  delete from public.devices where user_id = p_user;
end $$;

create or replace function public.admin_set_note(p_user uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  update public.accounts set note = left(coalesce(p_note, ''), 500) where user_id = p_user;
end $$;

-- Supabase grants EXECUTE on new functions to everyone by default. Narrow it down.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.take_quota(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.take_quota(uuid, text, integer) to service_role;
revoke execute on function public.claim_device(text, text, text) from public, anon;
revoke execute on function public.content_access() from public, anon;
revoke execute on function public.accept_consents(text) from public, anon;
revoke execute on function public.telegram_link_code() from public, anon;
revoke execute on function public.telegram_disconnect() from public, anon;
revoke execute on function public.admin_list_accounts() from public, anon;
revoke execute on function public.admin_extend_access(uuid, integer) from public, anon;
revoke execute on function public.admin_set_access_until(uuid, timestamptz) from public, anon;
revoke execute on function public.admin_set_max_devices(uuid, smallint) from public, anon;
revoke execute on function public.admin_reset_devices(uuid) from public, anon;
revoke execute on function public.admin_set_note(uuid, text) from public, anon;

-- Lesson requests from /mentors/<teacher>/request. Anyone, signed in or not, may send one through
-- request_lesson(); nobody can read or change them through the API. Read them in the Supabase
-- table editor (Table Editor -> lesson_requests). The teacher list itself lives in src/lib/mentors.ts.
create table if not exists public.lesson_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  mentor text not null,
  full_name text not null,
  email text not null,
  phone text not null,
  current_band numeric(2, 1),
  target_band numeric(2, 1) not null,
  format text not null,
  message text not null default '',
  locale text not null,
  consent_version text not null,
  user_id uuid references auth.users (id) on delete set null
);
create index if not exists lesson_requests_email_time on public.lesson_requests (email, created_at);
alter table public.lesson_requests enable row level security;
revoke all on public.lesson_requests from anon, authenticated;

create or replace function public.request_lesson(
  p_mentor text, p_name text, p_email text, p_phone text, p_current numeric, p_target numeric,
  p_format text, p_message text, p_locale text, p_consent_version text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e text := lower(btrim(coalesce(p_email, '')));
  n text := btrim(coalesce(p_name, ''));
  ph text := btrim(coalesce(p_phone, ''));
  digits integer := char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'));
begin
  if coalesce(p_mentor, '') !~ '^[a-z0-9-]{1,60}$' then raise exception 'bad mentor' using errcode = '22023'; end if;
  if char_length(n) not between 2 and 100 then raise exception 'bad name' using errcode = '22023'; end if;
  if char_length(e) > 254 or e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'bad email' using errcode = '22023'; end if;
  if ph !~ '^\+?[0-9 ()-]{7,24}$' or digits not between 7 and 15 then raise exception 'bad phone' using errcode = '22023'; end if;
  if p_current is not null and (p_current not between 0 and 9 or p_current * 2 <> floor(p_current * 2)) then raise exception 'bad current band' using errcode = '22023'; end if;
  if p_target is null or p_target not between 4 and 9 or p_target * 2 <> floor(p_target * 2) then raise exception 'bad target band' using errcode = '22023'; end if;
  if p_current is not null and p_target <= p_current then raise exception 'target below current' using errcode = '22023'; end if;
  if coalesce(p_format, '') not in ('online', 'offline', 'either') then raise exception 'bad format' using errcode = '22023'; end if;
  if char_length(coalesce(p_message, '')) > 2000 then raise exception 'message too long' using errcode = '22023'; end if;
  if coalesce(p_locale, '') not in ('en', 'ru', 'kk') then raise exception 'bad locale' using errcode = '22023'; end if;
  if char_length(coalesce(p_consent_version, '')) not between 1 and 32 then raise exception 'consent missing' using errcode = '22023'; end if;
  -- Spam brakes: 3 requests per email a day, 60 from everyone an hour.
  if (select count(*) from public.lesson_requests where email = e and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.lesson_requests where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into public.lesson_requests (mentor, full_name, email, phone, current_band, target_band, format, message, locale, consent_version, user_id)
  values (p_mentor, n, e, ph, p_current, p_target, p_format, btrim(coalesce(p_message, '')), p_locale, p_consent_version, auth.uid());
end $$;
revoke execute on function public.request_lesson(text, text, text, text, numeric, numeric, text, text, text, text) from public;
grant execute on function public.request_lesson(text, text, text, text, numeric, numeric, text, text, text, text) to anon, authenticated;
