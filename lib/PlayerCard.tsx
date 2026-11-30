import { WEEKLY_METRICS } from './weeklyKpi';
import { cardTier, cardNumber, type MetricAverages, type PlayerSummary } from './playerSummary';
import { playerPath } from './site';
import RemoteImage from './RemoteImage';
import TeamLogo from './TeamLogo';
import CardShareButtons from './CardShareButtons';

export const STAT_ABBR: Record<string, string> = {
  mechanics_score: 'MEC', macro_score: 'MAC', communication_score: 'COM',
  role_execution_score: 'ROL', discipline_score: 'DIS', hero_pool_score: 'HER',
};
const TIER_LABEL = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', unrated: 'Unrated' } as const;
const TIER_TEXT = { gold: 'text-[#2b1a05]', silver: 'text-[#1c2026]', bronze: 'text-[#1f0e05]', unrated: 'text-white' } as const;

/**
 * Collectible-style player card: overall rating (20–99), six KPI numbers,
 * gold / silver / bronze by rating. A PNG copy for sharing lives at /player/<id>/card.
 */
export default function PlayerCard({ player, summary, averages }: {
  player: { id: number; ign: string; role: string; team: string; image_url: string | null };
  summary: PlayerSummary;
  averages: MetricAverages;
}) {
  const tier = cardTier(summary.overallEvaluation);
  const ovr = cardNumber(summary.overallEvaluation);
  const text = TIER_TEXT[tier];
  const cardUrl = `${playerPath(player.id, player.ign)}/card`;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={`dag-tilt dag-shine dag-card-${tier} relative w-full max-w-[290px] rounded-[1.6rem] p-[3px] shadow-[0_25px_60px_-20px_rgba(0,0,0,0.9)]`}>
        <div className={`relative flex aspect-[5/7] flex-col overflow-hidden rounded-[1.45rem] dag-card-${tier} px-5 pb-5 pt-4 ${text}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.35),transparent_60%)]" />
          <div className="relative flex items-start justify-between">
            <div className="flex flex-col items-center leading-none">
              <span className="text-5xl font-black tracking-tight">{ovr ?? '–'}</span>
              <span className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] opacity-80">{player.role}</span>
            </div>
            <TeamLogo team={player.team} size={40} alt="" className="ring-1 ring-black/30" />
          </div>

          <div className="relative mx-auto -mt-2 flex flex-1 items-end justify-center">
            <RemoteImage src={player.image_url} alt={player.ign} width={170} height={170}
              className="h-36 w-36 rounded-full border-4 border-black/20 object-cover object-top shadow-xl"
              fallback={<div className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-black/20 bg-black/25 text-6xl font-black text-white/90">{player.ign.charAt(0).toUpperCase()}</div>} />
          </div>

          <p className="relative mt-3 truncate border-b border-current/20 pb-2 text-center text-2xl font-black uppercase tracking-wide">{player.ign}</p>

          <dl className="relative mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 text-center">
            {WEEKLY_METRICS.map((m) => (
              <div key={m.key} className="flex items-baseline justify-center gap-1.5">
                <dt className="text-[10px] font-bold uppercase opacity-70">{STAT_ABBR[m.key]}</dt>
                <dd className="text-lg font-black">{cardNumber(averages[m.key]) ?? '–'}</dd>
              </div>
            ))}
          </dl>
          <p className="relative mt-3 text-center text-[9px] font-black uppercase tracking-[0.3em] opacity-60">DAG Esports · {TIER_LABEL[tier]}</p>
        </div>
      </div>
      <CardShareButtons cardUrl={cardUrl} fileName={`${player.ign}-DAG-card.png`} title={`${player.ign} · ${player.team}`} />
    </div>
  );
}
