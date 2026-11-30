import { summarizePlayer, isStaffRole, type PlayerStatRow, type PlayerSummary } from './playerSummary';

/** A player needs at least this many fully rated matches in the month to qualify. */
export const MIN_ASSESSED_MATCHES = 2;

export type MonthMatch = { id: number; team: string; match_date: string };
export type MonthProfile = { id: number; team: string; ign: string; role: string | null; image_url?: string | null };
export type MonthStat = PlayerStatRow & { ign: string };

export type MonthCandidate = {
  player: MonthProfile;
  summary: PlayerSummary;
  /** Overall evaluation for the month (70% coach rating + 30% attendance), 1–5. */
  score: number;
};

export type PlayerOfMonthResult = {
  month: string; // YYYY-MM
  winner: MonthCandidate | null;
  /** Best qualifying player of each team, in score order. */
  teamWinners: MonthCandidate[];
};

/** YYYY-MM of a Malaysia calendar date, with an optional month offset (-1 = previous month). */
export function malaysiaMonth(now: Date = new Date(), offset = 0): string {
  const my = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const d = new Date(Date.UTC(my.getUTCFullYear(), my.getUTCMonth() + offset, 1));
  return d.toISOString().slice(0, 7);
}

export function monthBounds(month: string): { start: string; end: string } {
  const [y, m] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10),
    end: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10),
  };
}

const kda = (s: PlayerSummary) => (s.totalKills + s.totalAssists) / Math.max(1, s.totalDeaths);

/** Higher score first; ties go to more rated matches, then attendance, then KDA, then name. */
export function compareCandidates(a: MonthCandidate, b: MonthCandidate): number {
  return (b.score - a.score)
    || (b.summary.assessed - a.summary.assessed)
    || (b.summary.attendanceRate - a.summary.attendanceRate)
    || (kda(b.summary) - kda(a.summary))
    || a.player.ign.localeCompare(b.player.ign);
}

/**
 * Ranks players for one month using the same Overall Evaluation formula as the
 * public Evaluation page, but only over that month's completed matches.
 * Coaches and managers are never ranked. Players with fewer than
 * MIN_ASSESSED_MATCHES fully rated matches don't qualify.
 */
export function rankPlayersOfMonth(
  month: string,
  matches: MonthMatch[],
  stats: MonthStat[],
  profiles: MonthProfile[],
): PlayerOfMonthResult {
  const { start, end } = monthBounds(month);
  const monthMatches = matches.filter((m) => m.match_date >= start && m.match_date <= end);
  const matchTeam = new Map(monthMatches.map((m) => [m.id, m.team]));
  const teamMatchCount = new Map<string, number>();
  for (const m of monthMatches) teamMatchCount.set(m.team, (teamMatchCount.get(m.team) || 0) + 1);

  const candidates: MonthCandidate[] = [];
  for (const player of profiles) {
    if (isStaffRole(player.role)) continue;
    // Stats are keyed by IGN; only count matches played for the player's own team.
    const rows = stats.filter((s) => s.ign === player.ign && matchTeam.get(s.match_id) === player.team);
    const summary = summarizePlayer(rows, teamMatchCount.get(player.team) || 0);
    if (summary.assessed < MIN_ASSESSED_MATCHES || summary.overallEvaluation == null) continue;
    candidates.push({ player, summary, score: summary.overallEvaluation });
  }
  candidates.sort(compareCandidates);

  const seen = new Set<string>();
  const teamWinners = candidates.filter((c) => (seen.has(c.player.team) ? false : (seen.add(c.player.team), true)));
  return { month, winner: candidates[0] ?? null, teamWinners };
}
