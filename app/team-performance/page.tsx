"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import CountUp from '../../lib/CountUp';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { ListSkeleton, LoadError } from '../../lib/PageStates';
import { useT } from '../../lib/i18n';
import Image from 'next/image';
import { getTeamTheme } from '../../lib/teamTheme';
import { isStaffRole } from '../../lib/playerSummary';

const CURRENT = '/team-performance';

// Match dates are calendar dates (YYYY-MM-DD); read them at noon UTC so no
// visitor time zone can shift them to the previous or next day.
const asDate = (dateString: string) => new Date(dateString + 'T12:00:00Z');
const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = asDate(dateString);
  return isNaN(date.getTime()) ? dateString : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};


export default function TeamPerformancePage() {
  const t = useT();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [playerCount, setPlayerCount] = useState(0);
  const [matches, setMatches] = useState<any[]>([]);
  const [expandedReview, setExpandedReview] = useState<number | null>(null);
  const [expandedScreenshots, setExpandedScreenshots] = useState<number | null>(null);

  useEffect(() => {
    if (!teamReady) return;
    let cancelled = false;
    async function fetchDashboardData() {
      setLoading(true);
      setLoadError('');
      // Both requests run in parallel.
      const [players, matchRes] = await Promise.all([
        supabase.from('public_player_profiles').select('role').eq('team', activeTeam),
        supabase.from('matches')
          .select('id,match_date,match_time,match_type,status,result,opponent_name,dag_score,opponent_score,match_review,result_screenshots')
          .eq('team', activeTeam).order('match_date', { ascending: false }),
      ]);
      if (cancelled) return;
      const error = players.error || matchRes.error;
      if (error) setLoadError(error.message);
      // Players only: coaches and managers are not counted in the roster number.
      setPlayerCount((players.data || []).filter((p: { role: string | null }) => !isStaffRole(p.role)).length);
      setMatches(matchRes.data || []);
      setExpandedReview(null);
      setExpandedScreenshots(null);
      setLoading(false);
    }
    void fetchDashboardData();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  const completedMatches = matches.filter((m) => m.status === 'completed');

  const matchesPlayed = completedMatches.length;
  const totalWins = completedMatches.filter((m) => m.result === 'WIN').length;
  const totalLosses = completedMatches.filter((m) => m.result === 'LOSS').length;
  const winRate = matchesPlayed > 0 ? Math.round((totalWins / matchesPlayed) * 100) : 0;
  const recentForm = completedMatches.slice(0, 5);

  const getScreenshots = (match: any) => {
    if (!match.result_screenshots) return [];
    return match.result_screenshots.split('\n').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
  };

  const formLetter = (r: string) => (r === 'WIN' ? 'W' : r === 'LOSS' ? 'L' : 'D');
  const formClass = (r: string) => (r === 'WIN' ? 'w' : r === 'LOSS' ? 'l' : 'd');

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.performance')} current={CURRENT}>
      {loading ? <ListSkeleton rows={4} label={t('state.loading')} />
        : loadError ? <LoadError what={t('section.performance')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
        : <>
        <div className="tp-tiles five">
          <div className="tp-tile"><p>{t('perf.roster')}</p><b><CountUp value={playerCount} /></b><small>{playerCount === 1 ? 'player' : 'players'}</small></div>
          <div className="tp-tile"><p>{t('perf.played')}</p><b><CountUp value={matchesPlayed} /></b><small>completed</small></div>
          <div className="tp-tile win"><p>{t('perf.wins')}</p><b><CountUp value={totalWins} /></b></div>
          <div className="tp-tile loss"><p>{t('perf.losses')}</p><b><CountUp value={totalLosses} /></b></div>
          <div className="tp-tile rate"><p>{t('perf.winRate')}</p>
            <div className="tp-ring" style={{ ['--v' as string]: winRate } as CSSProperties}><b><CountUp value={winRate} suffix="%" /></b></div>
          </div>
        </div>

        <div className="tp-h">{t('perf.form')} <small>{t('perf.latestFirst')}</small></div>
        {recentForm.length === 0 ? <p className="tp-none">No results yet.</p> : (
          <div className="tp-form">
            {recentForm.map((m) => (
              <span key={m.id} className={`tp-fd ${formClass(m.result)}`} title={`${m.opponent_name} (${m.dag_score}-${m.opponent_score})`}>{formLetter(m.result)}</span>
            ))}
          </div>
        )}

        <div className="tp-h">{t('perf.history')}</div>
        {completedMatches.length === 0 ? (
          <div className="tp-empty">
            <Image src={getTeamTheme(activeTeam).logo} alt="" width={104} height={104} />
            <div><b>{t('perf.noHistory')}</b><span>Results appear here after each match.</span></div>
          </div>
        ) : (
          <div className="tp-matches">
            {completedMatches.map((match) => {
              const screenshots = getScreenshots(match);
              const r = match.result === 'WIN' ? 'win' : match.result === 'LOSS' ? 'loss' : 'draw';
              return (
                <div key={match.id} className={`tp-mh ${r}`}>
                  <div className="tp-mtop">
                    <span className="tp-res">{formLetter(match.result)}</span>
                    <div><b>DAG VS {match.opponent_name}</b><small>{formatDate(match.match_date)} · {match.match_type || 'Scrim'}</small></div>
                    <span className="tp-score">{match.dag_score}<i>-</i>{match.opponent_score}</span>
                  </div>
                  {(match.match_review || screenshots.length > 0) && (
                    <div className="tp-mbtns">
                      {match.match_review && (
                        <button type="button" aria-expanded={expandedReview === match.id}
                          onClick={() => setExpandedReview(expandedReview === match.id ? null : match.id)}>
                          {expandedReview === match.id ? t('perf.hideReview') : t('perf.readReview')}
                        </button>
                      )}
                      {screenshots.length > 0 && (
                        <button type="button" aria-expanded={expandedScreenshots === match.id}
                          onClick={() => setExpandedScreenshots(expandedScreenshots === match.id ? null : match.id)}>
                          {expandedScreenshots === match.id ? t('perf.hideShots', { n: screenshots.length }) : t('perf.viewShots', { n: screenshots.length })}
                        </button>
                      )}
                    </div>
                  )}
                  {expandedReview === match.id && match.match_review && <p className="tp-review">{match.match_review}</p>}
                  {expandedScreenshots === match.id && (
                    <div className="tp-shots">
                      {screenshots.map((url: string, i: number) => (
                        <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                          <RemoteImage src={url} alt={`Match result screenshot ${i + 1}`} width={640} height={360}
                            fallback={<span className="block p-4 text-xs text-gray-500">Screenshot unavailable — open link</span>} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </>}
    </TeamPageShell>
  );
}
