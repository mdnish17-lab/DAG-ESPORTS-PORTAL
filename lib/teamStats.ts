// Opponent head-to-head and draft (pick/ban) statistics for one team.
// Pure functions so they are covered by `npm test`.

export type StatsMatch = {
  id: number;
  match_date: string;
  opponent_name: string;
  match_type?: string | null;
  result?: string | null; // WIN | LOSS | DRAW
  dag_score?: number | null;
  opponent_score?: number | null;
};

export type DraftRow = {
  match_id: number;
  side: 'dag' | 'opponent';
  kind: 'pick' | 'ban';
  slot: number;
  hero: string;
  player_ign?: string | null;
};

export type Record3 = { played: number; wins: number; losses: number; draws: number; winRate: number };

export type OpponentRecord = Record3 & { opponent: string; lastDate: string; lastResult: string; gameDiff: number };

export type HeroRow = Record3 & { hero: string; players?: string[] };

/** Opponent names are typed by hand; compare them without case or extra spaces. */
export const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** "lancelot" and "LANCELOT " both display as "Lancelot". */
export const displayHero = (hero: string) =>
  hero.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s\-])\S/g, (c) => c.toUpperCase());

function emptyRecord(): Record3 { return { played: 0, wins: 0, losses: 0, draws: 0, winRate: 0 }; }
function add(rec: Record3, result: string | null | undefined) {
  rec.played += 1;
  if (result === 'WIN') rec.wins += 1;
  else if (result === 'LOSS') rec.losses += 1;
  else rec.draws += 1;
  rec.winRate = Math.round((rec.wins / rec.played) * 100);
}

/** Win/loss record against every opponent, most-played first. */
export function opponentRecords(matches: StatsMatch[]): OpponentRecord[] {
  const map = new Map<string, OpponentRecord>();
  const sorted = [...matches].sort((a, b) => a.match_date.localeCompare(b.match_date));
  for (const m of sorted) {
    const key = normalizeName(m.opponent_name || '');
    if (!key) continue;
    const rec = map.get(key) || { ...emptyRecord(), opponent: m.opponent_name.trim(), lastDate: '', lastResult: '', gameDiff: 0 };
    add(rec, m.result);
    rec.gameDiff += (Number(m.dag_score) || 0) - (Number(m.opponent_score) || 0);
    rec.lastDate = m.match_date;
    rec.lastResult = m.result || '';
    rec.opponent = m.opponent_name.trim(); // latest spelling wins
    map.set(key, rec);
  }
  return [...map.values()].sort((a, b) => b.played - a.played || b.winRate - a.winRate || a.opponent.localeCompare(b.opponent));
}

/**
 * Hero counts for one side/kind of the draft, with the team's result in those matches.
 * e.g. side 'dag' + kind 'pick' = heroes we picked and our win rate with them;
 * side 'opponent' + kind 'pick' = heroes used against us and our win rate against them.
 */
export function heroStats(matches: StatsMatch[], drafts: DraftRow[], side: DraftRow['side'], kind: DraftRow['kind']): HeroRow[] {
  const result = new Map(matches.map((m) => [m.id, m.result]));
  const map = new Map<string, HeroRow & { playerSet: Set<string> }>();
  for (const d of drafts) {
    if (d.side !== side || d.kind !== kind || !result.has(d.match_id)) continue;
    const key = normalizeName(d.hero);
    if (!key) continue;
    const row = map.get(key) || { ...emptyRecord(), hero: displayHero(d.hero), playerSet: new Set<string>() };
    add(row, result.get(d.match_id));
    if (d.player_ign) row.playerSet.add(d.player_ign);
    map.set(key, row);
  }
  return [...map.values()]
    .map(({ playerSet, ...row }) => ({ ...row, players: [...playerSet].sort() }))
    .sort((a, b) => b.played - a.played || b.winRate - a.winRate || a.hero.localeCompare(b.hero));
}

/** Matches newer than `days` before `today` (YYYY-MM-DD). `days` = null keeps all. */
export function filterMatches(matches: StatsMatch[], opts: { days: number | null; type: string; today: string }): StatsMatch[] {
  let cutoff = '';
  if (opts.days != null) {
    const d = new Date(opts.today + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() - opts.days);
    cutoff = d.toISOString().slice(0, 10);
  }
  return matches.filter((m) => (!cutoff || m.match_date >= cutoff) && (opts.type === 'all' || (m.match_type || 'Scrim') === opts.type));
}
