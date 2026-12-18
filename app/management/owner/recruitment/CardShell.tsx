'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Compact application card: shows the summary; tapping the name (or the
 * Show details button) opens everything they filled in.
 */
export default function CardShell({ id, status, initialOpen = false, avatar, name, sub, badge, summary, details }: {
  id: string; status: string; initialOpen?: boolean; avatar: ReactNode; name: string; sub: string; badge: ReactNode; summary: ReactNode; details: ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (initialOpen) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [initialOpen]);
  const panel = 'details-' + id;
  return <article ref={ref} id={'app-' + id} className={'card k-' + status + (open ? ' open' : '')}>
    <div className="head">
      {avatar}
      <div className="nmwrap"><h2><button type="button" className="nm" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}>{name} <span className="chev" aria-hidden="true">▾</span></button></h2>{sub && <p>{sub}</p>}</div>
      {badge}
    </div>
    {summary}
    <div className="more" id={panel}><div>{open && details}</div></div>
    <button type="button" className="toggle" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}>{open ? 'Hide details ▴' : 'Show full details ▾'}</button>
  </article>;
}
