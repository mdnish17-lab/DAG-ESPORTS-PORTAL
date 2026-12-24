// Shared rules for the player and Manager / Coach application forms.
// Plain functions only, so the form, the server action and the inbox agree.

export const COUNTRIES = {
  Malaysia: { flag: '🇲🇾', code: '60', example: '123456789', regionLabel: 'State', town: 'e.g. Shah Alam',
    regions: ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu'] },
  Indonesia: { flag: '🇮🇩', code: '62', example: '81234567890', regionLabel: 'Province', town: 'e.g. Bandung',
    regions: ['Aceh', 'Bali', 'Banten', 'Central Java', 'East Java', 'East Kalimantan', 'Jakarta', 'Lampung', 'North Sulawesi', 'North Sumatra', 'Riau', 'Riau Islands', 'South Kalimantan', 'South Sulawesi', 'South Sumatra', 'West Java', 'West Kalimantan', 'West Sumatra', 'Yogyakarta', 'Other'] },
  Singapore: { flag: '🇸🇬', code: '65', example: '81234567', regionLabel: 'Region', town: 'e.g. Tampines',
    regions: ['Central', 'East', 'North', 'North-East', 'West'] },
  Philippines: { flag: '🇵🇭', code: '63', example: '9171234567', regionLabel: 'Region', town: 'e.g. Quezon City',
    regions: ['Metro Manila', 'Calabarzon', 'Central Luzon', 'Ilocos', 'Cagayan Valley', 'Bicol', 'Western Visayas', 'Central Visayas', 'Eastern Visayas', 'Davao', 'Northern Mindanao', 'Soccsksargen', 'Other'] },
} as const;
export type Country = keyof typeof COUNTRIES;
export const COUNTRY_NAMES = Object.keys(COUNTRIES) as Country[];
export const isCountry = (v: string): v is Country => COUNTRY_NAMES.includes(v as Country);
const CODES = COUNTRY_NAMES.map((c) => COUNTRIES[c].code);

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const TIMES = ['Morning (8am–12pm)', 'Afternoon (12–6pm)', 'Evening (6–10pm)', 'Late night (10pm–2am)'] as const;
export const OCCUPATIONS = ['Student', 'Working', 'Neither'] as const;
export const GENDERS = ['Male', 'Female'] as const;
export const COMMIT_PERIODS = ['3 months', '6 months', '1 year', 'Long term'] as const;
export const COACH_STYLES = ['Strict', 'Friendly', 'Hybrid'] as const;
export const YEARS_ESPORTS = ['Less than 1 year', '1–2 years', '3–5 years', 'More than 5 years'] as const;
export const YEARS_COACHING = ['Less than 1 year', '1–2 years', '3+ years'] as const;

export const MANAGER_RATINGS = [
  ['exp_roster', 'Managing a roster'], ['exp_scrims', 'Organising scrims'], ['exp_tournaments', 'Running tournament entries'],
  ['exp_welfare', 'Player welfare'], ['exp_sponsors', 'Dealing with sponsors and organisers'],
  ['skill_leadership', 'Leadership'], ['skill_communication', 'Communication'], ['skill_conflict', 'Conflict management'],
  ['skill_planning', 'Scheduling and planning'], ['skill_recruitment', 'Recruitment'],
] as const;
export const COACH_RATINGS = [
  ['skill_draft', 'Draft, picks and bans'], ['skill_meta', 'Meta knowledge'], ['skill_macro', 'Macro and rotation'],
  ['skill_replay', 'Replay analysis'], ['skill_leadership', 'Communication and leadership'],
] as const;

/** Short team code for the team picker: DAG Esports → DAGE, DAG Inferyx → DAGI … */
export function teamShort(team: string): string {
  if (team === 'Any team') return 'Any team';
  if (team === 'DAG Junior') return 'DAGJr';
  const word = team.replace(/^DAG\s+/i, '');
  return 'DAG' + word.charAt(0).toUpperCase();
}

export const RESUME_BUCKET = 'application-files';
export const RESUME_MAX_BYTES = 2 * 1024 * 1024;
export const RESUME_PATH = /^resumes\/[0-9a-f-]{36}\.pdf$/;

/** Digits only, no leading zeros, and no repeated country code. */
export function cleanLocalNumber(raw: string, code: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith(code) && d.length > code.length + 7) d = d.slice(code.length);
  return d.replace(/^0+/, '');
}

/** "+60123456789" from a country code and whatever the applicant typed. */
export function fullPhone(code: string, raw: string): string {
  return '+' + code + cleanLocalNumber(raw, code);
}

/**
 * Number for wa.me links (digits, with country code). Handles the new +60…
 * format and older entries typed as 012…, 6012… or +6012… (assumed Malaysian).
 */
