/** Circular percentage meter used for attendance and win rate. */
const rateColor = (rate: number) => (rate >= 80 ? '#4ade80' : rate >= 50 ? '#facc15' : '#f87171');

export default function Ring({ value, size = 112, color }: { value: number; size?: number; color?: string }) {
  const c = color || rateColor(value);
  const inner = size - 24;
  return (
    <div
      className="rounded-full flex items-center justify-center shadow-lg"
      style={{ width: size, height: size, background: `conic-gradient(${c} ${Math.min(value, 100) * 3.6}deg, rgba(255,255,255,0.08) 0deg)` }}
    >
      <div className="rounded-full bg-[#121212] flex items-center justify-center" style={{ width: inner, height: inner }}>
        <span className="font-black text-2xl" style={{ color: c }}>{value}%</span>
      </div>
    </div>
  );
}
