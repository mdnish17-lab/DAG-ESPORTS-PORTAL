-- DAG Esports — SQL 19: push notifications, match reminders and Discord posts.
-- Run AFTER 17 and 18. Safe to re-run. Deletes nothing.
--
-- PART A creates the tables. PART B schedules the reminder check; it needs your
-- website address and the CRON_SECRET you put in Vercel, so edit the two
-- placeholders before running it. See NOTIFICATIONS_SETUP.md.

-- ───────────────────────── PART A ─────────────────────────

-- One row per phone/browser that turned on alerts. Only the server (service
-- role key) can read or write it: RLS is on and there are no policies.
create table if not exists public.push_subscriptions (
  endpoint    text primary key check (endpoint like 'https://%'),
  p256dh      text not null,
  auth        text not null,
  teams       text[] not null default '{}',
  topics      text[] not null default '{matches,results,reports}',
  user_agent  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_teams_idx on public.push_subscriptions using gin (teams);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- So each match gets one reminder only.
alter table public.matches add column if not exists reminder_sent_at timestamptz;

-- One-off announcements already sent (e.g. Player of the Month for a month).
create table if not exists public.notification_log (
  key        text primary key,
  created_at timestamptz not null default now()
);
alter table public.notification_log enable row level security;
revoke all on public.notification_log from anon, authenticated;

-- ───────────────────────── PART B ─────────────────────────
-- Every 10 minutes, ask the website to send due match reminders (and, on the
-- 1st of the month, the Player of the Month announcement).
--
-- 1. Database → Extensions: make sure "pg_cron" and "pg_net" are enabled
--    (the two lines below try to enable them).
-- 2. Replace YOUR-SITE.vercel.app and YOUR-CRON-SECRET below, then run.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('dag-match-reminders')
where exists (select 1 from cron.job where jobname = 'dag-match-reminders');

select cron.schedule(
  'dag-match-reminders',
  '*/10 * * * *',
  $$
  select net.http_post(
    url     := 'https://YOUR-SITE.vercel.app/api/cron/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR-CRON-SECRET'),
    body    := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
