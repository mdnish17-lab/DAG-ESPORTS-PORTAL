import Link from 'next/link';
import { createPublicClient } from './supabase-public';
import { rankPlayersOfMonth, malaysiaMonth, monthBounds, type MonthStat, type MonthProfile, type MonthMatch } from './playerOfMonth';
import { themeStyle, TEAM_DIVISIONS } from './teamTheme';
import { playerPath } from './site';
import RemoteImage from './RemoteImage';
import TeamLogo from './TeamLogo';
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
  const { data: statRows } = matches.length ? await supabase.from('public_match_player_stats')
    .select('match_id,ign,status,kills,deaths,assists,mechanics_score,macro_score,communication_score,role_execution_score,discipline_score,hero_pool_score')
    .in('match_id', matches.map((m) => m.id)) : { data: [] };
  const stats = (statRows || []) as MonthStat[];
  const profiles = (profileRows || []) as MonthProfile[];

  // Use one common award month for both divisions. If neither division has a
  // qualifying player last month, show current-month standings instead.
  const rankDivisions = (month: string) => Object.entries(TEAM_DIVISIONS).map(([division, names]) => {
    const teams: readonly string[] = names;
    return { division, ...rankPlayersOfMonth(month, matches.filter(m => teams.includes(m.team)), stats, profiles.filter(p => teams.includes(p.team))) };
  });
  const last = rankDivisions(previous);
  if (last.some(d => d.winner)) return { month: previous, divisions: last, soFar: false };
  return { month: current, divisions: rankDivisions(current), soFar: true };
}

const monthName = (month: string) =>
  new Date(month + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const DIVISION_STYLE: Record<string, { icon: string; c: string; c2: string }> = {
  'Men Division': { icon: '♂', c: '#ffbf24', c2: '#7a4a00' },
  'Ladies Division': { icon: '♀', c: '#ff6eb4', c2: '#7c1d4f' },
};

export default async function PlayerOfMonthSection() {
  let result: Awaited<ReturnType<typeof loadPlayerOfMonth>> | null = null;
  try { result = await loadPlayerOfMonth(); } catch { return null; }
  if (!result) return null;
  const { month, soFar, divisions } = result;
  return (
    <section id="player-of-the-month" aria-labelledby="potm-title" className="dag-reveal mt-16 scroll-mt-24">
      <div className="hm-sh" style={{ ['--hm-c' as string]: '#ffc94a' }}>
        <p>{monthName(month)}{soFar ? <> · <T k="potm.soFar" /></> : null}</p>
        <h2 id="potm-title">⭐ <T k="potm.title" /></h2>
      </div>
      <p className="hm-lead">Separate awards for the Men and Ladies Divisions, based on coach ratings and attendance.</p>
      <div className="hm-potms">
        {divisions.map(({ division, winner, teamWinners }) => {
          const st = DIVISION_STYLE[division] || DIVISION_STYLE['Men Division'];
          const vars = { ['--pc' as string]: st.c, ['--pc2' as string]: st.c2 };
          const others = teamWinners.filter((c) => c.player.id !== winner?.player.id);
          return (
            <div key={division} className="min-w-0">
              {winner ? (
                <Link href={playerPath(winner.player.id, winner.player.ign)} className="hm-potm" style={vars}>
                  <span className="hm-pdiv">{st.icon} {division}</span>
                  <span className="hm-pav">
                    {winner.player.ign.charAt(0).toUpperCase()}
                    {winner.player.image_url && <RemoteImage src={winner.player.image_url} alt={winner.player.ign} width={92} height={92} sizes="92px" fallback={null} />}
                  </span>
                  <div className="hm-pinfo">
                    <p className="hm-pk">{monthName(month)}</p>
                    <b className="nm">{winner.player.ign}</b>
                    <small>{winner.player.role} · {winner.player.team}</small>
                    <div className="hm-pst">
                      <span><b>{winner.score.toFixed(2)}</b>score</span>
                      <span><b>{winner.summary.assessed}</b><T k="potm.ratedMatches" /></span>
                      <span><b>{winner.summary.attendanceRate}%</b><T k="potm.attendance" /></span>
                    </div>
                  </div>
                  <span className="hm-plogo"><TeamLogo team={winner.player.team} size={52} alt={winner.player.team + ' logo'} className="h-full w-full ring-0" /></span>
                </Link>
              ) : (
                <div className="hm-potm hm-pnone" style={vars}>
                  <span className="hm-pdiv">{st.icon} {division}</span>
                  <div><b>Coming soon</b><small>No qualifying player for this month yet.</small></div>
                </div>
              )}
              {others.length > 0 && (
                <div className="hm-tbest" style={vars} aria-label={`${division}: best in each team`}>
                  {others.map((c) => (
                    <Link key={c.player.id} href={playerPath(c.player.id, c.player.ign)} className="hm-tb" style={themeStyle(c.player.team)}>
                      {c.player.image_url
                        ? <RemoteImage src={c.player.image_url} alt="" width={30} height={30} fallback={<span className="ini">{c.player.ign.charAt(0).toUpperCase()}</span>} />
                        : <span className="ini">{c.player.ign.charAt(0).toUpperCase()}</span>}
                      <span><b>{c.player.ign}</b> <small>{c.player.team.replace('DAG ', '')} · {c.score.toFixed(2)}</small></span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-center text-[11px] text-gray-400"><T k="potm.rule" /></p>
    </section>
  );
}
