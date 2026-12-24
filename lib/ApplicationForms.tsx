'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { submitApplication, getResumeUploadUrl } from '../app/join/actions';
import { supabase } from './supabase';
import { TEAM_DIVISIONS, getTeamTheme } from './teamTheme';
import { RANK_GROUPS, PLAYER_ROLES, malaysiaToday, ageFromBirthDate, PHOTO_CHAR_LIMIT } from './recruitment';
import {
  COUNTRIES, COUNTRY_NAMES, type Country, DAYS, TIMES, COMMIT_PERIODS, COACH_STYLES, YEARS_ESPORTS, YEARS_COACHING,
  MANAGER_RATINGS, COACH_RATINGS, RESUME_BUCKET, RESUME_MAX_BYTES, prettyPhone, fullPhone, teamShort,
} from './applications';
import { DISCORD_PATH, WHATSAPP_COMMUNITY } from './community';

const LOGO = getTeamTheme('DAG Esports').logo;
type Mode = 'player' | 'staff';
type Role = 'manager' | 'coach';

/* ---------- small building blocks ---------- */

async function preparePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    if (!ctx || !img.naturalWidth) throw new Error('Unable to read image.');
    for (const max of [1080, 900, 720, 540, 400]) {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const q of [0.82, 0.65, 0.5]) { const d = canvas.toDataURL('image/jpeg', q); if (d.length <= PHOTO_CHAR_LIMIT) return d; }
    }
    throw new Error('Image too large after compression.');
  } finally { URL.revokeObjectURL(url); }
}

// Number boxes: block anything that is not 0-9 before it appears (typing,
// pasting, autofill), with a clean-up pass as a fallback for odd keyboards.
const digitsOnly = (e: { currentTarget: HTMLInputElement }) => { const v = e.currentTarget.value.replace(/\D/g, ''); if (v !== e.currentTarget.value) e.currentTarget.value = v; };
const blockNonDigits = (e: { data?: string | null; nativeEvent: Event; preventDefault: () => void }) => { const d = e.data ?? (e.nativeEvent as InputEvent).data; if (d && /\D/.test(d)) e.preventDefault(); };
const pasteDigits = (e: { clipboardData: DataTransfer; currentTarget: HTMLInputElement; preventDefault: () => void }) => {
  const text = e.clipboardData.getData('text'); if (!/\D/.test(text)) return;
  e.preventDefault(); const el = e.currentTarget, digits = text.replace(/\D/g, ''), a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, a) + digits + el.value.slice(b); el.setSelectionRange(a + digits.length, a + digits.length);
};
const NUM = { type: 'text', inputMode: 'numeric' as const, pattern: '[0-9]*', autoComplete: 'off', onBeforeInput: blockNonDigits, onInput: digitsOnly, onPaste: pasteDigits };
const Opt = () => <span className="opt-l"> (optional)</span>;

function Choice({ name, options, type = 'radio', required = true, cols, defaultValue, onPick }: {
  name: string; options: readonly (string | [string, ReactNode])[]; type?: 'radio' | 'checkbox'; required?: boolean; cols?: number; defaultValue?: string; onPick?: (v: string) => void;
}) {
  return <div className={cols ? 'seg seg' + cols : 'chips'} style={cols ? { ['--n' as string]: cols } : undefined} data-need-one={type === 'checkbox' && required ? name : undefined}>
    {options.map((o) => { const [v, label] = typeof o === 'string' ? [o, o] : o; return <label key={v} className="chip"><input type={type} name={name} value={v} required={type === 'radio' && required} defaultChecked={defaultValue === v} onChange={() => onPick?.(v)} /><span>{label}</span></label>; })}
  </div>;
}

function YesNo({ name, q, onPick }: { name: string; q: string; onPick?: (v: string) => void }) {
  return <div className="yn">{q}<Choice name={name} options={[['yes', 'Yes'], ['no', 'No']]} cols={2} onPick={onPick} /></div>;
}

function Rate({ name, label }: { name: string; label: string }) {
  const [v, setV] = useState('');
  return <div className="rate"><p>{label}<b>{v ? v + '/5' : '–/5'}</b></p><Choice name={'rate_' + name} options={['1', '2', '3', '4', '5']} cols={5} onPick={setV} /></div>;
}

