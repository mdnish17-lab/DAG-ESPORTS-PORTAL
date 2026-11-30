'use client';

import { useState } from 'react';
import { notify } from './feedback';

/** Download the PNG card, or share it straight to WhatsApp / Instagram from a phone. */
export default function CardShareButtons({ cardUrl, fileName, title }: { cardUrl: string; fileName: string; title: string }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const res = await fetch(cardUrl);
      if (!res.ok) throw new Error('Card unavailable');
      const file = new File([await res.blob()], fileName, { type: 'image/png' });
      const pageUrl = window.location.href;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${title} — DAG Esports` });
      } else if (navigator.share) {
        await navigator.share({ title, url: pageUrl });
      } else {
        await navigator.clipboard.writeText(pageUrl);
        notify('Link copied. Paste it anywhere to share this player.', 'success');
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) notify('Could not share the card. Try Download instead.', 'error');
    } finally { setBusy(false); }
  }

  return (
    <div className="flex w-full max-w-[290px] gap-2">
      <a href={cardUrl} download={fileName}
        className="dag-press flex min-h-11 flex-1 items-center justify-center rounded-xl border border-white/15 text-xs font-black uppercase tracking-wide text-gray-200 hover:border-accent">
        ⬇ Download
      </a>
      <button type="button" onClick={() => { void share(); }} disabled={busy}
        className="dag-press flex min-h-11 flex-1 items-center justify-center rounded-xl bg-accent text-xs font-black uppercase tracking-wide text-white hover:brightness-110 disabled:opacity-60">
        {busy ? '…' : '↗ Share'}
      </button>
    </div>
  );
}
