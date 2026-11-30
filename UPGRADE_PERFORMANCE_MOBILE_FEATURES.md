# Performance, reliability, new features and mobile upgrade

## Do this once after merging

1. **Run `supabase/17_PERFORMANCE_AND_MONTHLY_ARCHIVES.sql`** in the Supabase SQL Editor.
   It is safe to re-run and deletes nothing. It adds:
   - indexes on `match_player_stats(match_id)`, `match_player_stats(ign)`, `matches(team, match_date)`, `players(team)`, `team_achievements(team, date)`
   - the `monthly_archives` table (append-only: no edit or delete, enforced by RLS and a trigger)
   - a private `monthly-archives` storage bucket for screenshot copies
   - `retention_dry_run(team)`, which only reports what a 3-month clean-up would remove
2. **Run `supabase/18_MEDIA_UPLOADS_AND_MATCH_DRAFTS.sql`** after 17. It adds the public `dag-media` bucket
   (2 MB per file, images only; only management can upload), the `storage_usage()` function for the storage meter,
   and the `match_drafts` table for picks and bans. Deletes nothing.
3. Optional: in Vercel, set `NEXT_PUBLIC_SITE_URL` to your custom domain (for example `https://dagesports.com`).
   Without it, link previews and the sitemap use Vercel's production domain.

## What changed

### Speed
- Home page is rendered on the server and cached (refreshed every 60 s): no "Loading…" flash, and Google can read it.
- Team pages load their Supabase requests in parallel and only request the columns they show.
- Player photos, achievement photos and screenshots use `RemoteImage`: lazy-loaded, fixed size (no layout jump), with a fallback instead of a broken-image icon.
- The blurred team-logo wallpaper is no longer blurred on phones (heavy for mobile GPUs).

### Reliability
- `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx`: proper loading, crash and 404 pages.
- Team pages show skeleton cards while loading and a "Try again" message when Supabase can't be reached.
- All `alert()` / `confirm()` pop-ups replaced by in-page messages and a confirm dialog (`lib/feedback.tsx`).
- `AdminClient.tsx` split from 732 to ~385 lines: Roster, Upcoming, Achievements, Guide and Monthly Archives are in `app/admin/tabs/`.
- Switching admin tabs, switching team, or clicking "← Management" now warns when Player Evaluation has unsaved ratings (`lib/unsavedGuard.ts`).

### New features
- **Player profile pages** at `/player/<id>-<ign>`: attendance, overall evaluation, K/D/A, weekly KPI graph, achievements, latest coach reports and recent matches. Linked from Roster and Evaluation.
- **Shareable team links**: `/roster?team=DAG%20Valkyrie` opens that team directly.
- **Link previews and SEO**: titles, descriptions and preview images for every page; `sitemap.xml` and `robots.txt` (management/admin are hidden from search engines).
- **Monthly Archives** tab (Coach / Manager / Owner): saves a permanent snapshot of a team-month, copies match screenshots into private storage, verifies the saved counts, and offers a JSON download. Months with failed screenshot copies are marked *incomplete*.
- **3-month retention dry run**: shows which months are old enough and whether they have a complete archive. **Nothing is deleted** — automatic deletion stays off, as the retention plan requires.
- **Automated tests** for KPI weights, Malaysia-time week rollover, weekly averaging and the Overall Evaluation formula: `npm test`.

### Mobile
- Team tabs are one sticky, swipeable row on phones instead of a three-row grid.
- Team banner, stat cards, match cards and the evaluation breakdown resize for narrow screens; long IGNs wrap.
- Roster shows two cards per row on phones; an opened card spans the full width.
- Form fields are 16 px on phones so iPhone Safari no longer zooms in when you tap them.
- Buttons in admin and the planner are at least 44 px tall.
- The decorative side text is hidden on phones so it no longer overlaps card edges.

### Second round
- **Photo uploads with automatic compression** (`lib/imageUpload.ts`): player photos (512 px square), opponent logos
  (256 px), screenshots and achievement photos (1600 px), converted to WebP (JPEG on older Safari) in the browser
  before upload. Used in Roster, Achievements, Upcoming, Match Log, Rank/MRO attendance and the owner photo.
  Paste-a-link still works. Storage meter in the Monthly Archives tab.
- **Player of the Month** on the home page: last month's highest Overall Evaluation across all teams (this month
  "so far" if last month has no qualifying player), plus the best player of each team. Minimum 2 fully rated matches;
  coaches/managers are excluded. Ties: more rated matches → attendance → KDA.
- **Opponents & Drafts** (`/stats`): head-to-head record against every opponent, and hero stats from picks/bans
  (our picks with win rate and who played them, heroes picked against us, our bans, bans against us), filterable by
  period and match type. Coaches enter drafts in Match Log. Drafts are included in monthly archives.
- **Bahasa Melayu**: EN / BM switch on the home page, team pages and player pages; the choice is remembered on the
  device. Management stays in English. Text typed by the owner or coaches is shown as written.
- Tests: 26 (`npm test`), now also covering Player of the Month and the opponent/hero statistics.

## Not included
- Screenshot copying depends on the image host allowing downloads from your site (CORS). Hosts that block it are listed in the archive's problems and the archive is marked *incomplete*.
- The weekly KPI graph's labels and the planner are still English only.
- Live screenshots are not removed after archiving; that would be part of the (still disabled) retention clean-up.
- The archive stores data as JSON plus screenshots. The existing PDF / Excel monthly reports are still downloaded from the Coach Dashboard.
