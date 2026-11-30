import { timingSafeEqual } from 'node:crypto';
import { createAdminClient } from '../../../../lib/supabase-admin';
import { notifyTeam } from '../../../../lib/notify';
import { reminderDue, reminderMessage, malaysiaClock, playerOfMonthMessage, type MatchInfo } from '../../../../lib/notificationMessages';
import { rankPlayersOfMonth, malaysiaMonth, monthBounds, type MonthMatch, type MonthStat, type MonthProfile } from '../../../../lib/playerOfMonth';
import { getTeamTheme } from '../../../../lib/teamTheme';
import { playerPath, siteUrl } from '../../../../lib/site';

/**
 * Called every 10 minutes by Supabase (pg_cron, SQL 19) with the CRON_SECRET.
 * 1. Sends the 1-hour reminder for each upcoming match, once.
 * 2. On the 1st of the month (from 09:00 Malaysia time) announces last month's
 *    Player of the Month, once.
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get('x-cron-secret') || (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(request: Request) {
  if (!authorized(request)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createAdminClient();
  if (!db) return Response.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not set' }, { status: 503 });

  const now = new Date();
  const clock = malaysiaClock(now);
  const base = siteUrl();
  const report: { reminders: number; potm: string | null } = { reminders: 0, potm: null };

  // 1. Match reminders
  const { data: matches } = await db.from('matches')
    .select('id,team,opponent_name,match_type,match_date,match_time')
    .eq('status', 'upcoming').eq('match_date', clock.date).is('reminder_sent_at', null);
  for (const m of (matches || []) as MatchInfo[]) {
    if (!reminderDue(m, now)) continue;
    // Claim the match first so two overlapping runs never send twice.
    const { data: claimed } = await db.from('matches').update({ reminder_sent_at: now.toISOString() })
      .eq('id', m.id).is('reminder_sent_at', null).select('id');
    if (!claimed?.length) continue;
    await notifyTeam(m.team, 'matches', reminderMessage(m), { thumbnailUrl: new URL(getTeamTheme(m.team).logo, base).toString() });
    report.reminders++;
  }

  // 2. Player of the Month (1st of the month, after 9 AM Malaysia time)
  if (clock.day === 1 && clock.minutes >= 9 * 60) {
    const month = malaysiaMonth(now, -1);
    const key = `potm-${month}`;
    const { error: claimError } = await db.from('notification_log').insert({ key });
    if (!claimError) {
      const { start, end } = monthBounds(month);
      const [{ data: mRows }, { data: pRows }] = await Promise.all([
        db.from('matches').select('id,team,match_date').eq('status', 'completed').gte('match_date', start).lte('match_date', end),
        db.from('public_player_profiles').select('id,team,ign,role,image_url'),
      ]);
      const monthMatches = (mRows || []) as MonthMatch[];
      if (monthMatches.length) {
        const { data: sRows } = await db.from('public_match_player_stats')
          .select('match_id,ign,status,kills,deaths,assists,mechanics_score,macro_score,communication_score,role_execution_score,discipline_score,hero_pool_score')
          .in('match_id', monthMatches.map((m) => m.id));
        const ranking = rankPlayersOfMonth(month, monthMatches, (sRows || []) as MonthStat[], (pRows || []) as MonthProfile[]);
        if (ranking.winner) {
          const w = ranking.winner;
          const monthLabel = new Date(month + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
          const path = playerPath(w.player.id, w.player.ign);
          const msg = playerOfMonthMessage({ ign: w.player.ign, team: w.player.team, monthLabel, score: w.score, playerUrl: path });
          // Announced to every follower of the winner's team, and with the player card on Discord.
          await notifyTeam(w.player.team, 'results', msg, { imageUrl: new URL(path + '/card', base).toString() });
          report.potm = w.player.ign;
        }
      }
    }
  }

  return Response.json({ ok: true, at: now.toISOString(), ...report });
}

export async function POST(request: Request) { return run(request); }
export async function GET(request: Request) { return run(request); }
