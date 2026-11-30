// Shared constants and helpers for the Coaches / Manager workspace.
export const ROLES = ['Coach', 'Manager', 'Midlaner', 'Jungler', 'Roamer', 'Goldlaner', 'Explaner'];
export const MATCH_TYPES = ['Scrim', 'Tournament', 'Scrim Bracket'];

// "18:30:00" -> "6:30 PM"
export const formatTime = (t: string) => {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
};

// Age calculated from date of birth (YYYY-MM-DD)
export const calcAge = (dob: string): number | null => {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const t = new Date();
  let a = t.getFullYear() - d.getFullYear();
  const m = t.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--;
  return a >= 0 ? a : null;
};

/** Today's calendar date in Malaysia (YYYY-MM-DD). */
export const todayMalaysia = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Shared field styles: 44px+ tap height, full width on phones.
export const fieldClass = 'min-h-11 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-accent';