function TeamPicker({ q }: { q: string }) {
  const tile = (t: string, wide = false) => <label key={t} className={'tile' + (wide ? ' wide' : '')} title={t}><input type="radio" name="team" value={t} required aria-label={t} /><span className="lg"><img src={t === 'Any team' ? LOGO : getTeamTheme(t).logo} alt="" loading="lazy" /></span><span className="nm">{teamShort(t)}</span></label>;
  return <div><p className="tq">{q}</p><div className="tiles any">{tile('Any team', true)}</div>
    {Object.entries(TEAM_DIVISIONS).map(([d, ts]) => <div key={d}><p className="div">{d}</p><div className="tiles">{ts.map((t) => tile(t))}</div></div>)}</div>;
}

function RankSelect({ name, label }: { name: string; label: string }) {
  return <label className="f">{label}<select className="in" name={name} required defaultValue=""><option value="" disabled>Select rank</option>{RANK_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.ranks.map((r) => <option key={r}>{r}</option>)}</optgroup>)}</select></label>;
}

function Photo({ name, title, sub, required }: { name: string; title: string; sub?: string; required?: boolean }) {
  const [v, setV] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  return <div>
    <label className={'upload' + (v ? ' done' : '')} data-need-photo={required ? (v ? 'ok' : 'missing') : undefined} data-label={title}>
      {v ? <img className="thumb" src={v} alt="" /> : <span aria-hidden="true">📷</span>}
      <span><b>{title}</b>{sub ? ' · ' + sub : ''}<small className={required && !v ? 'req' : ''}>{busy ? 'Preparing…' : v ? 'Added ✓ — tap to change' : required ? 'Required' : 'Optional'}</small></span>
      <input type="file" accept="image/*" disabled={busy} onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; setBusy(true); setErr(''); try { setV(await preparePhoto(file)); } catch (x) { setErr(x instanceof Error ? x.message : 'Unable to use that image.'); } finally { setBusy(false); } }} />
      {v && <button type="button" className="x" onClick={(e) => { e.preventDefault(); setV(''); }}>Remove</button>}
    </label>
    <input type="hidden" name={name} value={v} />
    {err && <p className="err">{err}</p>}
  </div>;
}

