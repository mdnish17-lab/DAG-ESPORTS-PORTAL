'use server';
import { randomUUID } from 'node:crypto';
import { createPublicClient } from '../../lib/supabase-public';
import { createAdminClient } from '../../lib/supabase-admin';
import { TEAMS } from '../../lib/teamTheme';
import { MLBB_RANKS, PLAYER_ROLES, ageFromBirthDate, validApplicationPhoto } from '../../lib/recruitment';
import {
  COUNTRIES, isCountry, DAYS, TIMES, OCCUPATIONS, GENDERS, COMMIT_PERIODS, COACH_STYLES, YEARS_ESPORTS, YEARS_COACHING,
  MANAGER_RATINGS, COACH_RATINGS, SOCIAL_KEYS, validSocial, validDiscord, fullPhone, cleanLocalNumber,
  RESUME_BUCKET, RESUME_PATH,
} from '../../lib/applications';

type Result = { ok: boolean; message: string };
const fail = (message: string): Result => ({ ok: false, message });
const has = <T extends string>(list: readonly T[], v: string): v is T => (list as readonly string[]).includes(v);

/** One-time upload link for a resume PDF; the file goes straight to private storage. */
export async function getResumeUploadUrl(): Promise<{ ok: true; path: string; token: string } | { ok: false; message: string }> {
  const admin = createAdminClient();
  if (!admin) return { ok: false, message: 'Resume upload is not available right now. You can still submit without it.' };
  const path = `resumes/${randomUUID()}.pdf`;
  const { data, error } = await admin.storage.from(RESUME_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, message: 'Resume upload is not available right now. You can still submit without it.' };
  return { ok: true, path, token: data.token };
}

async function resumeExists(path: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin || !RESUME_PATH.test(path)) return false;
  const name = path.slice('resumes/'.length);
  const { data } = await admin.storage.from(RESUME_BUCKET).list('resumes', { search: name, limit: 1 });
  return !!data?.some((f) => f.name === name);
}

