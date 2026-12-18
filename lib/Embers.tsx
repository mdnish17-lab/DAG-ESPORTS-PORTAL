'use client';
import { useEffect, useRef } from 'react';

/** Floating fire embers behind the page. Off for "reduce motion" and hidden tabs. */
export default function Embers({ className = 'embers', colour }: { className?: string; colour?: () => string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const x = c.getContext('2d');
    if (!x) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, raf = 0;
    const size = () => { const r = c.getBoundingClientRect(); W = c.width = r.width * dpr; H = c.height = r.height * dpr; };
    size();
    window.addEventListener('resize', size);
    type P = { x: number; y: number; r: number; vy: number; ph: number; h: number };
    const mk = (y?: number): P => ({ x: Math.random() * W, y: y ?? H + Math.random() * 60, r: (Math.random() * 1.8 + 0.6) * dpr, vy: (Math.random() * 0.6 + 0.25) * dpr, ph: Math.random() * 7, h: Math.random() * 40 + 10 });
    const ps: P[] = Array.from({ length: window.innerWidth < 600 ? 36 : 70 }, () => mk(Math.random() * H));
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      x.clearRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      const col = colour?.();
      for (const p of ps) {
        p.y -= p.vy; p.ph += 0.03; p.x += Math.sin(p.ph) * 0.35 * dpr;
        const a = Math.max(0, Math.min(1, p.y / H)) * 0.9;
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        if (col) { x.globalAlpha = a; g.addColorStop(0, '#fff'); g.addColorStop(0.3, col); g.addColorStop(1, 'rgba(0,0,0,0)'); }
        else { x.globalAlpha = 1; g.addColorStop(0, `hsla(${p.h},100%,65%,${a})`); g.addColorStop(1, 'hsla(10,100%,50%,0)'); }
        x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, p.r * 4, 0, 7); x.fill();
        if (p.y < -20) Object.assign(p, mk());
      }
      x.globalAlpha = 1;
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, [colour]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
