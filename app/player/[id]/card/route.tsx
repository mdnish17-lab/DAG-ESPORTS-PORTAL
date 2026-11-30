import { ImageResponse } from 'next/og';
import { loadPlayerBundle } from '../../../../lib/playerData';
import { playerIdFromParam } from '../../../../lib/site';
import { WEEKLY_METRICS } from '../../../../lib/weeklyKpi';
import { cardTier, cardNumber, isStaffRole } from '../../../../lib/playerSummary';
import { getTeamTheme } from '../../../../lib/teamTheme';

// PNG player card (1080 × 1350, Instagram portrait). Refreshed at most every 5 minutes.
export const revalidate = 300;

const ABBR: Record<string, string> = {
  mechanics_score: 'MEC', macro_score: 'MAC', communication_score: 'COM',
  role_execution_score: 'ROL', discipline_score: 'DIS', hero_pool_score: 'HER',
};
const TIERS = {
  gold: { bg: 'linear-gradient(155deg, #fff1b8 0%, #e8b84a 28%, #8a5a12 62%, #2b1a05 100%)', text: '#2b1a05', label: 'GOLD' },
  silver: { bg: 'linear-gradient(155deg, #ffffff 0%, #c9d2dc 30%, #6b7682 65%, #1c2026 100%)', text: '#1c2026', label: 'SILVER' },
  bronze: { bg: 'linear-gradient(155deg, #ffd7b0 0%, #c47a3c 32%, #6b3515 66%, #1f0e05 100%)', text: '#1f0e05', label: 'BRONZE' },
  unrated: { bg: 'linear-gradient(155deg, #4b4b55 0%, #26262d 50%, #111114 100%)', text: '#ffffff', label: 'UNRATED' },
} as const;

/** The image renderer reads PNG/JPEG only, so photos are pre-fetched and embedded. */
async function embed(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !/image\/(png|jpe?g)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 3 * 1024 * 1024) return null;
    return `data:${type.split(';')[0]};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

const teamLogoPng = (team: string) => `/team-logos/png/${team.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = playerIdFromParam((await params).id);
  const bundle = id ? await loadPlayerBundle(id) : null;
  if (!bundle || isStaffRole(bundle.player.role)) return new Response('Not found', { status: 404 });
  const { player, summary, averages } = bundle;

  const tier = TIERS[cardTier(summary.overallEvaluation)];
  const ovr = cardNumber(summary.overallEvaluation);
  const [photo, logo] = await Promise.all([embed(player.image_url), embed(new URL(teamLogoPng(player.team), request.url).toString())]);
  const accent = getTeamTheme(player.team).accent;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `radial-gradient(circle at 50% 30%, ${accent}55, #0a0508 70%)` }}>
        <div style={{ display: 'flex', width: 760, height: 1064, padding: 10, borderRadius: 56, background: tier.bg, boxShadow: '0 40px 120px rgba(0,0,0,0.6)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', borderRadius: 48, background: tier.bg, padding: '44px 56px', color: tier.text, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1 }}>{ovr ?? '–'}</div>
                <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 6, textTransform: 'uppercase', opacity: 0.85 }}>{player.role}</div>
              </div>
              {logo ? <img src={logo} width={120} height={120} style={{ borderRadius: 999, border: '4px solid rgba(0,0,0,0.25)' }} /> : <div style={{ display: 'flex' }} />}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
              {photo
                ? <img src={photo} width={380} height={380} style={{ borderRadius: 999, objectFit: 'cover', border: '10px solid rgba(0,0,0,0.18)' }} />
                : <div style={{ display: 'flex', width: 380, height: 380, borderRadius: 999, alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.25)', color: '#fff', fontSize: 180, fontWeight: 900 }}>{player.ign.charAt(0).toUpperCase()}</div>}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 26, paddingBottom: 18, borderBottom: '3px solid rgba(0,0,0,0.18)', fontSize: 72, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 2 }}>
              {player.ign.length > 14 ? player.ign.slice(0, 13) + '…' : player.ign}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 22 }}>
              {WEEKLY_METRICS.map((m) => (
                <div key={m.key} style={{ display: 'flex', width: '33.33%', justifyContent: 'center', alignItems: 'baseline', marginBottom: 10 }}>
                  <span style={{ fontSize: 30, fontWeight: 700, opacity: 0.7, marginRight: 12 }}>{ABBR[m.key]}</span>
                  <span style={{ fontSize: 52, fontWeight: 900 }}>{cardNumber(averages[m.key]) ?? '–'}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'auto', fontSize: 24, fontWeight: 700, letterSpacing: 8, opacity: 0.65 }}>
              {`DAG ESPORTS · ${player.team.toUpperCase()} · ${tier.label}`}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' },
    },
  );
}
