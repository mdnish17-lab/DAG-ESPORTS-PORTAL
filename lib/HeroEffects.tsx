'use client';

import { useEffect, useState } from 'react';
import { TEAMS, TEAM_DIVISIONS, getTeamTheme } from './teamTheme';

const TEAM_COLOURS = TEAMS.map((t) => getTeamTheme(t).accent);
const CYCLE_MS = 3500;
const LINE_1 = 'Built to compete.';
const LINE_2 = 'United to win.';
const SEEN_KEY = 'dag-hero-intro-seen';

/**
 * Front page effects (all off under "reduce motion"):
 * 1. Intro, once per visit: logo slam + shockwave + red slash + typed title.
 * 2. Team showcase: logo, name and hero colour cycle through all eight teams.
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

    // 2. Team showcase: every 3.5 s the next team's logo slams in and the hero
    //    takes that team's colour. Tap a logo in the row to jump; hovering the
    //    logo pauses it. Pauses while the tab is hidden.
    const logos = [...hero.querySelectorAll<HTMLElement>('[data-hero-logo]')];
    const picks = [...hero.querySelectorAll<HTMLButtonElement>('[data-hero-pick]')];
    const nameEl = hero.querySelector<HTMLElement>('[data-hero-name]');
    const divEl = hero.querySelector<HTMLElement>('[data-hero-division]');
    const shock = hero.querySelector<HTMLElement>('.dag-hero-shock');
    const flash = hero.querySelector<HTMLElement>('.dag-hero-flash');
    const replay = (el: HTMLElement | null, cls = 'go') => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    hero.style.setProperty('--dag-cycle', CYCLE_MS + 'ms');
    let i = 0, hovering = false, colourTimer = 0;
    const show = (n: number, fx = true) => {
      i = (n + TEAMS.length) % TEAMS.length;
      hero.style.setProperty('--dag-team', TEAM_COLOURS[i]);
      logos.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.classList.remove('slam'); if (k === i) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true'); });
      if (fx && !reduce) { replay(logos[i], 'slam'); replay(shock); replay(flash); }
      if (nameEl) { nameEl.textContent = TEAMS[i]; if (fx && !reduce) replay(nameEl, 'pop'); }
      if (divEl) divEl.textContent = (TEAM_DIVISIONS['Ladies Division'] as readonly string[]).includes(TEAMS[i]) ? 'Ladies Division' : 'Men Division';
      picks.forEach((b, k) => { b.setAttribute('aria-current', String(k === i)); const bar = b.querySelector<HTMLElement>('s'); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } });
    };
    const schedule = () => {
      window.clearInterval(colourTimer);
      if (reduce || hovering) return;
      colourTimer = window.setInterval(() => { if (!document.hidden) show(i + 1); }, CYCLE_MS);
    };
    const onPick = (e: Event) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-hero-pick]'); if (!b) return; show(Number(b.dataset.heroPick)); schedule(); };
    const stack = hero.querySelector<HTMLElement>('.dag-hero-logo');
    const enter = () => { hovering = true; hero.classList.add('paused'); window.clearInterval(colourTimer); };
    const leave = () => { hovering = false; hero.classList.remove('paused'); schedule(); };
    hero.addEventListener('click', onPick);
    stack?.addEventListener('mouseenter', enter);
    stack?.addEventListener('mouseleave', leave);
    show(0, false);
    schedule();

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
      window.clearInterval(colourTimer);
      hero.removeEventListener('click', onPick);
      stack?.removeEventListener('mouseenter', enter);
      stack?.removeEventListener('mouseleave', leave);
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
