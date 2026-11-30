'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * Thin accent bar at the top of the screen while the next page loads, so a tap
 * always gets instant feedback, even on slow mobile data.
 */
export default function NavProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0); // 0 = hidden, 0..1 = loading
  const timer = useRef<number | null>(null);

  // Start when an internal link to a different page is clicked.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // same page: anchors, ?team= switches
      setProgress(0.12);
      if (timer.current) window.clearInterval(timer.current);
      // Creep towards 90% until the new page arrives.
      timer.current = window.setInterval(() => {
        setProgress((p) => (p > 0 && p < 0.9 ? p + (0.9 - p) * 0.12 : p));
      }, 180);
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Finish when the URL has changed.
  useEffect(() => {
    if (timer.current) { window.clearInterval(timer.current); timer.current = null; }
    setProgress((p) => (p > 0 ? 1 : 0));
    const hide = window.setTimeout(() => setProgress(0), 450);
    return () => window.clearTimeout(hide);
  }, [pathname]);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  return (
    <div aria-hidden="true" className="dag-progress"
      style={{ transform: `scaleX(${progress})`, opacity: progress > 0 && progress < 1 ? 1 : 0 }} />
  );
}
