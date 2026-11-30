// Wording and timing for notifications. Pure functions (tested in tests/notifications.test.ts).

export type Topic = 'matches' | 'results' | 'reports';
export const TOPICS: Array<{ key: Topic; label: string; hint: string }> = [
  { key: 'matches', label: 'Match reminders', hint: '1 hour before a scheduled match' },
  { key: 'results', label: 'Results', hint: 'When a final score is saved' },
  { key: 'reports', label: 'Weekly coach reports', hint: 'When a coach publishes a player report' },
];

export type Message = {
  title: string;
  body: string;
  /** Page opened when the notification is tapped. */
  url: string;
  /** Groups notifications so a newer one replaces an older one with the same tag. */
  tag: string;
  /** Discord embed colour. */
  color: number;
};

export type MatchInfo = {
  id: number;
  team: string;
  opponent_name: string;
  match_type?: string | null;
  match_date: string;
  match_time?: string | null;
  result?: string | null;
  dag_score?: number | null;
  opponent_score?: number | null;
};

const teamUrl = (path: string, team: string) => `${path}?team=${encodeURIComponent(team)}`;
const time12 = (t?: string | null) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const shortDate = (d: string) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export function resultMessage(m: MatchInfo): Message {
  const score = `${m.dag_score ?? 0}–${m.opponent_score ?? 0}`;
  const outcome = m.result === 'WIN' ? '🏆 VICTORY' : m.result === 'LOSS' ? 'Defeat' : 'Draw';
  return {
    title: `${outcome} · ${m.team} ${score}`,
    body: `${m.team} vs ${m.opponent_name}${m.match_type ? ` (${m.match_type})` : ''}. Tap for the coach review and screenshots.`,
    url: teamUrl('/team-performance', m.team),
    tag: `result-${m.id}`,
    color: m.result === 'WIN' ? 0x22c55e : m.result === 'LOSS' ? 0xef4444 : 0xeab308,
  };
}

export function reminderMessage(m: MatchInfo): Message {
  const when = m.match_time ? `Starts at ${time12(m.match_time)}` : 'Today';
  return {
    title: `⏰ ${m.team} vs ${m.opponent_name}`,
    body: `${when}${m.match_type ? ` · ${m.match_type}` : ''}. Good luck, ${m.team}!`,
    url: teamUrl('/team-performance', m.team),
    tag: `reminder-${m.id}`,
    color: 0xef3f33,
  };
}

export function scheduledMessage(m: MatchInfo): Message {
  return {
    title: `📅 New match: ${m.team} vs ${m.opponent_name}`,
    body: `${shortDate(m.match_date)}${m.match_time ? ` · ${time12(m.match_time)}` : ''}${m.match_type ? ` · ${m.match_type}` : ''}`,
    url: teamUrl('/team-performance', m.team),
    tag: `scheduled-${m.id}`,
    color: 0x3b82f6,
  };
}

export function reportMessage(p: { team: string; ign: string; playerUrl: string; weekStart: string }): Message {
  return {
    title: `📝 Weekly report: ${p.ign}`,
    body: `The ${p.team} coach published ${p.ign}'s report for the week of ${shortDate(p.weekStart)}.`,
    url: p.playerUrl,
    tag: `report-${p.ign}-${p.weekStart}`,
    color: 0xa855f7,
  };
}

export function playerOfMonthMessage(p: { ign: string; team: string; monthLabel: string; score: number; playerUrl: string }): Message {
  return {
    title: `⭐ Player of the Month: ${p.ign}`,
    body: `${p.ign} (${p.team}) is DAG Esports Player of the Month for ${p.monthLabel} with an overall rating of ${p.score.toFixed(2)} / 5.`,
    url: p.playerUrl,
    tag: `potm-${p.monthLabel}`,
    color: 0xf59e0b,
  };
}

/** Malaysia (UTC+8, no daylight saving) date and minutes since midnight. */
export function malaysiaClock(now: Date) {
  const my = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return { date: my.toISOString().slice(0, 10), minutes: my.getUTCHours() * 60 + my.getUTCMinutes(), day: my.getUTCDate(), month: my.toISOString().slice(0, 7) };
}

/**
 * Is it time to send this match's reminder?
 * - With a start time: from 60 minutes before until the start.
 * - Without a time: from 09:00 Malaysia time on the match day.
 * The cron runs every 10 minutes and each match is reminded only once.
 */
export function reminderDue(m: Pick<MatchInfo, 'match_date' | 'match_time'>, now: Date): boolean {
  const clock = malaysiaClock(now);
  if (m.match_date !== clock.date) return false;
  if (!m.match_time) return clock.minutes >= 9 * 60;
  const [h, min] = m.match_time.split(':').map(Number);
  const start = h * 60 + min;
  return clock.minutes >= start - 60 && clock.minutes < start;
}
