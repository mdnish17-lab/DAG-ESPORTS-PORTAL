"use client";

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { getTeamTheme } from '../../lib/teamTheme';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { CardGridSkeleton, LoadError } from '../../lib/PageStates';
import WeeklyPerformanceChart from './WeeklyPerformanceChart';
import { type ImprovementTarget } from '../../lib/improvementTargets';
import { WEEKLY_METRICS, weeklyReviewsFromMatches, formatWeek, type WeeklyReview } from '../../lib/weeklyKpi';
import {
  summarizePlayer, matchEvaluation, evaluationBand, metricAverages, isStaffRole as isStaffRoleName,
  COACH_RATING_WEIGHT, ATTENDANCE_WEIGHT, type PlayerSummary,
} from '../../lib/playerSummary';
import { playerPath } from '../../lib/site';
import { useT } from '../../lib/i18n';
import KpiRadar from '../../lib/KpiRadar';

const CURRENT = '/evaluation';

const isStaffRole = (p: any) => isStaffRoleName(p.role);

export default function EvaluationPage() {
  const t = useT();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam();
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [roster, setRoster] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [playerMatches, setPlayerMatches] = useState<any[]>([]);
  const [summary, setSummary] = useState<PlayerSummary | null>(null);
  const [totalTeamMatches, setTotalTeamMatches] = useState(0);
  const [matchIds, setMatchIds] = useState<number[]>([]);
  const [matchDates, setMatchDates] = useState<Record<number, string>>({});
  const [loadingStats, setLoadingStats] = useState(false);
  const selectionRequest = useRef(0);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [coachWeeklyReports, setCoachWeeklyReports] = useState<Array<{ id: number; week_start: string; coach_comment: string; improvements: string }>>([]);
  const [improvementTargets, setImprovementTargets] = useState<ImprovementTarget[]>([]);
  const [staffAttendance, setStaffAttendance] = useState<Record<string, { attended: number; absent: number; rate: number; lastReason: string }>>({});

  useEffect(() => {
    if (!teamReady) return;
    let cancelled = false;

    async function fetchAll() {
      setLoading(true);
      setLoadError('');
      const [{ data: rosterData, error: rErr }, { data: matchRows, error: mErr }] = await Promise.all([
        supabase.from('public_player_profiles').select('*').eq('team', activeTeam).order('id'),
        supabase.from('matches').select('id,match_date').eq('team', activeTeam).eq('status', 'completed'),
      ]);
      if (rErr || mErr) {
        if (!cancelled) { setLoadError((rErr || mErr)!.message); setLoading(false); }
        return;
      }
      const ids = (matchRows || []).map((m: any) => m.id);

      // Management attendance (coach / manager) — one query for all staff
      const staffMembers = (rosterData || []).filter(isStaffRole);
      const att: Record<string, { attended: number; absent: number; rate: number; lastReason: string }> = {};
      if (staffMembers.length > 0 && ids.length > 0) {
        const { data: rows, error: aErr } = await supabase
          .from('public_match_player_stats')
          .select('ign, status, match_id')
          .in('match_id', ids)
          .in('ign', staffMembers.map((s: any) => s.ign))
          .order('id', { ascending: false });
        if (aErr) console.error('Staff attendance error:', aErr);
        staffMembers.forEach((s: any) => {
          const mine = (rows || []).filter((r: any) => r.ign === s.ign);
          const attended = mine.filter((r: any) => !r.status || r.status === 'played' || r.status === 'bench').length;
          const absentRows = mine.filter((r: any) => r.status === 'absent');
          att[s.ign] = {
            attended,
            absent: absentRows.length,
            rate: Math.round((attended / ids.length) * 100),
            lastReason: '',
          };
        });
      }

      if (cancelled) return;
      setRoster(rosterData || []);
      setMatchIds(ids);
      setMatchDates(Object.fromEntries((matchRows || []).map((m: any) => [m.id, m.match_date])));
      setTotalTeamMatches(ids.length);
      setStaffAttendance(att);
      setLoading(false);
    }

    selectionRequest.current += 1;
    setSelectedPlayer(null);
    setPlayerMatches([]);
    setWeeklyReviews([]);
    setCoachWeeklyReports([]);
    setImprovementTargets([]);
    setSummary(null);
    fetchAll();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  // There is no separate weekly evaluation form. Match assessments are the
  // single source of truth and are averaged by their real match dates below.

  const getEvaluationStatus = evaluationBand;

  const handlePlayerClick = async (player: any) => {
    const request = ++selectionRequest.current;
    if (selectedPlayer?.id === player.id) { setSelectedPlayer(null); setPlayerMatches([]); setWeeklyReviews([]); setCoachWeeklyReports([]); setImprovementTargets([]); setSummary(null); setLoadingStats(false); return; }
    setSelectedPlayer(player);
    setSummary(null);
    // On phones the details open below the player grid, so bring them into view.
    window.requestAnimationFrame(() => {
      document.getElementById('player-evaluation-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    setWeeklyReviews([]);
    setCoachWeeklyReports([]);
    setImprovementTargets([]);
    setLoadingStats(true);

    // Weekly narrative reports are separate from the automatic numeric KPI graph.
    // Anonymous visitors can read coach-approved reports for this player only.
    void supabase.from('weekly_player_reports')
      .select('id,week_start,coach_comment,improvements')
      .eq('player_id', player.id).eq('team', activeTeam)
      .order('week_start', { ascending: false }).limit(12)
      .then(({ data, error }) => {
        if (request !== selectionRequest.current) return;
        if (error && !['PGRST205', '42P01'].includes(error.code || '')) console.warn('Coach reports unavailable:', error.message);
        setCoachWeeklyReports(data || []);
      });

    // Goals are deliberately published alongside weekly comments and the KPI chart.
    // The public view exposes only approved target scores and non-sensitive focus notes.
    void supabase.from('weekly_player_targets')
      .select('id,player_id,team,week_start,metric_key,target_score,focus_note')
      .eq('player_id', player.id).eq('team', activeTeam)
      .order('week_start', { ascending: false }).limit(100)
      .then(({ data, error }) => {
        if (request !== selectionRequest.current) return;
        if (error) console.warn('Improvement targets unavailable:', error.message);
        setImprovementTargets((data || []) as ImprovementTarget[]);
      });

    let allStats: any[] = [];
    if (matchIds.length > 0) {
      const { data, error } = await supabase
        .from('public_match_player_stats')
        .select('*')
        .eq('ign', player.ign)
        .in('match_id', matchIds)
        .order('id', { ascending: false });
      if (error) console.error('Stats error:', error);
      allStats = data || [];
    }
    if (request !== selectionRequest.current) return;

    setWeeklyReviews(weeklyReviewsFromMatches(allStats, matchDates, Number(player.id), activeTeam));

    setSummary(summarizePlayer(allStats, totalTeamMatches));

    if (allStats.length > 0) {
      const last5 = allStats.slice(0, 5);
      const { data: matchesData, error: mErr } = await supabase.from('matches').select('*').in('id', last5.map((s) => s.match_id));
      if (mErr) console.error('Matches error:', mErr);
      if (request !== selectionRequest.current) return;

      setPlayerMatches(last5.map((stat) => {
        const m = matchesData?.find((m) => m.id === stat.match_id);
        return { ...stat, match: m || null, matchEvaluation: matchEvaluation(stat) };
      }));
    } else {
      setPlayerMatches([]);
    }
    setLoadingStats(false);
  };

  const playersOnly = roster.filter((p) => !isStaffRole(p));
  const staffOnly = roster.filter(isStaffRole);

  const avatar = (p: any, size: number) => (
    <span className="tp-av">
      {p.ign ? p.ign.charAt(0).toUpperCase() : '?'}
      {p.image_url && <RemoteImage src={p.image_url} alt="" width={size} height={size} fallback={null} />}
    </span>
  );
  const nextWeekOf = (weekStart: string) => {
    const d = new Date(weekStart + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + 7);
    return d.toISOString().slice(0, 10);
  };
  const resultClass = (r?: string) => (r === 'WIN' ? 'win' : r === 'LOSS' ? 'loss' : 'draw');

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.evaluation')} current={CURRENT}>
      <div className="tp-h" style={{ marginTop: 4 }}>{t('eval.title')}</div>
      <p className="tp-hint">{t('eval.hint')}</p>
      {loading ? (
        <CardGridSkeleton count={5} label={t('state.loading')} />
      ) : loadError ? (
        <LoadError what={t('eval.title')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
      ) : playersOnly.length === 0 ? (
        <div className="tp-empty">
          <Image src={getTeamTheme(activeTeam).logo} alt="" width={104} height={104} />
          <div><b>{t('eval.empty', { team: activeTeam })}</b><span>Ratings appear here once players are added and rated.</span></div>
        </div>
      ) : (
        <div className="tp-pick" role="group" aria-label="Choose a player">
          {playersOnly.map((player) => (
            <button type="button" key={player.id} className="tp-pk" onClick={() => handlePlayerClick(player)} aria-pressed={selectedPlayer?.id === player.id}>
              {avatar(player, 92)}
              <b>{player.ign}</b>
              <small>{player.role}</small>
            </button>
          ))}
        </div>
      )}

      {selectedPlayer !== null && (() => {
        const overallStatus = summary?.overallEvaluation == null ? null : getEvaluationStatus(summary.overallEvaluation);
        const averages = metricAverages(playerMatches);
        return (
          <div id="player-evaluation-detail" className="tp-pdet">
            <div className="tp-phead">
              {avatar(selectedPlayer, 112)}
              <div style={{ minWidth: 0 }}>
                <b>{selectedPlayer.ign}</b>
                <small>{selectedPlayer.role}{selectedPlayer.main_hero ? ` · Signature hero: ${selectedPlayer.main_hero}` : ''}</small>
              </div>
              <Link href={playerPath(selectedPlayer.id, selectedPlayer.ign)} className="tp-fp">{t('eval.fullProfile')} →</Link>
              <button type="button" className="tp-close" onClick={() => setSelectedPlayer(null)} aria-label={t('eval.close')}>✕</button>
            </div>

            {loadingStats ? (
              <p className="py-12 text-center font-bold uppercase tracking-widest text-accent animate-pulse">Calculating metrics...</p>
            ) : summary ? (
              <>
                <div className="tp-tiles four">
                  <div className="tp-tile"><p>{t('eval.attendance')}</p><b>{summary.attendanceRate}%</b>
                    <small>{summary.attended}/{totalTeamMatches} matches · {summary.absent} absent · {summary.benched} benched</small></div>
                  <div className="tp-tile"><p>{t('eval.matchesPlayed')}</p><b>{summary.played}</b></div>
                  <div className="tp-tile rate"><p>{t('eval.overall')}</p>
                    {overallStatus ? (
                      <>
                        <b className={overallStatus.color}>{(summary.overallEvaluation ?? 0).toFixed(1)}<span className="tp-of">/5</span></b>
                        <small>{overallStatus.label} · Coach {(summary.coachAvg ?? 0).toFixed(1)} ({Math.round(COACH_RATING_WEIGHT * 100)}%) · Attendance ({Math.round(ATTENDANCE_WEIGHT * 100)}%)</small>
                      </>
                    ) : (
                      <><b className="sm">{t('eval.notRated')}</b><small>{t('eval.notRatedHint')}</small></>
                    )}
                  </div>
                  <div className="tp-tile"><p>{t('eval.kda')}</p>
                    <b className="tp-kda"><span className="k">{summary.totalKills}</span>/<span className="d">{summary.totalDeaths}</span>/<span className="a">{summary.totalAssists}</span></b>
                    <small>kills / deaths / assists</small></div>
                </div>

                {summary.assessed > 0 && (
                  <>
                    <div className="tp-h">KPI profile <small>last 5 matches</small></div>
                    <div className="tp-kpibox">
                      <KpiRadar player={averages} label={selectedPlayer.ign} size={280} />
                      <div className="tp-kpil">
                        {WEEKLY_METRICS.map((m) => {
                          const v = averages[m.key];
                          return (
                            <div key={m.key}><span>{m.label}</span><i><s style={{ width: `${v == null ? 0 : (v / 5) * 100}%` }} /></i><b>{v == null ? '—' : v.toFixed(1)}</b></div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                <div className="tp-chart">
                  <WeeklyPerformanceChart playerName={selectedPlayer.ign} reviews={weeklyReviews} targets={improvementTargets} loading={loadingStats} error={''} />
                </div>

                <div className="tp-h">{t('eval.reports')} <small>written by approved coaches</small></div>
                {coachWeeklyReports.length === 0 ? (
                  <p className="tp-none">No weekly coach reports have been published for this player yet.</p>
                ) : (
                  <div className="grid gap-2.5">
                    {coachWeeklyReports.map((report) => {
                      const nextWeek = nextWeekOf(report.week_start);
                      const linked = improvementTargets.filter((target) => target.week_start === nextWeek);
                      return (
                        <article key={report.id} className="tp-rep">
                          <p className="tp-wk">Week of {formatWeek(report.week_start)}</p>
                          <div className="tp-rq"><p className="tp-q">Coach comments</p><p>{report.coach_comment}</p></div>
                          <div className="tp-rq imp"><p className="tp-q">What to improve</p><p>{report.improvements}</p></div>
                          {linked.length > 0 && (
                            <div className="tp-tg">
                              <p className="tp-q">Next-week targets · {formatWeek(nextWeek)}</p>
                              {linked.map((target) => (
                                <span key={target.id}>{WEEKLY_METRICS.find((m) => m.key === target.metric_key)?.label || target.metric_key}: {Number(target.target_score).toFixed(1)}/5</span>
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="tp-h">{t('eval.breakdown')} <small>latest 5</small></div>
                {playerMatches.length === 0 ? <p className="tp-none">No match records yet.</p> : (
                  <div className="tp-bd">
                    {playerMatches.map((log) => {
                      const matchStatus = log.matchEvaluation === null ? null : getEvaluationStatus(log.matchEvaluation);
                      const isAbsent = log.status === 'absent';
                      const isBench = log.status === 'bench';
                      return (
                        <div key={log.id} className="tp-bdr">
                          <div className="tp-bdt">
                            <div style={{ minWidth: 0 }}>
                              <b>DAG vs {log.match?.opponent_name}</b>
                              <small>{log.match?.match_type || 'Scrim'}</small>
                            </div>
                            <div className="flex gap-1.5">
                              <span className={`tp-st ${isAbsent ? 'absent' : isBench ? 'bench' : 'played'}`}>{isAbsent ? 'Absent' : isBench ? 'Benched' : 'Played'}</span>
                              {log.match?.result && <span className={`tp-st ${resultClass(log.match.result)}`}>{log.match.result}</span>}
                            </div>
                          </div>
                          {isAbsent ? (
                            <p className="tp-gk">Absent (reason available to authorized management only)</p>
                          ) : isBench ? (
                            <p className="tp-gk">Benched (did not play)</p>
                          ) : (
                            <>
                              <p className="tp-gk">Game KDA <b>{log.kills}/{log.deaths}/{log.assists}</b> · Match eval{' '}
                                {matchStatus ? <b className={matchStatus.color}>{log.matchEvaluation.toFixed(2)} {matchStatus.label}</b> : <b>not rated (legacy match)</b>}
                              </p>
                              <div className="tp-mini">
                                {WEEKLY_METRICS.map((metric) => (
                                  <span key={metric.key}>{metric.label}
                                    <b>{typeof log[metric.key] === 'number' && log[metric.key] >= 1 && log[metric.key] <= 5 ? log[metric.key] : '—'}</b>
                                  </span>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : null}
          </div>
        );
      })()}

      {!loading && staffOnly.length > 0 && (
        <>
          <div className="tp-h gold">★ {t('eval.staffAttendance')} <small>across {totalTeamMatches} completed match{totalTeamMatches === 1 ? '' : 'es'}</small></div>
          <div className="tp-staffg">
            {staffOnly.map((s) => {
              const a = staffAttendance[s.ign] || { attended: 0, absent: 0, rate: 0, lastReason: '' };
              return (
                <div key={s.id} className="tp-sa">
                  <div className="tp-ring" style={{ ['--v' as string]: a.rate } as CSSProperties}><b>{a.rate}%</b></div>
                  <div style={{ minWidth: 0 }}>
                    <b>{s.ign}</b>
                    <small>{s.role}</small>
                    <small>{a.attended}/{totalTeamMatches} matches{a.absent > 0 ? ` · ${a.absent} absent` : ''}</small>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </TeamPageShell>
  );
}
