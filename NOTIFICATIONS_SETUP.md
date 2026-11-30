# App, alerts and Discord: one-time setup

The installable app, player cards and KPI radar work as soon as this is deployed.
Phone alerts and Discord posts need the steps below.

## 1. Supabase SQL (in order)

Run each file in **Supabase → SQL Editor → New query → paste → Run**:

1. `supabase/17_PERFORMANCE_AND_MONTHLY_ARCHIVES.sql`
2. `supabase/18_MEDIA_UPLOADS.sql`
3. `supabase/19_PUSH_NOTIFICATIONS_AND_REMINDERS.sql`. Before running, replace
   `YOUR-SITE.vercel.app` with your website address and `YOUR-CRON-SECRET` with the
   same value you use for `CRON_SECRET` below.

## 2. Vercel environment variables

**Vercel → your project → Settings → Environment Variables**. Add these for
*Production* (and *Preview* if you want alerts there too), then **redeploy**.

| Name | Value |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | public key (from `npm run vapid-keys`, or the one Claude gave you) |
| `VAPID_PRIVATE_KEY` | private key from the same pair. **Secret.** |
| `VAPID_SUBJECT` | `mailto:` + an email you check, e.g. `mailto:owner@example.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → `service_role` / secret key. **Secret.** Server only. |
| `CRON_SECRET` | any long random text (same as in SQL 19) |
| `DISCORD_WEBHOOK_URL` | optional, see below |

Never put the private key or service role key in code or in a `NEXT_PUBLIC_` variable.

## 3. Discord (optional)

In Discord: **Server Settings → Integrations → Webhooks → New Webhook**, choose the
channel (for example `#results`), **Copy Webhook URL**, and save it in Vercel as
`DISCORD_WEBHOOK_URL`.

A team can post to its own channel instead with
`DISCORD_WEBHOOK_URL_DAG_LADIES`, `DISCORD_WEBHOOK_URL_DAG_VALKYRIE`, etc.
(team name in capitals, spaces → `_`).

Discord receives:
- final results
- newly scheduled matches
- 1-hour match reminders
- Player of the Month (on the 1st, with the player card image)

Weekly coach reports go to phones only.

## What sends what

| Event | Phones (topic) | Discord |
|---|---|---|
| Coach saves a new final score | Results | ✓ |
| Coach schedules a match | Match reminders | ✓ |
| 1 hour before a scheduled match (Malaysia time; 9 AM if no time set) | Match reminders | ✓ |
| Coach publishes a weekly report for the first time | Weekly coach reports | – |
| 1st of the month, 9 AM: Player of the Month | Results | ✓ |

Fans choose teams and topics at **/app** (🔔 in the navigation). On iPhone, alerts work
only after adding the site to the Home Screen and opening it from there (iOS 16.4+).

## Checking it works

- Open `/app` on your phone, install the app, and turn on alerts for one team.
- Schedule a test match: you should get a "New match" alert, and a Discord post if configured.
- Supabase → Database → Cron Jobs (or `select * from cron.job_run_details order by start_time desc limit 5;`)
  shows the reminder check running every 10 minutes.
