import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { createPublicClient } from '../../../lib/supabase-public';
import { getTeamTheme, themeStyle } from '../../../lib/teamTheme';
import { playerIdFromParam, playerPath, teamHref, SITE_NAME } from '../../../lib/site';
import { weeklyReviewsFromMatches, formatWeek, WEEKLY_METRICS } from '../../../lib/weeklyKpi';
import {
  summarizePlayer, matchEvaluation, evaluationBand, isStaffRole,
  COACH_RATING_WEIGHT, ATTENDANCE_WEIGHT, type PlayerStatRow,
} from '../../../lib/playerSummary';
import type { ImprovementTarget } from '../../../lib/improvementTargets';
import RemoteImage from '../../../lib/RemoteImage';
import Ring from '../../../lib/Ring';
import { T, LangToggle } from '../../../lib/i18n';
import WeeklyPerformanceChart from '../../evaluation/WeeklyPerformanceChart';

// Public, cached profile. Refreshed at most every 5 minutes.
export const revalidate = 300;

type Params = { params: Promise<{ id: string }> };
type Profile = {
  id: number; team: string; ign: string; role: string; main_hero: string | null;
  image_url: string | null; achievements: string | null; full_name: string | null;
};
type MatchRow = {
  id: number; match_date: string; opponent_name: string; match_type: string | null;
  result: string | null; dag_score: number | null; opponent_score: number | null;
};

