import type { MetadataRoute } from 'next';
import { siteUrl, playerPath, teamHref } from '../lib/site';
import { TEAMS } from '../lib/teamTheme';
import { createPublicClient } from '../lib/supabase-public';
import { isStaffRole } from '../lib/playerSummary';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/planner`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${base}/app`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];
  for (const team of TEAMS) {
    for (const path of ['/team-performance', '/roster', '/achievement', '/evaluation']) {
      pages.push({ url: base + teamHref(path, team), lastModified: now, changeFrequency: 'weekly', priority: 0.7 });
    }
  }
  const { data } = await createPublicClient().from('public_player_profiles').select('id,ign,role');
  for (const player of data || []) {
    if (isStaffRole(player.role)) continue;
    pages.push({ url: base + playerPath(player.id, player.ign), lastModified: now, changeFrequency: 'weekly', priority: 0.6 });
  }
  return pages;
}
