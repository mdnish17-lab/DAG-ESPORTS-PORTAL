'use client';
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { notify } from '../../../../lib/feedback';
import { TEAM_DIVISIONS, getTeamTheme } from '../../../../lib/teamTheme';
import { teamHref } from '../../../../lib/site';
import { ROSTER_ROLES, teamShort, type RosterDraft } from '../../../../lib/applications';
import { addToRoster } from '../actions';

const FIELDS: [keyof RosterDraft, string, string][] = [
  ['ign', 'IGN', 'text'], ['full_name', 'Full name', 'text'], ['date_of_birth', 'Date of birth', 'date'], ['stay', 'Stay', 'text'],
  ['mlbb_id', 'MLBB ID', 'num'], ['mlbb_server', 'Server', 'num'], ['main_hero', 'Main hero', 'text'],
];

/** Shown on an Accepted application: pick team + role, check the carried details, add to roster. */
export default function AddToRoster({ id, name, asked, draft }: { id: string; name: string; asked: string; draft: RosterDraft }) {
  const router = useRouter();
  const [d, setD] = useState<RosterDraft>(draft);
  const [busy, setBusy] = useState(false), [done, setDone] = useState<{ team: string; role: string } | null>(null), [err, setErr] = useState('');
  const lock = useRef(false);
  const set = (k: keyof RosterDraft, v: string) => setD((x) => ({ ...x, [k]: v }));

  async function add() {
    if (lock.current) return;
    if (!d.team) return setErr('Choose the team they will join.');
    if (!d.role) return setErr('Choose their roster role.');
    if (!d.ign.trim()) return setErr('IGN is required.');
    lock.current = true; setBusy(true); setErr('');
    try {
      const r = await addToRoster(id, d);
      if (r.ok) { setDone({ team: d.team, role: d.role }); notify(r.message, 'success'); router.refresh(); }
      else setErr(r.message);
    } catch { setErr('Could not add to the roster. Refresh and try again.'); }
    finally { lock.current = false; setBusy(false); }
  }

  if (done) return <div className="onroster"><img src={getTeamTheme(done.team).logo} alt="" /><div><b>Added to {done.team}</b><span>as {done.role} · application deleted</span><a href={teamHref('/roster', done.team)}>Open {done.team} roster →</a></div></div>;

  return <div className="addroster">
    <h3><span aria-hidden="true">🛡️</span>Add to a team roster</h3>
    <p className="hint">Their details go to the roster, then this application is <b className="warn">deleted permanently</b> (WhatsApp, Discord, socials, screenshots and resume included). Check and change anything first.</p>
    <p className="q">Which team will they join? <span className="opt">{draft.team ? '(their tryout team is picked, you can change it)' : ''}</span></p>
    {Object.entries(TEAM_DIVISIONS).map(([div, teams]) => <div key={div}>
      <p className="div">{div}</p>
      <div className="tiles" role="radiogroup" aria-label={div}>{teams.map((t) => <label key={t} className="tile" title={t}>
        <input type="radio" name={'team-' + id} value={t} checked={d.team === t} onChange={() => set('team', t)} aria-label={t} />
        {asked === t && <span className="pref">Asked for</span>}
        <img src={getTeamTheme(t).logo} alt="" /><b>{teamShort(t)}</b>
      </label>)}</div>
    </div>)}
    <p className="q">Role in the roster</p>
    <div className="roles" role="radiogroup" aria-label="Roster role">{ROSTER_ROLES.map((r) => <label key={r}><input type="radio" name={'role-' + id} value={r} checked={d.role === r} onChange={() => set('role', r)} /><span>{r}</span></label>)}</div>
    <p className="q">Details carried from the application</p>
    <div className="carry">
      {FIELDS.map(([k, label, type]) => <label key={k}>{label}<input type={type === 'date' ? 'date' : 'text'} inputMode={type === 'num' ? 'numeric' : undefined} value={d[k]}
        onChange={(e) => set(k, type === 'num' ? e.target.value.replace(/\D/g, '') : k === 'main_hero' ? e.target.value.toUpperCase() : e.target.value)} /></label>)}
      <label className="wide">Achievements<textarea rows={2} value={d.achievements} onChange={(e) => set('achievements', e.target.value)} /></label>
    </div>
    <p className="note">Add their profile photo later in Roster. WhatsApp, Discord and socials stay private here and are not shown on the public roster.</p>
    {err && <p role="alert" className="err">{err}</p>}
    <button type="button" className="go" disabled={busy} onClick={() => void add()}>{busy ? 'Adding…' : `Add ${d.ign || name} to ${d.team ? teamShort(d.team) : 'team'} roster →`}</button>
  </div>;
}
