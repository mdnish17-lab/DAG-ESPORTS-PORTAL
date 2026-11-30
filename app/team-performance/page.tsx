"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import CountUp from '../../lib/CountUp';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { ListSkeleton, LoadError } from '../../lib/PageStates';
import { useT } from '../../lib/i18n';

const CURRENT = '/team-performance';

// Match dates are calendar dates (YYYY-MM-DD); read them at noon UTC so no
// visitor time zone can shift them to the previous or next day.
const asDate = (dateString: string) => new Date(dateString + 'T12:00:00Z');
const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = asDate(dateString);
  return isNaN(date.getTime()) ? dateString : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

// "18:30:00" -> "6:30 PM"
const formatTime = (t: string) => {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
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
      // Both requests run in parallel; the player count needs no rows, only the total.
      const [players, matchRes] = await Promise.all([
        supabase.from('public_player_profiles').select('id', { count: 'exact', head: true })
          .eq('team', activeTeam),
        supabase.from('matches')
          .select('id,match_date,match_time,match_type,status,result,opponent_name,dag_score,opponent_score,match_review,result_screenshots')
          .eq('team', activeTeam).order('match_date', { ascending: false }),
      ]);
      if (cancelled) return;
      const error = players.error || matchRes.error;
      if (error) setLoadError(error.message);
      setPlayerCount(players.count ?? 0);
      setMatches(matchRes.data || []);
      setExpandedReview(null);
      setExpandedScreenshots(null);
      setLoading(false);
    }
    void fetchDashboardData();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  const completedMatches = matches.filter((m) => m.status === 'completed');
  const upcomingMatches = matches.filter((m) => m.status === 'upcoming' || m.status === 'awaiting_result');

  const matchesPlayed = completedMatches.length;
  const totalWins = completedMatches.filter((m) => m.result === 'WIN').length;
  const totalLosses = completedMatches.filter((m) => m.result === 'LOSS').length;
  const winRate = matchesPlayed > 0 ? Math.round((totalWins / matchesPlayed) * 100) : 0;
  const recentForm = completedMatches.slice(0, 5);

  const getScreenshots = (match: any) => {
    if (!match.result_screenshots) return [];
    return match.result_screenshots.split('\n').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
  };

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.performance')} current={CURRENT}>
      {loading ? <ListSkeleton rows={4} label={t('state.loading')} />
        : loadError ? <LoadError what={t('section.performance')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
        : <>
        {/* Stats */}
        <div className="dag-stagger w-full grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-[#1e1e1e]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 text-center shadow-lg hover:border-gray-600 transition-colors">
            <h3 className="text-gray-400 text-[10px] font-bold mb-1 uppercase tracking-widest">{t('perf.roster')}</h3>
            <p className="text-3xl sm:text-4xl font-black"><CountUp value={playerCount} /></p>
          </div>
          <div className="bg-[#1e1e1e]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 text-center shadow-lg hover:border-gray-600 transition-colors">
            <h3 className="text-gray-400 text-[10px] font-bold mb-1 uppercase tracking-widest">{t('perf.played')}</h3>
            <p className="text-3xl sm:text-4xl font-black"><CountUp value={matchesPlayed} /></p>
          </div>
          <div className="bg-[#1e1e1e]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-green-900/50 text-center shadow-lg hover:border-green-600/60 transition-colors">
            <h3 className="text-green-500 text-[10px] font-bold mb-1 uppercase tracking-widest">{t('perf.wins')}</h3>
            <p className="text-3xl sm:text-4xl font-black text-green-400"><CountUp value={totalWins} /></p>
          </div>
          <div className="bg-[#1e1e1e]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-red-900/50 text-center shadow-lg hover:border-red-600/60 transition-colors">
            <h3 className="text-red-500 text-[10px] font-bold mb-1 uppercase tracking-widest">{t('perf.losses')}</h3>
            <p className="text-3xl sm:text-4xl font-black text-red-500"><CountUp value={totalLosses} /></p>
          </div>
          <div className="col-span-2 md:col-span-1 bg-[#1a0a10]/90 backdrop-blur p-4 rounded-xl border-2 border-accent text-center shadow-[0_0_25px_var(--accent-glow-soft)] flex flex-col items-center justify-center">
            <h3 className="text-accent text-[10px] font-bold mb-2 uppercase tracking-widest">{t('perf.winRate')}</h3>
            <div className="dag-ring w-20 h-20 rounded-full flex items-center justify-center"
              style={{ ['--dag-ring' as string]: winRate, background: 'conic-gradient(var(--accent-color) calc(var(--dag-ring) * 3.6deg), rgba(255,255,255,0.08) 0deg)' } as CSSProperties}>
              <div className="w-[62px] h-[62px] rounded-full bg-[#1a0a10] flex items-center justify-center">
                <span className="text-xl font-black text-accent"><CountUp value={winRate} suffix="%" /></span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent form */}
        {recentForm.length > 0 && (
          <div className="w-full mt-4 bg-[#1a1a1a]/70 backdrop-blur rounded-xl border border-gray-800 px-5 py-3 flex items-center gap-4 flex-wrap">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{t('perf.form')}</span>
            <div className="flex gap-2">
              {recentForm.map((m) => (
                <span key={m.id} title={`${m.opponent_name} (${m.dag_score}-${m.opponent_score})`}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shadow ${
                    m.result === 'WIN' ? 'bg-green-600 text-white' : m.result === 'LOSS' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'}`}>
                  {m.result === 'WIN' ? 'W' : m.result === 'LOSS' ? 'L' : 'D'}
                </span>
              ))}
            </div>
            <span className="text-[10px] text-gray-600 ml-auto">{t('perf.latestFirst')}</span>
          </div>
        )}

        <div className="w-full mt-10 sm:mt-14 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upcoming */}
          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold mb-6 tracking-widest text-gray-200 border-b border-gray-800/50 pb-3 uppercase">{t('perf.scheduled')}</h2>
            <div className="dag-stagger flex flex-col gap-4">
              {upcomingMatches.length === 0 ? (
                <p className="text-gray-500 italic text-sm bg-black/40 p-4 rounded-xl backdrop-blur border border-gray-900">{t('perf.noScheduled')}</p>
              ) : (
                upcomingMatches.map((match) => (
                  <div key={match.id} className="bg-[#1a1a1a]/80 backdrop-blur border border-gray-800 p-5 rounded-xl flex gap-4 items-center shadow-lg hover:border-accent/60 hover:-translate-y-0.5 transition-all">
                    <div className="flex flex-col items-center justify-center bg-[#121212] w-16 h-16 rounded-lg border border-accent/40 flex-shrink-0">
                      <span className="text-[10px] text-accent font-bold uppercase">{asDate(match.match_date).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}</span>
                      <span className="text-2xl font-black leading-none">{asDate(match.match_date).getUTCDate()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase mb-0.5">
                        <span className="bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded mr-2">{match.match_type || 'Scrim'}</span>
                        VS Match
                      </p>
                      <p className="font-extrabold text-lg truncate drop-shadow">{match.opponent_name}</p>
                      {match.match_time && (
                        <p className="text-xs text-gray-400 font-semibold mt-0.5">🕒 {formatTime(match.match_time)}</p>
                      )}
                      {match.status === 'awaiting_result' && <p className="mt-1 text-xs font-semibold text-amber-300">{t('perf.awaiting')}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Match history */}
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold mb-6 tracking-widest text-gray-200 border-b border-gray-800/50 pb-3 uppercase">{t('perf.history')}</h2>
            <div className="dag-stagger flex flex-col gap-4">
              {completedMatches.length === 0 ? (
                <p className="text-gray-500 italic text-sm bg-black/40 p-4 rounded-xl backdrop-blur border border-gray-900">{t('perf.noHistory')}</p>
              ) : (
                completedMatches.map((match) => {
                  const screenshots = getScreenshots(match);
                  return (
                    <div key={match.id}
                      className={`bg-[#1a1a1a]/80 backdrop-blur rounded-xl border-l-4 p-5 flex flex-col shadow-lg transition-all hover:bg-[#1f1f1f]/90 ${
                        match.result === 'WIN' ? 'border-green-500' : match.result === 'LOSS' ? 'border-red-500' : 'border-yellow-500'}`}>
                      <div className="flex justify-between items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-gray-400 text-[10px] font-bold tracking-widest uppercase">{formatDate(match.match_date)}</span>
                            <span className="bg-gray-800 text-gray-300 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">{match.match_type || 'Scrim'}</span>
                          </div>
                          <h3 className="font-black text-base sm:text-xl uppercase drop-shadow break-words">DAG VS {match.opponent_name}</h3>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-2 sm:gap-3 text-2xl sm:text-3xl font-black drop-shadow-md">
                            <span className={match.result === 'WIN' ? 'text-green-400' : 'text-white'}>{match.dag_score}</span>
                            <span className="text-gray-600 text-xl">-</span>
                            <span className={match.result === 'LOSS' ? 'text-red-400' : 'text-white'}>{match.opponent_score}</span>
                          </div>
                          <span className={`text-[10px] font-black tracking-widest uppercase mt-1 ${
                            match.result === 'WIN' ? 'text-green-400' : match.result === 'LOSS' ? 'text-red-400' : 'text-yellow-400'}`}>{match.result}</span>
                        </div>
                      </div>

                      {match.match_review && (
                        <div className="mt-4 border-t border-gray-800/50 pt-4">
                          <button onClick={() => setExpandedReview(expandedReview === match.id ? null : match.id)}
                            className="min-h-11 text-accent text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:text-white transition-colors">
                            {expandedReview === match.id ? t('perf.hideReview') + ' ▲' : t('perf.readReview') + ' ▼'}
                          </button>
                          {expandedReview === match.id && (
                            <div className="mt-3 p-4 bg-[#121212]/80 rounded-lg border border-gray-800 text-sm text-gray-300 leading-relaxed animate-fadeIn backdrop-blur whitespace-pre-line">
                              {match.match_review}
                            </div>
                          )}
                        </div>
                      )}

                      {screenshots.length > 0 && (
                        <div className="mt-3 border-t border-gray-800/50 pt-3">
                          <button onClick={() => setExpandedScreenshots(expandedScreenshots === match.id ? null : match.id)}
                            className="min-h-11 text-blue-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:text-blue-300 transition-colors">
                            {expandedScreenshots === match.id ? t('perf.hideShots', { n: screenshots.length }) + ' ▲' : t('perf.viewShots', { n: screenshots.length }) + ' ▼'}
                          </button>
                          {expandedScreenshots === match.id && (
                            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 animate-fadeIn">
                              {screenshots.map((url: string, i: number) => (
                                <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                                  className="block overflow-hidden rounded-lg border border-gray-700 hover:border-accent transition-colors">
                                  <RemoteImage src={url} alt={`Match result screenshot ${i + 1}`} width={640} height={360}
                                    className="w-full h-auto object-cover hover:scale-105 transition-transform duration-300"
                                    fallback={<span className="block p-4 text-xs text-gray-500">Screenshot unavailable — open link</span>} />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </>}
    </TeamPageShell>
  );
}