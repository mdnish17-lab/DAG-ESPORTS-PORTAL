'use client';

import Link from 'next/link';
import { teamHref } from './site';
import { useT, type TKey } from './i18n';
import { useSlidingPill } from './useSlidingPill';

const tabs: Array<{ href: string; key: TKey }> = [
  { href: '/team-performance', key: 'nav.performance' },
  { href: '/roster', key: 'nav.roster' },
  { href: '/achievement', key: 'nav.achievement' },
  { href: '/evaluation', key: 'nav.evaluation' },
];

/**
 * Team page tabs. A highlight slides from the previous tab to the new one
 * (remembered across page changes). On phones it is one sticky, swipeable row
 * that keeps the active tab centred.
 */
export default function TeamNavigation({ current, team }: { current: string; team?: string }) {
  const t = useT();
  const href = (path: string) => (team ? teamHref(path, team) : path);
  const { containerRef, itemRef, pillStyle, pillClass } = useSlidingPill(current, 'dag-team-tab-pill');

  return (
    <nav aria-label="Team website pages"
      className="sticky top-0 z-40 -mx-4 mb-6 w-[calc(100%+2rem)] min-w-0 border-y border-white/10 bg-[#100e11]/85 px-2 py-2 shadow-lg backdrop-blur-md sm:static sm:mx-0 sm:mb-8 sm:w-full sm:rounded-2xl sm:border sm:bg-[#100e11]/90 sm:p-2">
      <div ref={containerRef} className="scroll-row relative flex snap-x items-center gap-1.5 overflow-x-auto">
        <span aria-hidden="true" className={`${pillClass} bg-accent shadow-[0_6px_24px_-6px_var(--accent-glow)]`} style={pillStyle} />
        <Link href="/" className="dag-press relative z-10 flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl px-4 text-center text-xs font-bold text-gray-300 transition-colors hover:text-white">
          <span aria-hidden="true" className="mr-1.5 transition-transform group-hover:-translate-x-0.5">←</span>{t('nav.home')}
        </Link>
        <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-white/10" />
        {tabs.map((tab) => {
          const active = tab.href === current;
          return (
            <Link key={tab.href} ref={itemRef(tab.href)} href={href(tab.href)} aria-current={active ? 'page' : undefined}
              className={`dag-press relative z-10 flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl px-4 text-center text-xs font-black uppercase tracking-wide transition-colors duration-300 ${active ? 'text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
              {t(tab.key)}
            </Link>
          );
        })}
        <Link href="/app" aria-label="App and alerts" title="App & alerts"
          className="dag-press relative z-10 ml-auto flex min-h-11 min-w-11 shrink-0 snap-start items-center justify-center rounded-xl text-base text-gray-300 hover:bg-white/5 hover:text-white">
          🔔
        </Link>
        <Link href="/management"
          className="dag-press relative z-10 flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl border border-accent/35 px-4 text-center text-xs font-black uppercase tracking-wide text-accent transition-colors hover:bg-accent/15">
          {t('nav.management')}
        </Link>
      </div>
    </nav>
  );
}
