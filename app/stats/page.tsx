"use client";

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { ListSkeleton, LoadError } from '../../lib/PageStates';
import { useT, type TKey } from '../../lib/i18n';
import { opponentRecords, heroStats, filterMatches, type StatsMatch, type DraftRow, type HeroRow } from '../../lib/teamStats';

const CURRENT = '/stats';
const TYPES = ['all', 'Scrim', 'Tournament', 'Scrim Bracket'] as const;
const PERIODS: Array<{ days: number | null; key: TKey }> = [
  { days: 30, key: 'stats.last30' },
  { days: 90, key: 'stats.last90' },
  { days: null, key: 'stats.all' },
];

const todayMY = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
const formatDate = (value: string) => {
  const d = new Date(value + 'T12:00:00Z');
  return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
};
const rateClass = (rate: number) => (rate >= 60 ? 'text-green-400' : rate >= 40 ? 'text-yellow-300' : 'text-red-400');

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold transition-colors ${active ? 'border-accent bg-accent text-white' : 'border-gray-700 bg-[#151215] text-gray-300 hover:border-accent'}`}>
      {children}
    </button>
  );
}

function HeroTable({ title, hint, rows, showPlayers }: { title: string; hint?: string; rows: HeroRow[]; showPlayers?: boolean }) {
  const t = useT();
  return (
    <div className="min-w-0 rounded-2xl border border-gray-800 bg-[#141114]/90 p-4">
      <h3 className="text-sm font-black uppercase tracking-wider text-gray-100">{title}</h3>
      {hint && <p className="mt-1 text-[11px] text-gray-500">{hint}</p>}
      {rows.length === 0 ? <p className="mt-3 text-xs italic text-gray-600">—</p> : (
        <ol className="mt-3 space-y-2">
          {rows.slice(0, 8).map((row, i) => (
            <li key={row.hero} className="flex items-center gap-3">
              <span className="w-5 shrink-0 text-right text-xs font-black text-gray-600">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-bold">{row.hero}</span>
                  <span className="shrink-0 text-xs text-gray-400">{row.played}× · <span className={`font-black ${rateClass(row.winRate)}`}>{row.winRate}%</span></span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-accent/70" style={{ width: `${Math.max(6, (row.played / rows[0].played) * 100)}%` }} />
                </div>
                {showPlayers && row.players && row.players.length > 0 && (
                  <p className="mt-1 truncate text-[10px] text-gray-500">{t('stats.by')} {row.players.join(', ')}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function StatsPage() {
  const t = useT();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam();
  const [matches, setMatches] = useState<StatsMatch[]>([]);
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [days, setDays] = useState<number | null>(90);
  const [type, setType] = useState<(typeof TYPES)[number]>('all');

  useEffect(() => {
    if (!teamReady) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError('');
      const { data, error } = await supabase.from('matches')
        .select('id,match_date,opponent_name,match_type,result,dag_score,opponent_score')
        .eq('team', activeTeam).eq('status', 'completed').order('match_date', { ascending: false });
      if (cancelled) return;
      if (error) { setLoadError(error.message); setLoading(false); return; }
      const rows = (data || []) as StatsMatch[];
      let draftRows: DraftRow[] = [];
      if (rows.length > 0) {
        const res = await supabase.from('match_drafts').select('match_id,side,kind,slot,hero,player_ign').in('match_id', rows.map((m) => m.id));
        // Before SQL 18 is installed the table is missing: show records without draft stats.
        if (!res.error) draftRows = (res.data || []) as DraftRow[];
      }
      if (cancelled) return;
      setMatches(rows);
      setDrafts(draftRows);
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  const filtered = useMemo(() => filterMatches(matches, { days, type, today: todayMY() }), [matches, days, type]);
  const records = useMemo(() => opponentRecords(filtered), [filtered]);
  const totals = useMemo(() => {
    const wins = filtered.filter((m) => m.result === 'WIN').length;
    const losses = filtered.filter((m) => m.result === 'LOSS').length;
    return { played: filtered.length, wins, losses, draws: filtered.length - wins - losses, rate: filtered.length ? Math.round((wins / filtered.length) * 100) : 0 };
  }, [filtered]);
  const ids = useMemo(() => new Set(filtered.map((m) => m.id)), [filtered]);
  const periodDrafts = useMemo(() => drafts.filter((d) => ids.has(d.match_id)), [drafts, ids]);
  const heroes = useMemo(() => ({
    ourPicks: heroStats(filtered, periodDrafts, 'dag', 'pick'),
    ourBans: heroStats(filtered, periodDrafts, 'dag', 'ban'),
    bannedVsUs: heroStats(filtered, periodDrafts, 'opponent', 'ban'),
    pickedVsUs: heroStats(filtered, periodDrafts, 'opponent', 'pick'),
  }), [filtered, periodDrafts]);

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.stats')} current={CURRENT}>
      {loading ? <ListSkeleton rows={4} label={t('state.loading')} />
        : loadError ? <LoadError what={t('section.stats')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
        : (
          <div className="w-full space-y-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div role="group" aria-label={t('stats.period')} className="scroll-row -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {PERIODS.map((p) => <Pill key={p.key} active={days === p.days} onClick={() => setDays(p.days)}>{t(p.key)}</Pill>)}
              </div>
              <div role="group" aria-label={t('stats.type')} className="scroll-row -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {TYPES.map((ty) => <Pill key={ty} active={type === ty} onClick={() => setType(ty)}>{ty === 'all' ? t('stats.allTypes') : ty}</Pill>)}
              </div>
            </div>

            <div className="dag-stagger grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-gray-800 bg-[#1a1a1a]/80 p-4 text-center">
                <p className="text-3xl font-black">{totals.played}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('stats.played')}</p>
              </div>
              <div className="rounded-xl border border-gray-800 bg-[#1a1a1a]/80 p-4 text-center">
                <p className="text-xl font-black sm:text-3xl"><span className="text-green-400">{totals.wins}</span>–<span className="text-red-400">{totals.losses}</span>–<span className="text-yellow-300">{totals.draws}</span></p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('stats.record')}</p>
              </div>
              <div className="rounded-xl border-2 border-accent bg-[#1a0a10]/90 p-4 text-center">
                <p className={`text-3xl font-black ${rateClass(totals.rate)}`}>{totals.rate}%</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('stats.winRate')}</p>
              </div>
            </div>

            <section>
              <h2 className="text-xl font-black uppercase tracking-wider">{t('stats.h2h')}</h2>
              <p className="mb-4 text-xs text-gray-500">{t('stats.h2hHint')}</p>
              {records.length === 0 ? <p className="rounded-xl border border-dashed border-gray-700 p-5 text-sm text-gray-400">{t('stats.noMatches')}</p> : (
                <>
                  {/* Cards on phones */}
                  <ul className="dag-stagger space-y-2 md:hidden">
                    {records.map((r) => (
                      <li key={r.opponent} className="flex items-center gap-3 rounded-xl border border-gray-800 bg-[#141114]/90 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{r.opponent}</p>
                          <p className="text-xs text-gray-400">{r.played} · <span className="text-green-400">{r.wins}</span>–<span className="text-red-400">{r.losses}</span>–<span className="text-yellow-300">{r.draws}</span> · {t('stats.last')} {formatDate(r.lastDate)}</p>
                        </div>
                        <span className={`text-lg font-black ${rateClass(r.winRate)}`}>{r.winRate}%</span>
                      </li>
                    ))}
                  </ul>
                  {/* Table on larger screens */}
                  <div className="hidden overflow-hidden rounded-2xl border border-gray-800 md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-black/40 text-[11px] uppercase tracking-wider text-gray-500">
                        <tr>
                          <th className="px-4 py-3">{t('stats.opponent')}</th><th className="px-4 py-3">{t('stats.played')}</th>
                          <th className="px-4 py-3">{t('stats.record')}</th><th className="px-4 py-3">{t('stats.games')}</th>
                          <th className="px-4 py-3">{t('stats.winRate')}</th><th className="px-4 py-3">{t('stats.last')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map((r) => (
                          <tr key={r.opponent} className="border-t border-gray-800 bg-[#141114]/80">
                            <td className="px-4 py-3 font-bold">{r.opponent}</td>
                            <td className="px-4 py-3">{r.played}</td>
                            <td className="px-4 py-3"><span className="text-green-400">{r.wins}</span>–<span className="text-red-400">{r.losses}</span>–<span className="text-yellow-300">{r.draws}</span></td>
                            <td className={`px-4 py-3 ${r.gameDiff > 0 ? 'text-green-400' : r.gameDiff < 0 ? 'text-red-400' : 'text-gray-400'}`}>{r.gameDiff > 0 ? '+' : ''}{r.gameDiff}</td>
                            <td className={`px-4 py-3 font-black ${rateClass(r.winRate)}`}>{r.winRate}%</td>
                            <td className="px-4 py-3 text-gray-400">{formatDate(r.lastDate)} · {r.lastResult === 'WIN' ? 'W' : r.lastResult === 'LOSS' ? 'L' : 'D'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            <section>
              <h2 className="text-xl font-black uppercase tracking-wider">{t('stats.drafts')}</h2>
              <p className="mb-4 text-xs text-gray-500">{t('stats.draftsHint')}</p>
              {periodDrafts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-700 p-5 text-sm text-gray-400">{t('stats.noDrafts')}</p>
              ) : (
                <div className="dag-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
                  <HeroTable title={t('stats.ourPicks')} rows={heroes.ourPicks} showPlayers />
                  <HeroTable title={t('stats.pickedVsUs')} hint={t('stats.pickedVsUsHint')} rows={heroes.pickedVsUs} />
                  <HeroTable title={t('stats.ourBans')} rows={heroes.ourBans} />
                  <HeroTable title={t('stats.bannedVsUs')} rows={heroes.bannedVsUs} />
                </div>
              )}
            </section>
          </div>
        )}
    </TeamPageShell>
  );
}