function Resume() {
  const [path, setPath] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function pick(file: File) {
    setErr('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return setErr('Please choose a PDF file.');
    if (file.size > RESUME_MAX_BYTES) return setErr('That PDF is over 2 MB. Please save a smaller copy.');
    setBusy(true);
    try {
      const link = await getResumeUploadUrl();
      if (!link.ok) throw new Error(link.message);
      const { error } = await supabase.storage.from(RESUME_BUCKET).uploadToSignedUrl(link.path, link.token, file, { contentType: 'application/pdf' });
      if (error) throw new Error('Upload failed. Please try again.');
      setPath(link.path); setName(file.name + ' · ' + Math.max(1, Math.round(file.size / 1024)) + ' KB');
    } catch (x) { setErr(x instanceof Error ? x.message : 'Upload failed. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div>
    <label className={'upload pdf' + (path ? ' done' : '')}>
      <span className="pi">PDF</span>
      <span><b>Resume / CV</b> · recommended<small>{busy ? 'Uploading…' : path ? name + ' ✓' : 'PDF only, up to 2 MB. Your experience, teams and achievements on one page is perfect.'}</small></span>
      <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f); }} />
      {path && <button type="button" className="x" onClick={(e) => { e.preventDefault(); setPath(''); setName(''); }}>Remove</button>}
    </label>
    <input type="hidden" name="resume_path" value={path} />
    {err && <p className="err">{err}</p>}
  </div>;
}

/* ---------- shared steps ---------- */

function Basics({ nameLabel, nickLabel, nickName, dob, setDob }: { nameLabel: string; nickLabel: string; nickName: string; dob: string; setDob: (v: string) => void }) {
  const age = ageFromBirthDate(dob);
  return <div className="rows">
    <div className="two"><label className="f">{nickLabel}<input className="in" name={nickName} required /></label><label className="f">{nameLabel}<input className="in" name="real_name" autoComplete="name" required placeholder="As on your IC" /></label></div>
    <div className="two"><label className="f">Date of birth<input className="in" type="date" name="birth_date" required max={malaysiaToday()} value={dob} onChange={(e) => setDob(e.target.value)} /></label><div className="f">Age <em>(automatic)</em><output className="in">{age === null ? '—' : age + ' years'}</output></div></div>
    <div className="f">Gender<Choice name="gender" options={['Male', 'Female']} cols={2} /></div>
  </div>;
}

function Contact() {
  const [country, setCountry] = useState<Country>('Malaysia'), [cc, setCc] = useState<Country>('Malaysia');
  const c = COUNTRIES[country];
  return <div className="rows">
    <div className="two">
      <label className="f">WhatsApp number<div className="pre"><select className="in" name="phone_country" aria-label="Country code" value={cc} onChange={(e) => setCc(e.target.value as Country)}>{COUNTRY_NAMES.map((n) => <option key={n} value={n}>{COUNTRIES[n].flag} +{COUNTRIES[n].code}</option>)}</select><input className="in" name="phone" {...NUM} autoComplete="tel-national" required placeholder={COUNTRIES[cc].example} /></div></label>
      <label className="f">Discord username<div className="pre"><span>@</span><input className="in" name="discord" required placeholder="yourname" autoCapitalize="none" /></div></label>
    </div>
    <div className="two">
      <label className="f">Country<select className="in" name="country" value={country} onChange={(e) => { const v = e.target.value as Country; setCountry(v); setCc(v); }}>{COUNTRY_NAMES.map((n) => <option key={n} value={n}>{COUNTRIES[n].flag} {n}</option>)}</select></label>
      <label className="f">{c.regionLabel}<select className="in" name="state" required key={country} defaultValue=""><option value="" disabled>Select {c.regionLabel.toLowerCase()}</option>{c.regions.map((r) => <option key={r}>{r}</option>)}</select></label>
    </div>
    <label className="f">Town / city<input className="in" name="town" required placeholder={c.town} /></label>
    <div className="socials"><p className="f soc-h">Social media <span className="opt-l">(optional, fill in the ones you have)</span></p>
      <div className="two">{([['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['threads', 'Threads']] as const).map(([k, l]) => <label key={k} className="f">{l}<input className="in" name={k} placeholder="@username or profile link" autoCapitalize="none" /></label>)}</div>
    </div>
  </div>;
}

function Availability() {
  return <div className="rows">
    <div className="f">Days you can play <em>(tap all that apply)</em><Choice name="available_days" type="checkbox" options={DAYS} /></div>
    <div className="f">Usual time <em>(tap all that apply)</em><Choice name="available_times" type="checkbox" options={TIMES} /></div>
  </div>;
}

/* ---------- stepper ---------- */

type Step = { title: string; tag: 'Required' | 'Optional' | 'Last step'; hint?: string; skip?: boolean; body: ReactNode };

function Stepper({ steps, kind, submitLabel, seal, summary, dob, footer }: {
  steps: Step[]; kind: string; submitLabel: string; seal: ReactNode; summary: (fd: FormData) => [string, string, boolean?][]; dob: string; footer?: ReactNode;
}) {
  const [idx, setIdx] = useState(0), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(''), [rows, setRows] = useState<[string, string, boolean?][]>([]);
  const formRef = useRef<HTMLFormElement>(null), stepRefs = useRef<(HTMLElement | null)[]>([]), lock = useRef(false);
  const last = idx === steps.length - 1, age = ageFromBirthDate(dob);
  useEffect(() => { setIdx((i) => Math.min(i, steps.length - 1)); }, [steps.length]);

  function check(i: number): boolean {
    const el = stepRefs.current[i]; if (!el) return true;
    for (const input of el.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input,select,textarea')) {
      if (!input.disabled && !input.checkValidity()) { input.reportValidity(); setErr('Please complete the highlighted question.'); return false; }
    }
    for (const g of el.querySelectorAll<HTMLElement>('[data-need-one]')) {
      if (!g.querySelector('input:checked')) { setErr('Please tap at least one option for every question.'); g.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
    }
    const missing = el.querySelector<HTMLElement>('[data-need-photo=missing]');
    if (missing) { setErr('Please add the ' + missing.dataset.label + ' screenshot.'); missing.scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
    if ([...el.querySelectorAll('.upload small')].some((x) => /^(Preparing|Uploading)/.test(x.textContent || ''))) { setErr('Please wait for your files to finish.'); return false; }
    return true;
  }
  function go(to: number) {
    setErr(''); setIdx(to);
    if (to === steps.length - 1 && formRef.current) setRows(summary(new FormData(formRef.current)));
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  async function submit() {
    if (lock.current || !formRef.current) return;
    for (let i = 0; i < steps.length; i++) if (!check(i)) { if (i !== idx) setIdx(i); return; }
    lock.current = true; setBusy(true); setErr('');
    try { const r = await submitApplication(new FormData(formRef.current)); if (r.ok) setDone(r.message); else setErr(r.message); }
    catch { setErr('Your application could not be sent. Please check your connection and try again.'); }
    finally { lock.current = false; setBusy(false); }
  }

  if (done) return <div className="form done-card" role="status"><img src={LOGO} alt="DAG Esports logo" /><h2>Application received</h2><p className="hint">{done}</p><p className="motto">Welcome to the fight.</p><p className="hint">While you wait, join the DAG community:</p><div className="joinc"><a className="jc dc" href={DISCORD_PATH} target="_blank" rel="noopener noreferrer"><img src="/community/discord.png" alt="" />Discord</a><a className="jc wa" href={WHATSAPP_COMMUNITY} target="_blank" rel="noopener noreferrer"><img src="/community/whatsapp.png" alt="" />WhatsApp</a></div></div>;

  return <form ref={formRef} className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (last) void submit(); else if (check(idx)) go(idx + 1); }}>
    <img className="wm" src={LOGO} alt="" aria-hidden="true" />
    <input type="hidden" name="kind" value={kind} />
    <label hidden aria-hidden="true">Leave blank<input name="website_confirm" tabIndex={-1} autoComplete="off" /></label>
    <div className="stephead">
      <div className="top2"><span className="sh"><img src={LOGO} alt="" />Step <b>{idx + 1}</b> of {steps.length}</span><span>{Math.round((idx / Math.max(1, steps.length - 1)) * 100)}% done</span></div>
      <div className="track"><s style={{ width: ((idx + 1) / steps.length) * 100 + '%' }} /></div>
      <div className="dots">{steps.map((s, i) => <span key={s.title} className={i < idx ? 'done' : i === idx ? 'now' : ''}>{i < idx ? '✓ ' : ''}{s.title}</span>)}</div>
    </div>
    {steps.map((s, i) => <section key={s.title} ref={(el) => { stepRefs.current[i] = el; }} hidden={i !== idx} className={i === idx ? 'step' : undefined} aria-label={s.title}>
      <h2><i>{i + 1}</i><span className="tt">{s.title}</span><span className={'tagx' + (s.tag === 'Optional' ? ' opt' : '')}>{s.tag}</span></h2>
      {s.hint && <p className="hint">{s.hint}</p>}
      {i === steps.length - 1 ? <div className="rows">
        {s.body}
        <div className="review">{rows.map(([k, v, ok]) => <p key={k}>{k}<b className={ok ? 'ok' : undefined}>{v || '—'}</b></p>)}</div>
        <label className="check"><input type="checkbox" name="consent" value="yes" required />I agree that DAG may privately store my details and uploads to review my application and contact me. I have not uploaded passwords or ID cards.</label>
        {age !== null && age < 18 && <label className="check"><input type="checkbox" name="guardian_consent" value="yes" required />My parent or legal guardian has given permission for this application.</label>}
        {seal}
      </div> : <div className="rows">{s.body}</div>}
    </section>)}
    {err && <p role="alert" className="err">{err}</p>}
    <div className="nav">
      {idx > 0 && <button type="button" className="bk" onClick={() => go(idx - 1)}>← Back</button>}
      {!last && steps[idx].skip && <button type="button" className="sk" onClick={() => go(idx + 1)}>Skip</button>}
      <button type="submit" className="go" disabled={busy}>{last ? (busy ? 'Sending…' : submitLabel) : 'Next →'}</button>
    </div>
    {footer}
  </form>;
}

const sealOf = (text: ReactNode) => <div className="seal"><img src={LOGO} alt="" /><p>{text}</p></div>;
const phoneOf = (fd: FormData) => { const c = String(fd.get('phone_country') || 'Malaysia') as Country; return prettyPhone(fullPhone(COUNTRIES[c]?.code ?? '60', String(fd.get('phone') || ''))); };
const listOf = (fd: FormData, k: string) => fd.getAll(k).map(String).map((s) => (k === 'available_times' ? s.replace(/ \(.*\)$/, '').toLowerCase() : s)).join(', ');

/* ---------- player form ---------- */

function PlayerForm() {
  const [dob, setDob] = useState(''), [occ, setOcc] = useState('');
  const steps: Step[] = [
    { title: 'The basics', tag: 'Required', hint: 'Takes about 3 minutes. Have your MLBB profile, favourite heroes and statistics screenshots ready.', body: <Basics nickLabel="In-game name (IGN)" nickName="display_name" nameLabel="Real name" dob={dob} setDob={setDob} /> },
    { title: 'Contact and location', tag: 'Required', hint: 'How management will reach you.', body: <Contact /> },
    { title: 'Your MLBB profile', tag: 'Required', hint: 'Find your ID on your MLBB profile, e.g. 123456789 (1234).', body: <>
      <div className="two"><label className="f">MLBB ID<input className="in" name="mlbb_id" {...NUM} required placeholder="e.g. 123456789" /></label><label className="f">Server ID<input className="in" name="server_id" {...NUM} required placeholder="e.g. 1234" /></label></div>
      <label className="f">Main role<select className="in" name="player_role" required defaultValue=""><option value="" disabled>Select role</option>{PLAYER_ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
      <TeamPicker q="Which team do you want to play for?" />
      <div className="two"><RankSelect name="player_rank" label="Current rank" /><label className="f">Highest rank stars<Opt /><input className="in" name="highest_stars" {...NUM} placeholder="e.g. 150" /></label></div>
      <label className="f">Favourite heroes<Opt /><input className="in" name="favourite_heroes" placeholder="e.g. Fanny, Chou, Mathilda" /></label>
    </> },
    { title: 'Your schedule', tag: 'Required', hint: 'So we can plan scrims around your time.', body: <>
      <div className="f">Are you studying or working?<Choice name="occupation" options={['Student', 'Working', 'Neither']} cols={3} onPick={setOcc} /></div>
      {occ && occ !== 'Neither' && <label className="f">{occ === 'Student' ? 'What are you studying, and where?' : 'What do you work as?'}<input className="in" name="occupation_detail" placeholder={occ === 'Student' ? 'e.g. Diploma, UiTM Shah Alam' : 'e.g. Graphic designer'} /></label>}
      <Availability />
    </> },
    { title: 'Screenshots and achievements', tag: 'Required', hint: 'All 3 screenshots are required, so we can check your account.', body: <>
      <Photo name="profile_photo" title="Account profile" sub="IGN, ID and server" required />
      <Photo name="hero_photo" title="Favourite heroes" sub="page" required />
      <Photo name="statistics_photo" title="Statistics" sub="page" required />
      <p className="note">Never upload passwords or ID cards.</p>
      <label className="f">Achievements<Opt /><textarea className="in" name="achievements" placeholder="e.g. Champion, UiTM Esports Cup 2026" /></label>
      <label className="f">Experience and anything else<Opt /><textarea className="in" name="details" placeholder="Teams you've played for, scrim experience, what you bring" /></label>
    </> },
    { title: 'Check and submit', tag: 'Last step', hint: 'Make sure your WhatsApp number is correct, so we can reach you.', body: null },
  ];
  return <Stepper steps={steps} kind="recruitment" dob={dob} submitLabel="Submit application" seal={sealOf(<>One tap away from joining <b>DAG Esports</b>.</>)}
    summary={(fd) => [['IGN', String(fd.get('display_name') || '')], ['WhatsApp', phoneOf(fd)], ['Role', [fd.get('player_role'), fd.get('player_rank')].filter(Boolean).join(' · ')], ['Team', String(fd.get('team') || '')], ['Available', [listOf(fd, 'available_days'), listOf(fd, 'available_times')].filter(Boolean).join(' · ')], ['Screenshots', ['profile_photo', 'hero_photo', 'statistics_photo'].filter((k) => fd.get(k)).length + ' of 3' + (['profile_photo', 'hero_photo', 'statistics_photo'].every((k) => fd.get(k)) ? ' ✓' : ''), true]]} />;
}

/* ---------- manager / coach form ---------- */

function StaffForm() {
  const [role, setRole] = useState<Role>('manager'), [dob, setDob] = useState(''), [coached, setCoached] = useState('');
  const steps = useMemo<Step[]>(() => {
    const first: Step[] = [
      { title: 'Which role are you applying for?', tag: 'Required', hint: 'The rest of the form changes to match.', body: <div className="role"><div className="seg" style={{ ['--n' as string]: 2 }}>
        {([['manager', 'Manager', 'Run the team day to day'], ['coach', 'Coach', 'Train players and drafts']] as const).map(([v, l, s]) => <label key={v} className="chip"><input type="radio" name="role_pick" value={v} checked={role === v} onChange={() => setRole(v)} /><span>{l}<small>{s}</small></span></label>)}
      </div></div> },
      { title: 'The basics', tag: 'Required', body: <Basics nickLabel="Nickname" nickName="display_name" nameLabel="Full name" dob={dob} setDob={setDob} /> },
      { title: 'Contact and location', tag: 'Required', hint: 'How management will reach you.', body: <Contact /> },
    ];
    const manager: Step[] = [
      { title: 'Esports background', tag: 'Required', body: <>
        <div className="two"><label className="f">In-game name (IGN)<Opt /><input className="in" name="ign" /></label><label className="f">Years in esports<select className="in" name="years_esports" required defaultValue=""><option value="" disabled>Select</option>{YEARS_ESPORTS.map((y) => <option key={y}>{y}</option>)}</select></label></div>
        <YesNo name="managed_before" q="Have you been a team manager before?" />
        <label className="f">Teams or organisations you&apos;ve been part of<Opt /><textarea className="in" name="previous_teams" placeholder="e.g. Team Nova (2024–2025), manager" /></label>
      </> },
      { title: 'Management experience', tag: 'Required', hint: 'Rate yourself honestly. 1 = none, 5 = very experienced.', body: <>{MANAGER_RATINGS.slice(0, 5).map(([k, l]) => <Rate key={k} name={k} label={l} />)}</> },
      { title: 'Skills', tag: 'Required', hint: '1 = beginner, 5 = expert.', body: <>{MANAGER_RATINGS.slice(5).map(([k, l]) => <Rate key={k} name={k} label={l} />)}</> },
      { title: 'Availability and commitment', tag: 'Required', body: <>
        <Availability />
        <YesNo name="meetings" q="Can you attend team meetings?" />
        <YesNo name="daily" q="Can you manage the team every day?" />
        <div className="f">How long can you commit?<Choice name="commit_period" options={COMMIT_PERIODS} cols={4} /></div>
      </> },
      { title: 'Why you want to manage', tag: 'Required', body: <label className="f">Tell us a little about yourself and why you want to manage a DAG team.<textarea className="in" name="about" required style={{ minHeight: 140 }} /></label> },
      { title: 'Achievements', tag: 'Optional', skip: true, body: <>
        <label className="f">Tournaments you&apos;ve managed a team in<textarea className="in" name="tournaments" placeholder="e.g. MPL Community Cup S4" /></label>
        <label className="f">Achievements as a manager, and others<textarea className="in" name="achievements" placeholder="e.g. Top 4, Ladies Series 2025" /></label>
      </> },
      { title: 'Resume and attachments', tag: 'Optional', skip: true, body: <>
        <Resume />
        <Photo name="achievement_photo" title="Achievement screenshot" />
        <Photo name="certificate_photo" title="Esports certificate" />
        <label className="f">Portfolio link<Opt /><input className="in" name="portfolio" type="url" pattern="https://.*" placeholder="https://… (Google Drive, Canva or website)" /></label>
      </> },
    ];
    const coach: Step[] = [
      { title: 'MLBB profile', tag: 'Required', body: <>
        <div className="two"><label className="f">In-game name (IGN)<input className="in" name="ign" required /></label><div className="two"><label className="f">MLBB ID<input className="in" name="mlbb_id" {...NUM} required /></label><label className="f">Server<input className="in" name="server_id" {...NUM} required /></label></div></div>
        <div className="two"><RankSelect name="player_rank" label="Current rank" /><RankSelect name="highest_rank" label="Highest rank" /></div>
      </> },
      { title: 'Coaching experience', tag: 'Required', body: <>
        <TeamPicker q="Which team would you prefer to coach?" />
        <YesNo name="coached_before" q="Have you coached a team before?" onPick={setCoached} />
        {coached === 'yes' && <>
          <label className="f">Years coaching<select className="in" name="years_coaching" required defaultValue=""><option value="" disabled>Select</option>{YEARS_COACHING.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label className="f">Teams you&apos;ve coached<Opt /><textarea className="in" name="teams_coached" /></label>
        </>}
        <label className="f">Achievements and tournament experience<Opt /><textarea className="in" name="achievements" /></label>
      </> },
      { title: 'Knowledge and skills', tag: 'Required', hint: '1 = beginner, 5 = expert.', body: <>{COACH_RATINGS.map(([k, l]) => <Rate key={k} name={k} label={l} />)}</> },
      { title: 'Coaching approach', tag: 'Required', body: <>
        <div className="f">Your coaching style<Choice name="style" options={COACH_STYLES} cols={3} /></div>
        <label className="f">How do you handle a player who isn&apos;t disciplined?<textarea className="in" name="q_discipline" required /></label>
        <label className="f">How do you help a player who is underperforming?<textarea className="in" name="q_underperform" required /></label>
        <label className="f">Why do you want to coach at DE ANT GAMING?<textarea className="in" name="why_dag" required /></label>
      </> },
      { title: 'Availability and commitment', tag: 'Required', body: <>
        <Availability />
        <YesNo name="fixed_schedule" q="Can you follow a fixed training schedule?" />
        <YesNo name="scrims" q="Can you join scrims and tournaments?" />
        <YesNo name="probation" q="Are you willing to go through a probation period?" />
      </> },
      { title: 'Resume and screenshots', tag: 'Required', hint: 'The 3 screenshots are required. The resume is recommended.', body: <>
        <Resume />
        <Photo name="profile_photo" title="MLBB profile" required />
        <Photo name="statistics_photo" title="Battlefield / statistics" required />
        <Photo name="hero_photo" title="Hero win rates" required />
        <label className="f">Coaching portfolio link<Opt /><input className="in" name="portfolio" type="url" pattern="https://.*" placeholder="https://… (Google Drive, Canva or website)" /></label>
      </> },
    ];
    return [...first, ...(role === 'manager' ? manager : coach), { title: 'Check and submit', tag: 'Last step', hint: 'Make sure your WhatsApp number is correct, so we can reach you.', body: null }];
  }, [role, dob, coached]);
  return <Stepper key={role} steps={steps} kind={role} dob={dob} submitLabel={'Submit ' + role + ' application'}
    seal={sealOf(<>Ready to lead with <b>DAG Esports</b>?</>)}
    footer={role === 'coach' ? <p className="motto" style={{ marginTop: 16 }}>We need a coach, not just a player with knowledge.</p> : undefined}
    summary={(fd) => [['Role', role === 'manager' ? 'Manager' : 'Coach'], ['Name', String(fd.get('real_name') || '')], ['WhatsApp', phoneOf(fd)], ...(role === 'coach' ? [['Team', String(fd.get('team') || '')] as [string, string]] : []), ['Available', [listOf(fd, 'available_days'), listOf(fd, 'available_times')].filter(Boolean).join(' · ')], ['Resume', fd.get('resume_path') ? 'Attached ✓' : 'Not attached', !!fd.get('resume_path')]]} />;
}

/* ---------- page switch ---------- */

export default function ApplicationForms({ initial }: { initial: Mode }) {
  const [mode, setMode] = useState<Mode>(initial);
  const pick = (m: Mode) => { setMode(m); try { history.replaceState(null, '', m === 'staff' ? '/join?type=staff' : '/join'); } catch { /* ignore */ } document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return <>
    <div className="paths" role="group" aria-label="What are you applying for?">
      <button type="button" aria-pressed={mode === 'player'} onClick={() => pick('player')}>Player</button>
      <button type="button" aria-pressed={mode === 'staff'} onClick={() => pick('staff')}>Manager / Coach</button>
    </div>
    <div id="apply" style={{ scrollMarginTop: 16, marginTop: 28 }}>{mode === 'player' ? <PlayerForm /> : <StaffForm />}</div>
  </>;
}
