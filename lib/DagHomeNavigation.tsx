'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useT, type TKey } from './i18n';
import { useSlidingPill } from './useSlidingPill';

const SECTIONS: Array<{ id: string; key: TKey }> = [
  { id: 'about-owner', key: 'nav.meetOwner' },
  { id: 'dag-teams', key: 'nav.teamList' },
  { id: 'player-of-the-month', key: 'nav.playerOfMonth' },
  { id: 'dag-hall-of-fame', key: 'nav.hallOfFame' },
];

/**
 * Organization navigation. On the home page it sticks to the top and the
 * highlight follows the section you are reading (scroll-spy).
 */
export default function DagHomeNavigation({ current = 'home' }: { current?: 'home' | 'planner' | 'app' }) {
  const t = useT();
  const onHome = current === 'home';
  const [visible, setVisible] = useState<string[]>(SECTIONS.map((s) => s.id));
  const [activeId, setActiveId] = useState<string | null>(onHome ? null : 'planner');

  useEffect(() => {
    if (!onHome) return;
    // Hide links to sections that are not on the page (e.g. no Player of the Month yet).
    setVisible(SECTIONS.map((s) => s.id).filter((id) => document.getElementById(id)));
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
      const first = SECTIONS.find((s) => seen.get(s.id));
      setActiveId(first ? first.id : null);
    }, { rootMargin: '-35% 0px -55% 0px' });
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [onHome]);

  const { containerRef, itemRef, pillStyle, pillClass } = useSlidingPill(activeId);
  const link = 'dag-press relative z-10 flex min-h-11 shrink-0 snap-start items-center justify-center rounded-xl px-4 text-center text-[11px] font-bold uppercase tracking-wide transition-colors duration-300 sm:text-xs';

  return (
    <nav aria-label="DAG Esports organization navigation"
      className={`${onHome ? 'md:sticky md:top-2 md:z-50' : ''} dag-home-nav mt-4 min-w-0 w-full rounded-2xl border border-white/10 bg-[#130e0e]/80 p-1.5 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md`}>
      <div ref={containerRef} className="scroll-row relative flex snap-x items-center gap-1 overflow-x-auto sm:justify-center">
        <span aria-hidden="true" className={`${pillClass} bg-red-500/25 ring-1 ring-red-400/60`} style={pillStyle} />
        {SECTIONS.filter((s) => visible.includes(s.id)).map((s) => (
          <Link key={s.id} ref={itemRef(s.id)} href={(onHome ? '' : '/') + '#' + s.id}
            className={`${link} ${activeId === s.id ? 'text-red-50' : 'text-gray-300 hover:text-white'}`}>
            {t(s.key)}
          </Link>
        ))}
        <Link ref={itemRef('planner')} href="/planner" aria-current={current === 'planner' ? 'page' : undefined}
          className={`${link} ${current === 'planner' ? 'text-red-50' : 'text-gray-300 hover:text-white'}`}>
          {t('nav.planner')}
        </Link>
        <Link ref={itemRef('app')} href="/app" className={`${link} ${current === 'app' ? 'text-red-50' : 'text-gray-300 hover:text-white'}`}>
          🔔 App &amp; Alerts
        </Link>
        <Link href="/management"
          className={`${link} border border-red-500/50 bg-red-500/10 font-black text-red-200 hover:bg-red-500/20`}>
          {t('nav.management')}
        </Link>
      </div>
    </nav>
  );
}
