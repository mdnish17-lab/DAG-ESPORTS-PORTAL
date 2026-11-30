'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Number that counts up from 0 when it first appears on screen.
 * Shows the final value immediately for reduced-motion visitors and before
 * JavaScript loads, so it is never wrong or empty.
 */
export default function CountUp({ value, decimals = 0, duration = 900, suffix = '' }: {
  value: number; decimals?: number; duration?: number; suffix?: string;
}) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !Number.isFinite(value)) { setShown(value); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    let frame = 0;
    const run = () => {
      const start = performance.now();
      const from = played.current ? shown : 0;
      played.current = true;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setShown(from + (value - from) * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    if (played.current || typeof IntersectionObserver === 'undefined') { run(); return () => cancelAnimationFrame(frame); }
    setShown(0);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return <span ref={ref}>{shown.toFixed(decimals)}{suffix}</span>;
}
