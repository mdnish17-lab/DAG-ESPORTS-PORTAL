-- DAG Esports — SQL 20: security clean-up (Supabase advisor warnings). Safe to re-run.

-- 1. Old leaderboard view from the previous scoring system (micro/KDA/mentality).
--    Nothing in the website uses it, and it bypassed access rules.
drop view if exists public.player_leaderboard;

-- 2. Fix "Function Search Path Mutable": pin the trigger function's search path.
alter function public.update_modified_column() set search_path = '';

-- 3. The two remaining public views are INTENTIONALLY security definer: they are
--    the public window onto private tables, exposing only these columns.
--    (The advisor will keep listing them; that is expected.)
comment on view public.public_player_profiles is
  'Intentional public view (security definer). Public columns only: no date_of_birth, mlbb_id or mlbb_server.';
comment on view public.public_match_player_stats is
  'Intentional public view (security definer). Public columns only: no coach_comment or absent_reason.';
