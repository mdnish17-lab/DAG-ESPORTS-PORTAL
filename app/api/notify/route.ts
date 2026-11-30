import { createClient } from '../../../lib/supabase-server';
import { notifyTeam } from '../../../lib/notify';
import { resultMessage, scheduledMessage, reportMessage, type MatchInfo } from '../../../lib/notificationMessages';
import { playerPath, siteUrl } from '../../../lib/site';
import { getTeamTheme } from '../../../lib/teamTheme';

/**
 * Called by the Coaches / Manager workspace right after saving:
 *   { type: 'result', matchId }      → final score saved
 *   { type: 'scheduled', matchId }   → new match scheduled
 *   { type: 'report', reportId }     → weekly coach report published
 * The wording is built here from the database, never from the request,
 * and only approved management accounts can trigger it.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });

  let body: { type?: string; matchId?: number; reportId?: number };
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }

  const base = siteUrl();

  if (body.type === 'result' || body.type === 'scheduled') {
    const { data: allowed } = await supabase.rpc('can_manage_dag', { action: 'edit_matches' });
    if (allowed !== true) return Response.json({ error: 'Not allowed' }, { status: 403 });
    if (!Number.isSafeInteger(body.matchId)) return Response.json({ error: 'matchId required' }, { status: 400 });
    const { data: match } = await supabase.from('matches')
      .select('id,team,opponent_name,match_type,match_date,match_time,result,dag_score,opponent_score,status,opponent_logo')
      .eq('id', body.matchId).maybeSingle();
    if (!match) return Response.json({ error: 'Match not found' }, { status: 404 });
    if (body.type === 'result' && match.status !== 'completed') return Response.json({ error: 'Match has no final result' }, { status: 409 });
    if (body.type === 'scheduled' && match.status !== 'upcoming') return Response.json({ error: 'Match is not scheduled' }, { status: 409 });
    const msg = body.type === 'result' ? resultMessage(match as MatchInfo) : scheduledMessage(match as MatchInfo);
    const result = await notifyTeam(match.team, body.type === 'result' ? 'results' : 'matches', msg, {
      thumbnailUrl: new URL(getTeamTheme(match.team).logo, base).toString(),
    });
    return Response.json({ ok: true, ...result });
  }

  if (body.type === 'report') {
    const { data: allowed } = await supabase.rpc('can_manage_dag', { action: 'edit_reports' });
    if (allowed !== true) return Response.json({ error: 'Not allowed' }, { status: 403 });
    if (!Number.isSafeInteger(body.reportId)) return Response.json({ error: 'reportId required' }, { status: 400 });
    const { data: report } = await supabase.from('weekly_player_reports').select('id,player_id,team,week_start').eq('id', body.reportId).maybeSingle();
    if (!report) return Response.json({ error: 'Report not found' }, { status: 404 });
    const { data: player } = await supabase.from('public_player_profiles').select('id,ign,image_url').eq('id', report.player_id).maybeSingle();
    if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });
    const msg = reportMessage({ team: report.team, ign: player.ign, weekStart: report.week_start, playerUrl: playerPath(player.id, player.ign) });
    // Reports go to phones only; they are not posted to Discord.
    const result = await notifyTeam(report.team, 'reports', msg, { discord: false });
    return Response.json({ ok: true, ...result });
  }

  return Response.json({ error: 'Unknown type' }, { status: 400 });
}
