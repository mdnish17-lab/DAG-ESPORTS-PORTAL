'use client';
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { confirmDialog, notify } from '../../../../lib/feedback';
import { STATUS_LABELS, isRequestStatus } from '../../../../lib/recruitmentInbox';
import { ROSTER_TEAMS, teamShort } from '../../../../lib/applications';
import { getTeamTheme } from '../../../../lib/teamTheme';
import { updateRequest, deleteRequest, setTryout } from '../actions';

/**
 * Status flow: New → Tryout (pick the team) → Accepted / Archived / Removed.
 * Removed deletes the application permanently (owner only).
 */
export default function RequestControls({ id, name, status, asked = '', tryoutTeam = '', canDelete = true }: {
  id: string; name: string; status: string; asked?: string; tryoutTeam?: string; canDelete?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(''), [removed, setRemoved] = useState(false), [err, setErr] = useState('');
  const [picking, setPicking] = useState(false);
  const [team, setTeam] = useState(tryoutTeam || ((ROSTER_TEAMS as readonly string[]).includes(asked) ? asked : ''));
  const lock = useRef(false);

  async function run(key: string, fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) {
    if (lock.current) return;
    lock.current = true; setBusy(key); setErr('');
    try { const r = await fn(); notify(r.message, r.ok ? 'success' : 'error'); if (r.ok) { after?.(); router.refresh(); } else setErr(r.message); }
    catch { notify('Could not save. Refresh the inbox and try again.', 'error'); }
    finally { lock.current = false; setBusy(''); }
  }
  async function remove() {
    const yes = await confirmDialog({ title: `Remove ${name}?`, message: `This permanently deletes ${name}'s application, contact details, screenshots and resume. It cannot be undone.`, confirmLabel: 'Remove permanently', danger: true });
    if (yes) await run('removed', () => deleteRequest(id, true), () => setRemoved(true));
  }

  if (removed) return <p role="status" className="statusbar-done">Application removed.</p>;
  const st = isRequestStatus(status) ? status : 'pending';
  const btn = (key: string, label: string, onClick: () => void) => <button key={key} type="button" className={'sbtn2 st-' + key} disabled={!!busy} onClick={onClick}>{busy === key ? '…' : label}</button>;
  const tryoutBtn = btn('tryout', '🎮 Tryout', () => { setPicking(true); setErr(''); });
  const accepted = btn('accepted', '✅ Accepted', () => void run('accepted', () => updateRequest(id, 'accepted')));
  const archived = btn('archived', '🗂️ Archived', () => void run('archived', () => updateRequest(id, 'archived')));
  const removedBtn = canDelete ? btn('removed', '🗑️ Removed', () => void remove()) : null;
  const buttons = st === 'pending' ? [tryoutBtn, archived, removedBtn]
    : st === 'tryout' ? [accepted, archived, removedBtn]
      : st === 'accepted' ? [archived, removedBtn]
        : [tryoutBtn, removedBtn];

  return <div className="statusbar">
    <p className="statusbar-l">Status: <b>{STATUS_LABELS[st]}</b></p>
    {picking && <div className="tryout-box">
      <p className="q">{st === 'tryout' ? 'Change their tryout team' : 'Which team will they try out for?'}</p>
      <div className="ttiles" role="radiogroup" aria-label="Tryout team">{ROSTER_TEAMS.map((t) => <label key={t} className="tt" title={t}>
        <input type="radio" name={'try-' + id} value={t} checked={team === t} onChange={() => setTeam(t)} aria-label={t} />
        {asked === t && <span className="pref">Asked for</span>}
        <img src={getTeamTheme(t).logo} alt="" /><b>{teamShort(t)}</b>
      </label>)}</div>
      {err && <p role="alert" className="err">{err}</p>}
      <div className="trybtns">
        <button type="button" className="go" disabled={!!busy} onClick={() => { if (!team) { setErr('Choose the team for their tryout.'); return; } void run('confirm', () => setTryout(id, team), () => setPicking(false)); }}>{busy === 'confirm' ? 'Saving…' : st === 'tryout' ? '🎮 Save tryout team' : '🎮 Start tryout'}</button>
        <button type="button" className="cancel" onClick={() => { setPicking(false); setErr(''); }}>Cancel</button>
      </div>
    </div>}
    <div className="statusbar-btns" role="group" aria-label="Change status">{buttons}</div>
    {!picking && err && <p role="alert" className="err">{err}</p>}
    <p className="statusbar-note">
      {st === 'pending' && 'Next step: start a tryout, or archive / remove.'}
      {st === 'tryout' && <>Trying out for <b>{tryoutTeam || '—'}</b> · <button type="button" className="lnk" onClick={() => setPicking(true)}>change team</button>. Next: Accepted, Archived or Removed.</>}
      {st === 'accepted' && 'Add them to the roster above. The application is deleted once they are added.'}
      {st === 'archived' && 'Archived. Start a tryout to bring them back.'}
    </p>
  </div>;
}