export function whatsappNumber(phone: string | null | undefined): string {
  const d = String(phone ?? '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) return '60' + d.replace(/^0+/, '');
  if (CODES.some((c) => d.startsWith(c)) && d.length >= 9) return d;
  return '60' + d;
}

/** Prefilled WhatsApp message sent from the Application Inbox (same for every status). */
export function whatsappMessage(name: string, reviewerRole: string, position: string, discordUrl: string): string {
  const role = reviewerRole ? reviewerRole.charAt(0).toUpperCase() + reviewerRole.slice(1) : 'team';
  return `Hi ${name}, I'm DAG's ${role}. Thanks for applying to DE ANT GAMING as a ${position}! `
    + "We've received your application and would like to get to know you a bit more. "
    + 'Are you free for a short chat this week? '
    + `Meanwhile, join our Discord: ${discordUrl}`;
}

export function whatsappLink(phone: string | null | undefined, name: string, message?: string): string {
  const n = whatsappNumber(phone);
  if (!n) return '';
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(message || `Hi ${name}, this is DAG Esports about your application.`);
}

/** "+60 12-345 6789"-style text for showing a number. */
export function prettyPhone(phone: string | null | undefined): string {
  const n = whatsappNumber(phone);
  if (!n) return '';
  const code = CODES.find((c) => n.startsWith(c)) ?? '';
  const rest = n.slice(code.length);
  const grouped = rest.length > 7 ? rest.slice(0, rest.length - 7) + '-' + rest.slice(-7, -4) + ' ' + rest.slice(-4) : rest.slice(0, rest.length - 4) + ' ' + rest.slice(-4);
  return '+' + code + ' ' + grouped.trim();
}

export const SOCIALS = {
  facebook: { label: 'Facebook', base: 'https://www.facebook.com/', at: false, host: /(^|\.)(facebook\.com|fb\.com)$/ },
  instagram: { label: 'Instagram', base: 'https://www.instagram.com/', at: false, host: /(^|\.)instagram\.com$/ },
  tiktok: { label: 'TikTok', base: 'https://www.tiktok.com/@', at: true, host: /(^|\.)tiktok\.com$/ },
  threads: { label: 'Threads', base: 'https://www.threads.com/@', at: true, host: /(^|\.)threads\.(net|com)$/ },
} as const;
export type Social = keyof typeof SOCIALS;
export const SOCIAL_KEYS = Object.keys(SOCIALS) as Social[];

/** Accepts "@name", "name" or a full profile link; returns a safe link or ''. */
export function socialUrl(kind: Social, value: string | null | undefined): string {
  const v = String(value ?? '').trim();
  if (!v) return '';
  const s = SOCIALS[kind];
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && s.host.test(u.hostname.toLowerCase()) ? u.toString() : '';
    } catch { return ''; }
  }
  const handle = v.replace(/^@+/, '');
  return /^[A-Za-z0-9._-]{1,60}$/.test(handle) ? s.base + handle : '';
}

/** Valid social input: empty, a handle, or a link to that platform. */
export const validSocial = (kind: Social, value: string) => !value.trim() || !!socialUrl(kind, value);

export const validDiscord = (v: string) => /^[A-Za-z0-9._]{2,32}$/.test(v.replace(/^@+/, ''));

/* ---------- Accepted applicant → team roster ---------- */
export const ROSTER_ROLES = ['Midlaner', 'Jungler', 'Roamer', 'Goldlaner', 'Explaner', 'Coach', 'Manager'] as const;
export const ROSTER_TEAMS = ['DAG Esports', 'DAG Inferyx', 'DAG Ascend', 'DAG Junior', 'DAG Bornexy', 'DAG Ladies', 'DAG Montrix', 'DAG Valkyrie'] as const;
export type RosterDraft = {
  team: string; role: string; ign: string; full_name: string; date_of_birth: string; stay: string;
  mlbb_id: string; mlbb_server: string; main_hero: string; achievements: string;
};
type AppLike = {
  kind: string; display_name?: string | null; real_name?: string | null; birth_date?: string | null; town?: string | null; state?: string | null;
  team?: string | null; player_role?: string | null; mlbb_id?: string | null; server_id?: string | null; favourite_heroes?: string | null;
  achievements?: string | null; staff?: Record<string, unknown> | null;
};
/** Roster details filled in from an application (all editable before adding). */
export function rosterDraftFrom(a: AppLike): RosterDraft {
  const staff = a.staff ?? {};
  const ign = a.kind === 'recruitment' ? a.display_name : (typeof staff.ign === 'string' && staff.ign.trim()) || a.display_name;
  const role = a.kind === 'coach' ? 'Coach' : a.kind === 'manager' ? 'Manager' : (ROSTER_ROLES as readonly string[]).includes(a.player_role ?? '') ? a.player_role! : '';
  const team = (ROSTER_TEAMS as readonly string[]).includes(a.team ?? '') ? a.team! : '';
  return {
    team, role, ign: (ign ?? '').trim(), full_name: tidyName(a.real_name), date_of_birth: a.birth_date ?? '',
    stay: tidyName([a.town, a.state].map((v) => (v ?? '').trim()).filter(Boolean).join(', ')),
    mlbb_id: a.kind === 'manager' ? '' : a.mlbb_id ?? '', mlbb_server: a.kind === 'manager' ? '' : a.server_id ?? '',
    main_hero: a.kind === 'recruitment' ? ((a.favourite_heroes ?? '').split(/[,/\n]/)[0] ?? '').trim().toUpperCase() : '',
    achievements: (a.achievements ?? '').trim(),
  };
}

/* ---------- Neat names for display ---------- */
const NAME_LOWER = new Set(['bin', 'binti', 'bte', 'bt', 'b.', 'bt.', 'a/l', 'a/p', 'al', 'ap', '@', 'van', 'de', 'der', 'dos', 'da']);
/**
 * Tidy capitals for real names and places: "muhammad izz BIN ahmad" → "Muhammad Izz bin Ahmad",
 * "melaka tengah" → "Melaka Tengah". Words with digits are left alone. Display only; the saved text is unchanged.
 */
export function tidyName(value: string | null | undefined): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ').split(' ').map((w, i) => {
    if (!w || /\d/.test(w)) return w;
    const low = w.toLowerCase();
    if (i > 0 && NAME_LOWER.has(low)) return low;
    return low.replace(/(^|[-'’(])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
  }).join(' ');
}
