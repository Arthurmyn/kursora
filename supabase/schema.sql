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
