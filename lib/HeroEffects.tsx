'use client';

import { useEffect, useState } from 'react';

const TEAM_COLOURS = ['#ef442b', '#f0a51e', '#f04430', '#f4b323', '#ffbf24', '#c8196b', '#ff6eb4', '#f47b20'];
const LINE_1 = 'Built to compete.';
const LINE_2 = 'United to win.';
const SEEN_KEY = 'dag-hero-intro-seen';

/**
 * Front page effects (all off under "reduce motion"):
 * 1. Intro, once per visit: logo slam + shockwave + red slash + typed title.
 * 2. Hero glow slowly cycles through the eight team colours.
 * 3. Thin red bar at the top shows how far down the page you are.
 * The title is server-rendered in full, so search engines and screen readers
 * always get the complete text; the typing is only visual.
 */
export default function HeroEffects({ heroId = 'dag-hero' }: { heroId?: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    if (!hero) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers: number[] = [];

    // 2. Team colour cycle (pauses while the tab is hidden).
    let i = 0;
    const cycle = () => {
      if (document.hidden) return;
      hero.style.setProperty('--dag-team', TEAM_COLOURS[i % TEAM_COLOURS.length]);
      i++;
    };
    cycle();
    const colourTimer = reduce ? 0 : window.setInterval(cycle, 3500);

    // 1. Intro, once per browser session.
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
    if (!reduce && !seen) {
      const l1 = hero.querySelector<HTMLElement>('[data-type-line="1"]');
      const l2 = hero.querySelector<HTMLElement>('[data-type-line="2"]');
      hero.classList.add('dag-hero-play');
      if (l1 && l2) {
        l1.textContent = '';
        l2.textContent = '';
        let a = 0;
        let b = 0;
        const step = () => {
          if (a < LINE_1.length) { l1.textContent = LINE_1.slice(0, ++a); timers.push(window.setTimeout(step, 38)); }
          else if (b < LINE_2.length) { l2.textContent = LINE_2.slice(0, ++b); timers.push(window.setTimeout(step, 42)); }
        };
        timers.push(window.setTimeout(step, 450));
      }
      timers.push(window.setTimeout(() => hero.classList.remove('dag-hero-play'), 2600));
    }

    // 3. Scroll progress.
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      if (colourTimer) window.clearInterval(colourTimer);
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      // If the intro was cut short, put the full title back.
      const l1 = hero.querySelector<HTMLElement>('[data-type-line="1"]');
      const l2 = hero.querySelector<HTMLElement>('[data-type-line="2"]');
      if (l1) l1.textContent = LINE_1;
      if (l2) l2.textContent = LINE_2;
    };
  }, [heroId]);

  return <div aria-hidden="true" className="dag-scroll-progress" style={{ transform: `scaleX(${progress})` }} />;
}
