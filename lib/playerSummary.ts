import { hasSixRatings, weightedScore, WEEKLY_METRICS, type WeeklyMetricKey, type WeeklyScores } from './weeklyKpi';

// Weights for the public Overall Evaluation (must sum to 1).
export const COACH_RATING_WEIGHT = 0.7;
export const ATTENDANCE_WEIGHT = 0.3;

export type PlayerStatRow = Partial<Record<WeeklyMetricKey, unknown>> & {
  id?: number;
  match_id: number;
  status?: string | null;
  kills?: number | null;
  deaths?: number | null;
  assists?: number | null;
};

export type PlayerSummary = {
  played: number;
  attended: number;
  attendanceRate: number;
  benched: number;
  absent: number;
  coachAvg: number | null;
  assessed: number;
  attendanceScore: number;
  overallEvaluation: number | null;
  totalKills: number;
  totalDeaths: number;
  totalAssists: number;
};

// Legacy rows have status = null and count as played.
export const isPlayedRow = (row: PlayerStatRow) => !row.status || row.status === 'played';
// Attendance = played + bench. Absent never counts.
export const isAttendedRow = (row: PlayerStatRow) => isPlayedRow(row) || row.status === 'bench';

/**
 * Same rules the public Evaluation page has always used:
 * coach average only from played matches with all six ratings, attendance rate
 * over every completed team match, Overall = 70% coach + 30% attendance (1–5 scale).
 */
export function summarizePlayer(stats: PlayerStatRow[], totalTeamMatches: number): PlayerSummary {
  const playedRows = stats.filter(isPlayedRow);
  const attendedRows = stats.filter(isAttendedRow);
  const assessedRows = playedRows.filter((row): row is PlayerStatRow & WeeklyScores => hasSixRatings(row));
  const coachAvg = assessedRows.length > 0
    ? assessedRows.reduce((total, row) => total + weightedScore(row), 0) / assessedRows.length
    : null;
  const attended = attendedRows.length;
  const attendanceRate = totalTeamMatches > 0 ? Math.min(100, Math.round((attended / totalTeamMatches) * 100)) : 0;
  const attendanceScore = 1 + (attendanceRate / 100) * 4;
  const overallEvaluation = coachAvg === null ? null : coachAvg * COACH_RATING_WEIGHT + attendanceScore * ATTENDANCE_WEIGHT;
  const sum = (key: 'kills' | 'deaths' | 'assists') => playedRows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
  return {
    played: playedRows.length,
    attended,
    attendanceRate,
    benched: stats.filter((row) => row.status === 'bench').length,
    absent: stats.filter((row) => row.status === 'absent').length,
    coachAvg,
    assessed: assessedRows.length,
    attendanceScore,
    overallEvaluation,
    totalKills: sum('kills'),
    totalDeaths: sum('deaths'),
    totalAssists: sum('assists'),
  };
}

/** Rating for one played match, or null if it was not fully assessed. */
export function matchEvaluation(row: PlayerStatRow): number | null {
  if (!isPlayedRow(row) || !hasSixRatings(row)) return null;
  return weightedScore(row);
}

export type EvaluationBand = { label: string; color: string; bg: string; glow: string };
export function evaluationBand(score: number): EvaluationBand {
  if (score >= 4.0) return { label: 'Excellent', color: 'text-green-400', bg: 'bg-green-900/50 border-green-700', glow: 'from-green-500/30 via-green-900/10' };
  if (score >= 2.5) return { label: 'Average', color: 'text-yellow-400', bg: 'bg-yellow-900/50 border-yellow-700', glow: 'from-yellow-500/30 via-yellow-900/10' };
  return { label: 'Needs Improvement', color: 'text-red-500', bg: 'bg-red-900/50 border-red-700', glow: 'from-red-500/30 via-red-900/10' };
}

export const isStaffRole = (role?: string | null) => ['coach', 'manager'].includes((role || '').toLowerCase());

export type MetricAverages = Record<WeeklyMetricKey, number | null>;

/** Average of each KPI category over fully rated, played matches (1–5, or null if none). */
export function metricAverages(rows: PlayerStatRow[]): MetricAverages {
  const rated = rows.filter((row): row is PlayerStatRow & WeeklyScores => isPlayedRow(row) && hasSixRatings(row));
  const out = {} as MetricAverages;
  for (const m of WEEKLY_METRICS) {
    out[m.key] = rated.length ? rated.reduce((sum, r) => sum + Number(r[m.key]), 0) / rated.length : null;
  }
  return out;
}

/** Card tier from the overall evaluation (1–5). */
export type CardTier = 'gold' | 'silver' | 'bronze' | 'unrated';
export function cardTier(overall: number | null): CardTier {
  if (overall == null) return 'unrated';
  if (overall >= 4) return 'gold';
  if (overall >= 3) return 'silver';
  return 'bronze';
}

/** 1–5 rating shown as a 20–99 card number, like sports game cards. */
export const cardNumber = (score: number | null) => (score == null ? null : Math.min(99, Math.round(score * 20)));
