'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { TEAM_DIVISIONS, getTeamTheme, themeStyle } from './teamTheme';
import { teamHref } from './site';
import { useT, type TKey } from './i18n';
import './team-pages.css';

type Props = {
  team: string;
  onTeamChange: (team: string) => void;
  /** Page name, used for screen readers. */
  section: string;
  /** Route of this page, highlights the active tab. */
  current: string;
  /** Kept for older callers; the new design does not draw an extra backdrop. */
  backdrop?: ReactNode;
  children: ReactNode;
};

const TABS: Array<{ href: string; key: TKey; icon: string }> = [
  { href: '/team-performance', key: 'nav.performance', icon: '📊' },
  { href: '/roster', key: 'nav.roster', icon: '👥' },
  { href: '/achievement', key: 'nav.achievement', icon: '🏆' },
  { href: '/evaluation', key: 'nav.evaluation', icon: '⭐' },
];

const DIVISION_OF: Record<string, string> = Object.fromEntries(
  Object.entries(TEAM_DIVISIONS).flatMap(([division, names]) => names.map((name) => [name, division])),
);

/** Sideways team row: arrows, edge fades, mouse drag and wheel scrolling. */
function TeamRail({ team, onTeamChange }: { team: string; onTeamChange: (team: string) => void }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ fits: true, atStart: true, atEnd: true });
  const drag = useRef({ down: false, moved: false, x: 0, left: 0 });

  const update = useCallback(() => {
    const r = railRef.current;
    if (!r) return;
    const max = r.scrollWidth - r.clientWidth;
    setState({ fits: max <= 2, atStart: r.scrollLeft <= 2, atEnd: r.scrollLeft >= max - 2 });
  }, []);

  useEffect(() => {
    const r = railRef.current;
    if (!r) return;
    update();
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && r.scrollWidth > r.clientWidth) {
        e.preventDefault();
        r.scrollLeft += e.deltaY;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.current.down) return;
      const dx = e.clientX - drag.current.x;
      if (Math.abs(dx) > 4) { drag.current.moved = true; r.classList.add('drag'); }
      r.scrollLeft = drag.current.left - dx;
    };
    const onUp = () => { if (drag.current.down) { drag.current.down = false; r.classList.remove('drag'); } };
    r.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', update);
    return () => {
      r.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', update);
    };
  }, [update]);

  // Keep the chosen team in view.
  useEffect(() => {
    const on = railRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    on?.scrollIntoView({ inline: 'center', block: 'nearest' });
    update();
  }, [team, update]);

  const step = () => Math.max(160, (railRef.current?.clientWidth || 300) * 0.7);
  const cls = ['tp-railwrap', state.fits ? 'fits' : '', state.atStart ? 'at-start' : '', state.atEnd ? 'at-end' : ''].join(' ');

  return (
    <>
      <div className={cls}>
        <button type="button" className="tp-arr l" aria-label="Scroll teams left" onClick={() => railRef.current?.scrollBy({ left: -step(), behavior: 'smooth' })}>‹</button>
        <div ref={railRef} className="tp-rail" role="group" aria-label="Choose team" onScroll={update}
          onPointerDown={(e) => { if (e.pointerType !== 'mouse') return; drag.current = { down: true, moved: false, x: e.clientX, left: railRef.current?.scrollLeft || 0 }; }}
          onClickCapture={(e) => { if (drag.current.moved) { e.stopPropagation(); e.preventDefault(); drag.current.moved = false; } }}>
          {Object.values(TEAM_DIVISIONS).flat().map((name) => {
            const theme = getTeamTheme(name);
            return (
              <button key={name} type="button" aria-pressed={name === team} onClick={() => onTeamChange(name)}
                style={{ ['--c' as string]: theme.accent }}>
                <Image src={theme.logo} alt="" width={68} height={68} sizes="34px" draggable={false} />
                {name.replace('DAG ', '')}
              </button>
            );
          })}
        </div>
        <button type="button" className="tp-arr r" aria-label="Scroll teams right" onClick={() => railRef.current?.scrollBy({ left: step(), behavior: 'smooth' })}>›</button>
      </div>
      <p className="tp-rhint">← Swipe or tap the arrows to see all teams →</p>
    </>
  );
}

/**
 * Shared layout for Team Performance, Roster, Achievement and Evaluation:
 * team row, team banner and tabs, in the team's colours.
 */
export default function TeamPageShell({ team, onTeamChange, section, current, children }: Props) {
  const t = useT();
  const theme = getTeamTheme(team);
  const division = DIVISION_OF[team] || '';
  return (
    <main className="tp" style={themeStyle(team)} aria-label={`${team} · ${section}`}>
      <div className="tp-wrap">
        <div className="tp-top">
          <Link href="/" className="tp-back">← {t('nav.home')}</Link>
          <nav className="tp-links" aria-label="More">
            <Link href="/app" aria-label="App and alerts" title="App & alerts">🔔</Link>
            <Link href="/management" className="mg">{t('nav.management')}</Link>
          </nav>
        </div>

        <TeamRail team={team} onTeamChange={onTeamChange} />

        <header className="tp-banner">
          <Image className="tp-bglogo" src={theme.logo} alt="" width={300} height={300} aria-hidden="true" />
          <div className="tp-logo" key={team}>
            <span className="lring" aria-hidden="true" />
            <Image src={theme.logo} alt={`${team} logo`} width={300} height={300} sizes="150px" priority />
          </div>
          <div className="tp-info">
            {division && <span className="tp-div">{t(`division.${division}` as TKey)}</span>}
            <h1>{team}</h1>
            <p className="tp-org">De Ant Gaming E-Sports</p>
          </div>
        </header>

        <nav className="tp-tabs" aria-label="Team website pages">
          {TABS.map((tab) => (
            <Link key={tab.href} href={teamHref(tab.href, team)} aria-current={tab.href === current ? 'page' : undefined}>
              <span aria-hidden="true">{tab.icon}</span>{t(tab.key)}
            </Link>
          ))}
        </nav>

        <div className="tp-panel" key={`${current}-${team}`}>{children}</div>
      </div>
    </main>
  );
}
