"use client";

import { usePathname } from 'next/navigation';

// Decorations shared by every page:
//  - "DAG ESPORTS" text repeating down both sides of the screen (scrolls top -> bottom)
//  - "Made by NishiKudo" credit fixed in the viewport on every page
// This component is mounted only once in RootLayout so the side text and credit persist across all routes.

const WORD = 'DAG ESPORTS';
const REPEATS = 8;

function Column({ flip }: { flip?: boolean }) {
  const items = Array.from({ length: REPEATS });
  const half = (key: string) => (
    <div key={key} className="flex flex-col items-center">
      {items.map((_, i) => (
        <div key={i} className="flex flex-col items-center py-5">
          <span
            className="dag-side-word font-black"
            style={{
              writingMode: 'vertical-rl',
              transform: flip ? 'rotate(180deg)' : undefined,
              color: 'var(--accent-color, #ef3f33)',
            }}
          >
            {WORD}
          </span>
          <span className="mt-5 text-[10px]" style={{ color: 'var(--accent-color, #ef3f33)' }}>◆</span>
        </div>
      ))}
    </div>
  );
  return (
    <div className="dag-fall flex flex-col" style={{ animation: 'dagFall 60s linear infinite', willChange: 'transform' }}>
      {half('a')}
      {half('b')}
    </div>
  );
}

export default function SiteDecor() {
  const pathname = usePathname();
  const hideAmbientBackground = pathname === '/planner' || pathname.startsWith('/planner/');
  return (
    <>
      <style>{`
        @keyframes dagFall { from { transform: translateY(-50%); } to { transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) { .dag-fall { animation: none !important; } }
      `}</style>

      {/* Subtle DAG emblem atmosphere behind page content; animations stop when reduced motion is preferred. */}
      {!hideAmbientBackground && (
        <div aria-hidden="true" className="dag-animated-background pointer-events-none fixed inset-0 z-[19] overflow-hidden select-none">
          <div className="dag-ambient-glow dag-ambient-glow-left" />
          <div className="dag-ambient-glow dag-ambient-glow-right" />
          <div className="dag-background-logo" />
          <div className="dag-background-ring" />
        </div>
      )}

      <div aria-hidden className="fixed inset-y-0 left-0 z-[25] hidden w-10 overflow-hidden opacity-20 pointer-events-none select-none sm:block md:w-14 md:opacity-25">
        <Column />
      </div>
      <div aria-hidden className="fixed inset-y-0 right-0 z-[25] hidden w-10 overflow-hidden opacity-20 pointer-events-none select-none sm:block md:w-14 md:opacity-25">
        <Column flip />
      </div>

      <div className="dag-site-credit fixed bottom-20 right-2 z-[60] rounded-full border border-white/15 bg-black/85 px-3 py-1 text-[10px] tracking-wide text-gray-200 shadow-lg backdrop-blur pointer-events-none select-none sm:bottom-3 sm:right-4 sm:text-[11px]">
        Made by <span className="font-bold" style={{ color: 'var(--accent-color, #ef3f33)' }}>NishiKudo</span>
      </div>
    </>
  );
}