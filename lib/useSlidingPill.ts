'use client';

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

type Box = { x: number; y: number; w: number; h: number };

/**
 * Sliding highlight behind the active tab.
 *
 * - `containerRef` goes on the tab row (position: relative), `itemRef(key)` on each tab.
 * - Moves smoothly when the active tab changes inside the same page.
 * - With `memoryKey`, it also remembers where the highlight was on the previous
 *   page and slides from there, so moving between team pages feels continuous.
 * - The active tab is scrolled into view on phones.
 */
export function useSlidingPill(activeKey: string | null, memoryKey?: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [box, setBox] = useState<Box | null>(null);
  const [instant, setInstant] = useState(true);
  const first = useRef(true);

  const itemRef = useCallback((key: string) => (el: HTMLElement | null) => {
    if (el) items.current.set(key, el);
    else items.current.delete(key);
  }, []);

  const measure = useCallback((): Box | null => {
    const el = activeKey ? items.current.get(activeKey) : undefined;
    if (!el) return null;
    // Offsets are relative to the scrolling row, so the pill scrolls with the tabs.
    return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  }, [activeKey]);

  useLayoutEffect(() => {
    const target = measure();
    if (!target) { setBox(null); return; }

    if (first.current) {
      first.current = false;
      let from: Box | null = null;
      if (memoryKey) {
        try { from = JSON.parse(sessionStorage.getItem(memoryKey) || 'null'); } catch { from = null; }
      }
      if (from && (from.x !== target.x || from.w !== target.w)) {
        // Start where the previous page left the highlight, then slide.
        setInstant(true);
        setBox(from);
        requestAnimationFrame(() => requestAnimationFrame(() => { setInstant(false); setBox(target); }));
      } else {
        setInstant(true);
        setBox(target);
        requestAnimationFrame(() => setInstant(false));
      }
    } else {
      setInstant(false);
      setBox(target);
    }

    if (memoryKey) {
      try { sessionStorage.setItem(memoryKey, JSON.stringify(target)); } catch { /* ignore */ }
    }

    const el = activeKey ? items.current.get(activeKey) : undefined;
    const row = containerRef.current;
    if (el && row && row.scrollWidth > row.clientWidth) {
      const left = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: first.current ? 'auto' : 'smooth' });
    }
  }, [activeKey, measure, memoryKey]);

  // Re-measure when the row changes size (rotation, fonts loading, window resize).
  useLayoutEffect(() => {
    const row = containerRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const target = measure();
      if (target) { setInstant(true); setBox(target); requestAnimationFrame(() => setInstant(false)); }
    });
    ro.observe(row);
    return () => ro.disconnect();
  }, [measure]);

  const pillStyle: CSSProperties = box
    ? { transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h, opacity: 1 }
    : { opacity: 0, width: 0, height: 0 };

  return { containerRef, itemRef, pillStyle, pillClass: instant ? 'dag-pill dag-pill-instant' : 'dag-pill' };
}
