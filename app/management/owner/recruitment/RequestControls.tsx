'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { confirmDialog, notify } from '../../../../lib/feedback';
import { STATUS_CHOICES, STATUS_LABELS, isRequestStatus } from '../../../../lib/recruitmentInbox';
import { updateRequest, deleteRequest } from '../actions';

const ICON: Record<string, string> = { tryout: '🎮', accepted: '✅', archived: '🗂️', removed: '🗑️' };

/** Status buttons: Tryout, Accepted, Archived, and Removed (permanent delete, owner only). */
export default function RequestControls({ id, name, status, canDelete = true }: { id: string; name: string; status: string; canDelete?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(''), [current, setCurrent] = useState(status), [removed, setRemoved] = useState(false);
  const lock = useRef(false);

  async function choose(target: string) {
    if (lock.current || target === current) return;
    lock.current = true; setBusy(target);
    try {
      if (target === 'removed') {
        const yes = await confirmDialog({ title: `Remove ${name}?`, message: `This permanently deletes ${name}'s application, contact details, screenshots and resume. It cannot be undone. Anyone already added to a roster stays on the roster.`, confirmLabel: 'Remove permanently', danger: true });
        if (!yes) return;
        const r = await deleteRequest(id, true); notify(r.message, r.ok ? 'success' : 'error');
        if (r.ok) { setRemoved(true); router.refresh(); }
      } else {
        const r = await updateRequest(id, target); notify(r.message, r.ok ? 'success' : 'error');
        if (r.ok) { setCurrent(target); router.refresh(); }
      }
    } catch { notify('Could not save. Refresh the inbox and try again.', 'error'); }
    finally { lock.current = false; setBusy(''); }
  }

  if (removed) return <p role="status" className="statusbar-done">Application removed.</p>;
  const choices: string[] = [...STATUS_CHOICES, ...(canDelete ? ['removed'] : [])];
  return <div className="statusbar">
    <p className="statusbar-l">Status: <b>{isRequestStatus(current) ? STATUS_LABELS[current] : current}</b></p>
    <div className="statusbar-btns" role="group" aria-label="Change status">
      {choices.map((s) => <button key={s} type="button" className={'sbtn2 st-' + s} aria-pressed={current === s} disabled={!!busy}
        onClick={() => void choose(s)}>{busy === s ? '…' : ICON[s]} {s === 'removed' ? 'Removed' : STATUS_LABELS[s as keyof typeof STATUS_LABELS]}</button>)}
    </div>
    {canDelete && <p className="statusbar-note">Removed deletes the application permanently.</p>}
  </div>;
}
