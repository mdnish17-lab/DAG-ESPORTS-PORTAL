'use client';

import Link from 'next/link';
import { teamHref } from './site';

const tabs = [
  { href: '/team-performance', label: 'Performance' },
  { href: '/roster', label: 'Roster' },
  { href: '/achievement', label: 'Achievement' },
  { href: '/evaluation', label: 'Evaluation' },
] as const;

/**
 * Team page tabs. On phones this is a single sticky, swipeable row instead of a
 * three-row grid, so the content starts higher up the screen.
 */
export default function TeamNavigation({ current, team }: { current: string; team?: string }) {
  const href = (path: string) => (team ? teamHref(path, team) : path);
  return (
    <nav aria-label="Team website pages"
      className="sticky top-0 z-40 -mx-4 mb-6 w-[calc(100%+2rem)] min-w-0 border-y border-white/10 bg-[#100e11]/95 px-2 py-2 shadow-lg backdrop-blur sm:static sm:mx-0 sm:mb-8 sm:w-full sm:rounded-2xl sm:border sm:p-3">
      <div className="flex snap-x gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-wrap lg:items-center [&::-webkit-scrollbar]:hidden">
        <Link href="/" className="flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 text-center text-xs font-bold text-gray-200 hover:border-accent hover:text-accent">
          <span aria-hidden="true" className="mr-1">←</span>DAG Home
        </Link>
        {tabs.map((tab) => {
          const active = tab.href === current;
          return (
            <Link key={tab.href} href={href(tab.href)} aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border px-4 text-center text-xs font-black uppercase tracking-wide transition-colors ${active
                ? 'border-accent bg-accent text-white'
                : 'border-gray-700 bg-[#1a171b] text-gray-300 hover:border-accent hover:text-accent'}`}>
              {tab.label}
            </Link>
          );
        })}
        <Link href="/management"
          className="flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border border-accent/35 bg-accent/10 px-4 text-center text-xs font-black uppercase tracking-wide text-accent hover:bg-accent/20 lg:ml-auto">
          Management
        </Link>
      </div>
    </nav>
  );
}
