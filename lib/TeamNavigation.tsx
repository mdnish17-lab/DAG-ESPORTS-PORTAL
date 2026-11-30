'use client';

import Link from 'next/link';
import { teamHref } from './site';
import { useT, LangToggle, type TKey } from './i18n';

const tabs: Array<{ href: string; key: TKey }> = [
  { href: '/team-performance', key: 'nav.performance' },
  { href: '/roster', key: 'nav.roster' },
  { href: '/achievement', key: 'nav.achievement' },
  { href: '/evaluation', key: 'nav.evaluation' },
  { href: '/stats', key: 'nav.stats' },
];

/**
 * Team page tabs. On phones this is a single sticky, swipeable row instead of a
 * three-row grid, so the content starts higher up the screen.
 */
export default function TeamNavigation({ current, team }: { current: string; team?: string }) {
  const t = useT();
  const href = (path: string) => (team ? teamHref(path, team) : path);
  return (
    <nav aria-label="Team website pages"
      className="sticky top-0 z-40 -mx-4 mb-6 w-[calc(100%+2rem)] min-w-0 border-y border-white/10 bg-[#100e11]/95 px-2 py-2 shadow-lg backdrop-blur sm:static sm:mx-0 sm:mb-8 sm:w-full sm:rounded-2xl sm:border sm:p-3">
      <div className="scroll-row flex snap-x gap-2 overflow-x-auto lg:flex-wrap lg:items-center">
        <Link href="/" className="flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 text-center text-xs font-bold text-gray-200 hover:border-accent hover:text-accent">
          <span aria-hidden="true" className="mr-1">←</span>{t('nav.home')}
        </Link>
        {tabs.map((tab) => {
          const active = tab.href === current;
          return (
            <Link key={tab.href} href={href(tab.href)} aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border px-4 text-center text-xs font-black uppercase tracking-wide transition-colors ${active
                ? 'border-accent bg-accent text-white'
                : 'border-gray-700 bg-[#1a171b] text-gray-300 hover:border-accent hover:text-accent'}`}>
              {t(tab.key)}
            </Link>
          );
        })}
        <Link href="/management"
          className="flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border border-accent/35 bg-accent/10 px-4 text-center text-xs font-black uppercase tracking-wide text-accent hover:bg-accent/20 lg:ml-auto">
          {t('nav.management')}
        </Link>
        <LangToggle className="snap-start" />
      </div>
    </nav>
  );
}
