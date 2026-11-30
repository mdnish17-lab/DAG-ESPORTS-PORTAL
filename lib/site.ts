/**
 * Public site address used for link previews, the sitemap and canonical URLs.
 * Set NEXT_PUBLIC_SITE_URL in Vercel to your custom domain if you have one;
 * otherwise Vercel's production domain is used automatically.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

export const SITE_NAME = 'DAG Esports';
export const SITE_DESCRIPTION =
  'Official DAG Esports (De Ant Gaming) website — seven MLBB teams across the Men and Ladies Divisions, rosters, match results, player evaluations and achievements.';

/** URL-friendly player address: /player/12-nishikudo (the id keeps it unique). */
export function playerPath(id: number | string, ign?: string | null): string {
  const slug = (ign || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `/player/${id}${slug ? '-' + slug : ''}`;
}

/** Reads the numeric id back out of "12-nishikudo". */
export function playerIdFromParam(param: string): number | null {
  const id = Number.parseInt(param, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Link to a team page with the team pre-selected (read by useActiveTeam). */
export const teamHref = (path: string, team: string) => `${path}?team=${encodeURIComponent(team)}`;
