'use client';

import { useEffect, useState } from 'react';

/** Malaysia time, updated every 15 seconds. Empty on the server so it never mismatches. */
export default function LocalClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  const o = { timeZone: 'Asia/Kuala_Lumpur' } as const;
  return (
    <>
      <b style={{ fontVariantNumeric: 'tabular-nums' }}>{now ? now.toLocaleTimeString('en-GB', { ...o, hour: '2-digit', minute: '2-digit' }) : '--:--'}</b>
      <span className="mg-dim">{now ? now.toLocaleDateString('en-GB', { ...o, weekday: 'short', day: 'numeric', month: 'short' }) : '\u00a0'}</span>
    </>
  );
}
