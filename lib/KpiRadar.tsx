import { WEEKLY_METRICS } from './weeklyKpi';
import type { MetricAverages } from './playerSummary';

const SHORT: Record<string, string> = {
  mechanics_score: 'Mechanics', macro_score: 'Macro', communication_score: 'Comms',
  role_execution_score: 'Role', discipline_score: 'Discipline', hero_pool_score: 'Hero Pool',
};

/**
 * Hexagon chart of the six KPI categories (1–5). Optional team average drawn
 * as a dashed outline for comparison. Pure SVG: renders on the server.
 */
export default function KpiRadar({ player, team, size = 300, label = 'Player' }: {
  player: MetricAverages; team?: MetricAverages | null; size?: number; label?: string;
}) {
  const pad = 58;
  const c = size / 2;
  const r = c - pad;
  const n = WEEKLY_METRICS.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const point = (i: number, value: number) => {
    const ratio = Math.max(0, Math.min(1, (value - 0) / 5));
    return [c + Math.cos(angle(i)) * r * ratio, c + Math.sin(angle(i)) * r * ratio] as const;
  };
  const poly = (vals: MetricAverages) =>
    WEEKLY_METRICS.map((m, i) => point(i, vals[m.key] ?? 0).join(',')).join(' ');
  const hasPlayer = WEEKLY_METRICS.some((m) => player[m.key] != null);

  return (
    <figure className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img"
        aria-label={`KPI radar: ${WEEKLY_METRICS.map((m) => `${m.label} ${player[m.key]?.toFixed(1) ?? 'not rated'}`).join(', ')}`}>
        {/* rings at 1–5 */}
        {[1, 2, 3, 4, 5].map((level) => (
          <polygon key={level} points={WEEKLY_METRICS.map((_, i) => point(i, level).join(',')).join(' ')}
            fill={level === 5 ? 'rgba(255,255,255,0.03)' : 'none'} stroke="rgba(255,255,255,0.10)" strokeWidth={1} />
        ))}
        {WEEKLY_METRICS.map((m, i) => {
          const [x, y] = point(i, 5);
          return <line key={m.key} x1={c} y1={c} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" />;
        })}
        {team && (
          <polygon points={poly(team)} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={1.5} strokeDasharray="4 4" />
        )}
        {hasPlayer && (
          <g className="dag-radar-shape" style={{ transformOrigin: `${c}px ${c}px` }}>
            <polygon points={poly(player)} fill="var(--accent-color)" fillOpacity={0.28} stroke="var(--accent-color)" strokeWidth={2.5} strokeLinejoin="round" />
            {WEEKLY_METRICS.map((m, i) => {
              const v = player[m.key];
              if (v == null) return null;
              const [x, y] = point(i, v);
              return <circle key={m.key} cx={x} cy={y} r={4} fill="#fff" stroke="var(--accent-color)" strokeWidth={2} />;
            })}
          </g>
        )}
        {WEEKLY_METRICS.map((m, i) => {
          const [x, y] = point(i, 6.15);
          const v = player[m.key];
          return (
            <g key={m.key}>
              <text x={x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill="rgba(255,255,255,0.65)" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{SHORT[m.key]}</text>
              <text x={x} y={y + 10} textAnchor="middle" fontSize={14} fontWeight={900} fill={m.color}>{v == null ? '—' : v.toFixed(1)}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-gray-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent" />{label}</span>
        {team && <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed border-white/60" />Team average</span>}
      </figcaption>
    </figure>
  );
}