// Shared by generateMetadata and the page within one request.
const loadProfile = cache(async (id: number): Promise<Profile | null> => {
  const { data } = await createPublicClient().from('public_player_profiles')
    .select('id,team,ign,role,main_hero,image_url,achievements,full_name').eq('id', id).maybeSingle();
  return (data as Profile | null) ?? null;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const id = playerIdFromParam((await params).id);
  const player = id ? await loadProfile(id) : null;
  if (!player) return { title: `Player not found | ${SITE_NAME}` };
  const title = `${player.ign} — ${player.team} ${player.role}`;
  const description = `${player.ign} plays ${player.role} for ${player.team} (DAG Esports).`
    + (player.main_hero ? ` Signature hero: ${player.main_hero}.` : '')
    + ' Attendance, coach evaluation, weekly KPI graph and recent matches.';
  const image = player.image_url || getTeamTheme(player.team).logo;
  return {
    title,
    description,
    alternates: { canonical: playerPath(player.id, player.ign) },
    openGraph: { title, description, type: 'profile', images: [{ url: image, alt: `${player.ign}, ${player.team}` }] },
    twitter: { card: 'summary', title, description, images: [image] },
  };
}

const formatDate = (value: string) => {
  const d = new Date(value + 'T12:00:00Z');
  return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

export default async function PlayerProfilePage({ params }: Params) {
  const raw = (await params).id;
  const id = playerIdFromParam(raw);
  if (!id) notFound();
  const player = await loadProfile(id);
  if (!player) notFound();
  // Keep one address per player, e.g. /player/12-nishikudo, even after an IGN change.
  const canonical = playerPath(player.id, player.ign);
  if (`/player/${raw}` !== canonical) permanentRedirect(canonical);

  const supabase = createPublicClient();
  const [{ data: matchRows }, { data: reports }, { data: targets }] = await Promise.all([
    supabase.from('matches').select('id,match_date,opponent_name,match_type,result,dag_score,opponent_score')
      .eq('team', player.team).eq('status', 'completed').order('match_date', { ascending: false }),
    supabase.from('weekly_player_reports').select('id,week_start,coach_comment,improvements')
      .eq('player_id', player.id).eq('team', player.team).order('week_start', { ascending: false }).limit(4),
    supabase.from('weekly_player_targets').select('id,player_id,team,week_start,metric_key,target_score,focus_note')
      .eq('player_id', player.id).eq('team', player.team).order('week_start', { ascending: false }).limit(100),
  ]);
  const matches = (matchRows || []) as MatchRow[];
  const matchById = new Map(matches.map((m) => [m.id, m]));
  const ids = matches.map((m) => m.id);

  let stats: PlayerStatRow[] = [];
  if (ids.length > 0) {
    const { data } = await supabase.from('public_match_player_stats')
      .select('id,match_id,ign,status,kills,deaths,assists,mechanics_score,macro_score,communication_score,role_execution_score,discipline_score,hero_pool_score')
      .eq('ign', player.ign).in('match_id', ids).order('id', { ascending: false });
    stats = (data || []) as PlayerStatRow[];
  }

  const staff = isStaffRole(player.role);
  const summary = summarizePlayer(stats, ids.length);
  const band = summary.overallEvaluation == null ? null : evaluationBand(summary.overallEvaluation);
  const matchDates = Object.fromEntries(matches.map((m) => [m.id, m.match_date]));
  const weekly = weeklyReviewsFromMatches(stats, matchDates, player.id, player.team);
  const recent = [...stats]
    .sort((a, b) => (matchById.get(b.match_id)?.match_date || '').localeCompare(matchById.get(a.match_id)?.match_date || ''))
    .slice(0, 8);
  const theme = getTeamTheme(player.team);
  const achievements = (player.achievements || '').split('\n').map((a) => a.trim()).filter(Boolean);

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0a0508] px-4 pb-24 pt-6 text-white sm:px-6 sm:pt-10" style={themeStyle(player.team)}>
      <div className="relative z-10 mx-auto w-full max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="inline-flex min-h-9 items-center hover:text-accent"><T k="nav.home" /></Link>
          <span aria-hidden="true">/</span>
          <Link href={teamHref('/roster', player.team)} className="inline-flex min-h-9 items-center hover:text-accent"><T k="player.rosterOf" vars={{ team: player.team }} /></Link>
          <span aria-hidden="true">/</span>
          <span className="text-gray-200">{player.ign}</span>
          <LangToggle className="ml-auto" />
        </nav>

        <header className="relative overflow-hidden rounded-3xl border border-accent/30 bg-accent-deep/80 p-5 shadow-[0_10px_50px_var(--accent-glow-soft)] sm:p-8">
          <Image src={theme.logo} alt="" width={220} height={220} aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 object-contain opacity-15 sm:h-56 sm:w-56" />
          <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <RemoteImage src={player.image_url} alt={player.ign} width={128} height={128} priority
              className="h-28 w-28 shrink-0 rounded-full border-4 border-accent object-cover object-top shadow-xl sm:h-32 sm:w-32"
              fallback={<div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-accent bg-black/40 text-5xl font-black sm:h-32 sm:w-32">{player.ign.charAt(0).toUpperCase()}</div>} />
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.3em] text-accent">{player.team}</p>
              <h1 className="mt-1 break-all text-4xl font-black uppercase sm:text-5xl">{player.ign}</h1>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <span className="rounded-full border border-accent/50 bg-accent/10 px-3 py-1 text-xs font-black uppercase tracking-widest text-accent">{player.role}</span>
                {player.main_hero && <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-bold text-gray-200"><T k="player.signature" />: {player.main_hero}</span>}
              </div>
              {player.full_name && <p className="mt-3 text-sm text-gray-300">{player.full_name}</p>}
            </div>
          </div>
        </header>

        <section aria-label="Season summary" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="flex flex-col items-center rounded-2xl border border-gray-800 bg-[#141114]/90 p-4 text-center">
            <h2 className="mb-3 text-[11px] font-black uppercase tracking-widest text-gray-400"><T k="player.attendance" /></h2>
            <Ring value={summary.attendanceRate} size={92} />
            <p className="mt-2 text-xs text-gray-500">{summary.attended} / {ids.length} matches</p>
          </div>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-800 bg-[#141114]/90 p-4 text-center">
            <h2 className="mb-1 text-[11px] font-black uppercase tracking-widest text-gray-400"><T k="player.matchesPlayed" /></h2>
            <p className="text-5xl font-black">{summary.played}</p>
            <p className="mt-2 text-[11px] text-gray-500">{summary.benched} benched · {summary.absent} absent</p>
          </div>
          {!staff && (
            <div className={`col-span-2 flex flex-col items-center justify-center rounded-2xl border p-4 text-center lg:col-span-1 ${band?.bg || 'border-gray-700 bg-gray-900/40'}`}>
              <h2 className="mb-1 text-[11px] font-black uppercase tracking-widest text-gray-300"><T k="player.overall" /></h2>
              {band && summary.overallEvaluation != null ? (
                <>
                  <p className={`text-4xl font-black ${band.color}`}>{summary.overallEvaluation.toFixed(1)}<span className="text-lg text-white/50"> / 5</span></p>
                  <p className={`mt-1 text-xs font-black uppercase ${band.color}`}>{band.label}</p>
                  <p className="mt-1 text-[10px] text-gray-400">Coach {(summary.coachAvg ?? 0).toFixed(1)} ({Math.round(COACH_RATING_WEIGHT * 100)}%) · Attendance ({Math.round(ATTENDANCE_WEIGHT * 100)}%)</p>
                </>
              ) : <p className="text-sm font-bold text-gray-300"><T k="player.notRated" /></p>}
            </div>
          )}
          {!staff && (
            <div className="col-span-2 flex flex-col items-center justify-center rounded-2xl border border-gray-800 bg-[#141114]/90 p-4 text-center lg:col-span-1">
              <h2 className="mb-2 text-[11px] font-black uppercase tracking-widest text-gray-400">K / D / A</h2>
              <p className="text-2xl font-black"><span className="text-green-400">{summary.totalKills}</span> / <span className="text-red-400">{summary.totalDeaths}</span> / <span className="text-blue-400">{summary.totalAssists}</span></p>
            </div>
          )}
        </section>

        {!staff && (
          <WeeklyPerformanceChart playerName={player.ign} reviews={weekly}
            targets={(targets || []) as ImprovementTarget[]} loading={false} error="" />
        )}

        {achievements.length > 0 && (
          <section className="mt-8 rounded-2xl border border-yellow-900/40 bg-[#171317]/90 p-5 sm:p-6">
            <h2 className="text-lg font-black uppercase text-yellow-300">🏆 <T k="player.achievements" /></h2>
            <ul className="mt-3 space-y-2 text-sm text-gray-200">
              {achievements.map((a, i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-yellow-500">◆</span>{a}</li>)}
            </ul>
          </section>
        )}

        {!staff && (reports || []).length > 0 && (
          <section className="mt-8 rounded-2xl border border-accent/30 bg-[#131013]/90 p-5 sm:p-6">
            <h2 className="text-lg font-black uppercase"><T k="player.reports" /></h2>
            <div className="mt-4 space-y-4">
              {(reports || []).map((report) => (
                <article key={report.id} className="rounded-xl border border-gray-800 bg-[#101010] p-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-accent"><T k="player.weekOf" /> {formatWeek(report.week_start)}</h3>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-200">{report.coach_comment}</p>
                  {report.improvements && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-yellow-200/90"><span className="font-bold text-yellow-400"><T k="player.toImprove" /> </span>{report.improvements}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-black uppercase tracking-wider"><T k="player.recent" /></h2>
          {recent.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-700 p-5 text-sm text-gray-400"><T k="player.noMatches" /></p>
          ) : (
            <ul className="flex flex-col gap-3">
              {recent.map((row) => {
                const match = matchById.get(row.match_id);
                const rating = matchEvaluation(row);
                const result = match?.result || '';
                return (
                  <li key={row.id ?? row.match_id} className="flex items-center gap-3 rounded-xl border border-gray-800 bg-[#141114]/90 p-3 sm:p-4">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black ${result === 'WIN' ? 'bg-green-600' : result === 'LOSS' ? 'bg-red-600' : 'bg-yellow-600'}`}>
                      {result === 'WIN' ? 'W' : result === 'LOSS' ? 'L' : 'D'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">vs {match?.opponent_name || 'Unknown'}</p>
                      <p className="text-xs text-gray-400">{match ? formatDate(match.match_date) : ''}{match?.match_type ? ` · ${match.match_type}` : ''}{match ? ` · ${match.dag_score ?? 0}-${match.opponent_score ?? 0}` : ''}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      {row.status === 'absent' ? <span className="text-xs font-bold text-red-300"><T k="player.absent" /></span>
                        : row.status === 'bench' ? <span className="text-xs font-bold text-yellow-300"><T k="player.benched" /></span>
                        : rating != null ? <><p className={`text-lg font-black ${evaluationBand(rating).color}`}>{rating.toFixed(2)}</p><p className="text-[10px] text-gray-500">{row.kills ?? 0}/{row.deaths ?? 0}/{row.assists ?? 0}</p></>
                        : <span className="text-xs text-gray-500"><T k="player.unrated" /></span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-gray-500">KPI categories: {WEEKLY_METRICS.map((m) => `${m.label} ${Math.round(m.weight * 100)}%`).join(' · ')}</p>
        </section>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href={teamHref('/evaluation', player.team)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-accent bg-accent/15 text-sm font-black uppercase text-accent hover:bg-accent/25"><T k="player.teamEvals" /></Link>
          <Link href={teamHref('/roster', player.team)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-700 text-sm font-black uppercase text-gray-200 hover:border-accent"><T k="player.backRoster" /></Link>
        </div>
      </div>
    </main>
  );
}
