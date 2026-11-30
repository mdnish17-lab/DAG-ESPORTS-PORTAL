import type { CSSProperties } from 'react';
import CountUp from './CountUp';

/** Circular percentage meter used for attendance and win rate. Fills up from zero on arrival. */
const rateColor = (rate: number) => (rate >= 80 ? '#4ade80' : rate >= 50 ? '#facc15' : '#f87171');

export default function Ring({ value, size = 112, color }: { value: number; size?: number; color?: string }) {
  const c = color || rateColor(value);
  const inner = size - 24;
  const pct = Math.max(0, Math.min(value, 100));
  return (
    <div
      className="dag-ring flex items-center justify-center rounded-full shadow-lg"
      role="img" aria-label={`${value}%`}
      style={{
        width: size, height: size,
        ['--dag-ring' as string]: pct,
        background: `conic-gradient(${c} calc(var(--dag-ring) * 3.6deg), rgba(255,255,255,0.08) 0deg)`,
      } as CSSProperties}
    >
      <div className="flex items-center justify-center rounded-full bg-[#121212]" style={{ width: inner, height: inner }}>
        <span className="text-2xl font-black" style={{ color: c }} aria-hidden="true"><CountUp value={value} suffix="%" /></span>
      </div>
    </div>
  );
}
