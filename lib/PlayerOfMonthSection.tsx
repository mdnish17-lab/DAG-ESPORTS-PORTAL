import Image from 'next/image';
import Link from 'next/link';
import { createPublicClient } from './supabase-public';
import { rankPlayersOfMonth, malaysiaMonth, monthBounds, type MonthCandidate, type MonthStat, type MonthProfile, type MonthMatch } from './playerOfMonth';
import { getTeamTheme, themeStyle } from './teamTheme';
import { playerPath } from './site';
import RemoteImage from './RemoteImage';
import { T } from './i18n';

/**
 * Last month's best player (or this month so far, early on when last month has
 * no qualifying player). Calculated automatically from completed, coach-rated matches.
 */
async function loadPlayerOfMonth() {
  const supabase = createPublicClient();
  const previous = malaysiaMonth(new Date(), -1);
  const current = malaysiaMonth(new Date(), 0);
  const from = monthBounds(previous).start;
  const to = monthBounds(current).end;

  const [{ data: matchRows }, { data: profileRows }] = await Promise.all([
    supabase.from('matches').select('id,team,match_date').eq('status', 'completed').gte('match_date', from).lte('match_date', to),
    supabase.from('public_player_profiles').select('id,team,ign,role,image_url'),
  ]);
  const matches = (matchRows || []) as MonthMatch[];
  if (matches.length === 0) return null;
  const { data: statRows } = await supabase.from('public_match_player_stats')
    .select('match_id,ign,status,kills,deaths,assists,mechanics_score,macro_score,communication_score,role_execution_score,discipline_score,hero_pool_score')
    .in('match_id', matches.map((m) => m.id));
  const stats = (statRows || []) as MonthStat[];
  const profiles = (profileRows || []) as MonthProfile[];

  const last = rankPlayersOfMonth(previous, matches, stats, profiles);
  if (last.winner) return { ...last, soFar: false };
  const now = rankPlayersOfMonth(current, matches, stats, profiles);
  return now.winner ? { ...now, soFar: true } : null;
}

const monthName = (month: string) =>
  new Date(month + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function Avatar({ c, size }: { c: MonthCandidate; size: number }) {
  return (
    <RemoteImage src={c.player.image_url} alt={c.player.ign} width={size} height={size}
      className="shrink-0 rounded-full border-2 border-accent object-cover object-top" sizes={`${size}px`}
      fallback={<div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full border-2 border-accent bg-black/40 text-2xl font-black">{c.player.ign.charAt(0).toUpperCase()}</div>} />
  );
}

export default async function PlayerOfMonthSection() {
  let result: Awaited<ReturnType<typeof loadPlayerOfMonth>> = null;
  try { result = await loadPlayerOfMonth(); } catch { result = null; }
  if (!result?.winner) return null;
  const { winner, teamWinners, month, soFar } = result;
  const others = teamWinners.filter((c) => c.player.id !== winner.player.id);

  return (
    <section id="player-of-the-month" aria-labelledby="potm-title" className="dag-reveal mt-16 scroll-mt-24">
      <div className="text-center">
        <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-300">
          {monthName(month)}{soFar ? <> · <T k="potm.soFar" /></> : null}
        </p>
        <h2 id="potm-title" className="mt-2 text-3xl font-black uppercase sm:text-4xl">⭐ <T k="potm.title" /></h2>
        <p className="mt-3 text-sm text-gray-400"><T k="potm.subtitle" /></p>
      </div>

      <Link href={playerPath(winner.player.id, winner.player.ign)} style={themeStyle(winner.player.team)}
        className="dag-shine dag-card dag-press group mx-auto mt-8 flex max-w-2xl flex-col items-center gap-5 rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-950/40 via-[#171213] to-accent-deep/60 p-6 text-center shadow-[0_0_50px_rgba(245,158,11,0.12)] [--accent-glow:rgba(245,158,11,0.4)] sm:flex-row sm:p-8 sm:text-left">
        <Avatar c={winner} size={112} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black uppercase tracking-widest text-accent">{winner.player.team} · {winner.player.role}</p>
          <h3 className="mt-1 break-all text-3xl font-black uppercase">{winner.player.ign}</h3>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs sm:justify-start">
            <span className="rounded-full bg-amber-400/15 px-3 py-1 font-black text-amber-300">{winner.score.toFixed(2)} / 5</span>
            <span className="rounded-full border border-white/15 px-3 py-1 text-gray-300">{winner.summary.assessed} <T k="potm.ratedMatches" /></span>
            <span className="rounded-full border border-white/15 px-3 py-1 text-gray-300">{winner.summary.attendanceRate}% <T k="potm.attendance" /></span>
          </div>
          <p className="mt-4 text-[11px] font-black uppercase tracking-widest text-amber-300 group-hover:text-white"><T k="potm.viewProfile" /> →</p>
        </div>
      </Link>

      {others.length > 0 && (
        <div className="mt-6">
          <p className="mb-3 text-center text-[11px] font-black uppercase tracking-widest text-gray-500"><T k="potm.teamBest" /></p>
          <div className="scroll-row -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
            {others.map((c) => (
              <Link key={c.player.id} href={playerPath(c.player.id, c.player.ign)} style={themeStyle(c.player.team)}
                className="dag-card dag-press flex min-w-[220px] shrink-0 snap-start items-center gap-3 rounded-2xl border border-accent/30 bg-[#151113] p-3 hover:border-accent">
                <Avatar c={c} size={48} />
                <div className="min-w-0">
                  <p className="truncate font-black">{c.player.ign}</p>
                  <p className="truncate text-[11px] text-gray-400">{c.player.team} · {c.score.toFixed(2)}</p>
                </div>
                <Image src={getTeamTheme(c.player.team).logo} alt="" width={28} height={28} className="ml-auto h-7 w-7 shrink-0 object-contain opacity-70" />
              </Link>
            ))}
          </div>
        </div>
      )}
      <p className="mt-4 text-center text-[11px] text-gray-600"><T k="potm.rule" /></p>
    </section>
  );
}