export async function submitApplication(form: FormData): Promise<Result> {
  const f = (key: string, max = 2000) => String(form.get(key) ?? '').trim().slice(0, max);
  const all = (key: string) => form.getAll(key).map((v) => String(v));
  const kind = f('kind');
  if (kind !== 'recruitment' && kind !== 'manager' && kind !== 'coach') return fail('Please choose what you are applying for.');
  if (f('website_confirm')) return fail('Please try again.');
  if (f('consent') !== 'yes') return fail('Please tick the consent box before submitting.');

  // Shared: basics, contact, location, socials, availability.
  const real_name = f('real_name', 120), display_name = f('display_name', 60), birth_date = f('birth_date', 10), gender = f('gender');
  const age = ageFromBirthDate(birth_date);
  if (!real_name || !display_name || age === null) return fail('Please complete your name, nickname or IGN and date of birth.');
  if (!has(GENDERS, gender)) return fail('Please choose your gender.');
  if (age < 18 && f('guardian_consent') !== 'yes') return fail('Parent or guardian permission is required for applicants under 18.');

  const phoneCountry = f('phone_country'), country = f('country'), state = f('state', 60), town = f('town', 80);
  if (!isCountry(phoneCountry) || !isCountry(country)) return fail('Please choose your country.');
  const code = COUNTRIES[phoneCountry].code, local = cleanLocalNumber(f('phone', 40), code);
  if (local.length < 7 || local.length > 12) return fail('Please enter a valid WhatsApp number.');
  const phone = fullPhone(code, local);
  if (!(COUNTRIES[country].regions as readonly string[]).includes(state) || !town) return fail('Please choose your state or region and enter your town.');
  const discord = f('discord', 40).replace(/^@+/, '');
  if (!validDiscord(discord)) return fail('Please enter a valid Discord username.');
  const socials: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) {
    const v = f(k, 200);
    if (!validSocial(k, v)) return fail(`Please check your ${k[0].toUpperCase() + k.slice(1)} username or link.`);
    socials[k] = v;
  }
  const available_days = DAYS.filter((d) => all('available_days').includes(d));
  const available_times = TIMES.filter((t) => all('available_times').includes(t));
  if (!available_days.length || !available_times.length) return fail('Please choose the days and times you are available.');

  const row: Record<string, unknown> = {
    kind, status: 'pending', consent: true, guardian_consent: age < 18,
    real_name, display_name, birth_date, gender, phone, country, state, town, discord, ...socials,
    available_days, available_times, details: '', favourite_heroes: '', highest_stars: '',
  };
  const yn = (key: string) => { const v = f(key); return v === 'yes' ? true : v === 'no' ? false : null; };

  if (kind === 'recruitment') {
    const team = f('team'), player_role = f('player_role'), player_rank = f('player_rank');
    const mlbb_id = f('mlbb_id', 20), server_id = f('server_id', 10), highest_stars = f('highest_stars', 6);
    const occupation = f('occupation');
    if (![...TEAMS, 'Any team'].includes(team) || !has(PLAYER_ROLES, player_role) || !has(MLBB_RANKS, player_rank)) return fail('Please choose your team, role and current rank.');
    if (!/^\d{3,15}$/.test(mlbb_id) || !/^\d{1,8}$/.test(server_id)) return fail('Enter your MLBB ID and Server ID using numbers only.');
    if (highest_stars && !/^\d+$/.test(highest_stars)) return fail('Highest stars must be a whole number.');
    if (!has(OCCUPATIONS, occupation)) return fail('Please tell us if you are studying or working.');
    const profile_photo = f('profile_photo', 150000), hero = f('hero_photo', 150000), statistics_photo = f('statistics_photo', 150000);
    if (![profile_photo, hero, statistics_photo].every(validApplicationPhoto)) return fail('Please upload all 3 screenshots: account profile, favourite heroes and statistics.');
    Object.assign(row, {
      team, player_role, player_rank, mlbb_id, server_id, highest_stars, favourite_heroes: f('favourite_heroes', 300),
      occupation, occupation_detail: occupation === 'Neither' ? '' : f('occupation_detail', 120),
      achievements: f('achievements', 3000), details: f('details', 3000),
      profile_photo, hero_photos: [hero], statistics_photo,
    });
  } else {
    const ratings: Record<string, number> = {};
    for (const [key] of kind === 'manager' ? MANAGER_RATINGS : COACH_RATINGS) {
      const n = Number(f('rate_' + key));
      if (!Number.isInteger(n) || n < 1 || n > 5) return fail('Please rate every skill from 1 to 5.');
      ratings[key] = n;
    }
    const resume = f('resume_path', 80);
    if (resume && !(await resumeExists(resume))) return fail('Your resume did not finish uploading. Please choose the PDF again.');
    if (resume) row.resume_path = resume;
    const portfolio = f('portfolio', 300);
    if (portfolio && !/^https:\/\/\S+$/i.test(portfolio)) return fail('Your portfolio link must start with https://');

    if (kind === 'manager') {
      const years = f('years_esports'), period = f('commit_period'), about = f('about', 3000);
      const managed = yn('managed_before'), meetings = yn('meetings'), daily = yn('daily');
      if (!has(YEARS_ESPORTS, years) || managed === null) return fail('Please complete your esports background.');
      if (meetings === null || daily === null || !has(COMMIT_PERIODS, period)) return fail('Please complete the commitment questions.');
      if (about.length < 10) return fail('Please tell us why you want to manage a DAG team.');
      const photos: Record<string, string> = {};
      for (const [k, label] of [['achievement', 'achievement_photo'], ['certificate', 'certificate_photo']] as const) {
        const v = f(label, 150000);
        if (v && !validApplicationPhoto(v)) return fail('Please let your screenshots finish processing.');
        if (v) photos[k] = v;
      }
      Object.assign(row, {
        achievements: f('achievements', 3000),
        staff_photos: photos,
        staff: { ign: f('ign', 60), years_esports: years, managed_before: managed, previous_teams: f('previous_teams', 1000),
          tournaments: f('tournaments', 1000), ratings, meetings, daily, commit_period: period, about, portfolio },
      });
    } else {
      const team = f('team'), rank = f('player_rank'), highest = f('highest_rank'), style = f('style'), years = f('years_coaching');
      const mlbb_id = f('mlbb_id', 20), server_id = f('server_id', 10), coached = yn('coached_before');
      const fixed = yn('fixed_schedule'), scrims = yn('scrims'), probation = yn('probation');
      const q_discipline = f('q_discipline', 2000), q_underperform = f('q_underperform', 2000), why = f('why_dag', 2000);
      if (![...TEAMS, 'Any team'].includes(team)) return fail('Please choose which team you would prefer to coach.');
      if (!f('ign') || !/^\d{3,15}$/.test(mlbb_id) || !/^\d{1,8}$/.test(server_id) || !has(MLBB_RANKS, rank) || !has(MLBB_RANKS, highest)) return fail('Please complete your MLBB profile.');
      if (coached === null || !has(YEARS_COACHING, years)) return fail('Please complete your coaching experience.');
      if (!has(COACH_STYLES, style) || q_discipline.length < 5 || q_underperform.length < 5 || why.length < 5) return fail('Please answer the coaching approach questions.');
      if (fixed === null || scrims === null || probation === null) return fail('Please answer the commitment questions.');
      const profile_photo = f('profile_photo', 150000), heroes = f('hero_photo', 150000), statistics_photo = f('statistics_photo', 150000);
      if (![profile_photo, heroes, statistics_photo].every(validApplicationPhoto)) return fail('Please upload all 3 screenshots: MLBB profile, battlefield statistics and hero win rates.');
      Object.assign(row, {
        team, player_rank: rank, mlbb_id, server_id, achievements: f('achievements', 3000),
        profile_photo, hero_photos: [heroes], statistics_photo,
        staff: { ign: f('ign', 60), highest_rank: highest, coached_before: coached, years_coaching: years, teams_coached: f('teams_coached', 1000),
          ratings, style, q_discipline, q_underperform, why_dag: why, fixed_schedule: fixed, scrims, probation, portfolio },
      });
    }
  }

  const { error } = await createPublicClient().from('dag_portal_requests').insert(row);
  if (error) { console.error('Application submission failed', error.code, error.message); return fail('Unable to submit the application. Please try again.'); }
  return { ok: true, message: 'Application received. DAG management will contact you on WhatsApp.' };
}
