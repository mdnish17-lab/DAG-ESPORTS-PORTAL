import 'server-only';
import { cache } from 'react';
import { createPublicClient } from './supabase-public';
import {
  summarizePlayer, metricAverages, isStaffRole,
  type PlayerStatRow, type PlayerSummary, type MetricAverages,
} from './playerSummary';

export type PublicProfile = {
  id: number; team: string; ign: string; role: string; main_hero: string | null;
  image_url: string | null; achievements: string | null; full_name: string | null;
};
export type TeamMatch = {
  id: number; match_date: string; opponent_name: string; match_type: string | null;
  result: string | null; dag_score: number | null; opponent_score: number | null;
};
export type PlayerBundle = {
  player: PublicProfile;
  matches: TeamMatch[];
  stats: PlayerStatRow[];
  summary: PlayerSummary;
  averages: MetricAverages;
  /** Average of every non-staff player in the team, for the radar comparison. */
  teamAverages: MetricAverages | null;
};

const STAT_COLUMNS = 'id,match_id,ign,status,kills,deaths,assists,mechanics_score,macro_score,communication_score,role_execution_score,discipline_score,hero_pool_score';

export const loadProfile = cache(async (id: number): Promise<PublicProfile | null> => {
  const { data } = await createPublicClient().from('public_player_profiles')
    .select('id,team,ign,role,main_hero,image_url,achievements,full_name').eq('id', id).maybeSingle();
  return (data as PublicProfile | null) ?? null;
});

/** Everything the player page and player card need, loaded once per request. */
export const loadPlayerBundle = cache(async (id: number): Promise<PlayerBundle | null> => {
  const player = await loadProfile(id);
  if (!player) return null;
  const supabase = createPublicClient();
  const [{ data: matchRows }, { data: teamProfiles }] = await Promise.all([
    supabase.from('matches').select('id,match_date,opponent_name,match_type,result,dag_score,opponent_score')
      .eq('team', player.team).eq('status', 'completed').order('match_date', { ascending: false }),
    supabase.from('public_player_profiles').select('ign,role').eq('team', player.team),
  ]);
  const matches = (matchRows || []) as TeamMatch[];
  const ids = matches.map((m) => m.id);
  let teamRows: Array<PlayerStatRow & { ign: string }> = [];
  if (ids.length) {
    const { data } = await supabase.from('public_match_player_stats').select(STAT_COLUMNS).in('match_id', ids).order('id', { ascending: false });
    teamRows = (data || []) as Array<PlayerStatRow & { ign: string }>;
  }
  const playerIgns = new Set((teamProfiles || []).filter((p) => !isStaffRole(p.role)).map((p) => p.ign));
  const stats = teamRows.filter((r) => r.ign === player.ign);
  const teamPlayerRows = teamRows.filter((r) => playerIgns.has(r.ign));
  const teamAverages = teamPlayerRows.length ? metricAverages(teamPlayerRows) : null;
  return {
    player,
    matches,
    stats,
    summary: summarizePlayer(stats, ids.length),
    averages: metricAverages(stats),
    teamAverages,
  };
});
