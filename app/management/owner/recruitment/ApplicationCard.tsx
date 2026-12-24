/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ageFromBirthDate } from '../../../../lib/recruitment';
import { STATUS_LABELS, isRequestStatus, sentAt, timeAgo } from '../../../../lib/recruitmentInbox';
import { getTeamTheme } from '../../../../lib/teamTheme';
import { DAYS, MANAGER_RATINGS, COACH_RATINGS, SOCIALS, SOCIAL_KEYS, socialUrl, whatsappLink, prettyPhone, rosterDraftFrom, teamShort, tidyName, whatsappMessage } from '../../../../lib/applications';
import { siteUrl } from '../../../../lib/site';
import { DISCORD_PATH } from '../../../../lib/community';
import AddToRoster from './AddToRoster';
import CardShell from './CardShell';
import CopyDiscord from './CopyDiscord';
import RequestControls from './RequestControls';

export type ApplicationRow = {
  id: string; created_at: string; kind: string; status: string; display_name: string; real_name: string | null; phone: string | null; email: string | null;
  birth_date: string | null; gender: string | null; country: string | null; state: string | null; town: string | null; discord: string | null;
  facebook: string | null; instagram: string | null; tiktok: string | null; threads: string | null;
  occupation: string | null; occupation_detail: string | null; available_days: string[] | null; available_times: string[] | null;
  team: string | null; player_role: string | null; player_rank: string | null; highest_stars: string | null; favourite_heroes: string | null;
  mlbb_id: string | null; server_id: string | null; details: string | null; achievements: string | null; guardian_consent: boolean | null;
  staff: Record<string, unknown> | null; resume_path: string | null; roster_player_id?: number | null; roster_team?: string | null; tryout_team?: string | null;
};

const base = '/management/owner/recruitment';
const LOGO = getTeamTheme('DAG Esports').logo;
const SI: Record<string, [string, string]> = { facebook: ['fb', 'f'], instagram: ['ig', 'IG'], tiktok: ['tt', '♪'], threads: ['th', '@'] };
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const teamLogo = (t: string) => (t === 'Any team' ? LOGO : getTeamTheme(t).logo);
const timeShort = (t: string) => t.replace(/ \(.*\)$/, '').toLowerCase();

function Item({ k, v, wide }: { k: string; v: ReactNode; wide?: boolean }) {
  const yn = v === true ? 'yes' : v === false ? 'no' : '';
  return <div className={wide ? 'wide' : undefined}><dt>{k}</dt><dd className={yn || undefined}>{v === true ? 'Yes' : v === false ? 'No' : v || '—'}</dd></div>;
}

export default function ApplicationCard({ r, role = 'owner', open = false, now }: { r: ApplicationRow; role?: 'owner' | 'manager' | 'coach'; open?: boolean; now?: Date }) {
  const s = (r.staff ?? {}) as Record<string, unknown>;
  const isPlayer = r.kind === 'recruitment', isCoach = r.kind === 'coach';
  const age = r.birth_date ? ageFromBirthDate(r.birth_date) : null;
  const where = tidyName([r.town, r.state].filter(Boolean).join(', ')) + (r.country && r.country !== 'Malaysia' ? ` (${r.country})` : '');
  const realName = tidyName(r.real_name);
  const name = r.display_name || r.real_name || 'Applicant';
  const position = isPlayer ? (r.player_role ? `player (${r.player_role})` : 'player') : isCoach ? 'Coach' : 'Manager';
  const wa = whatsappLink(r.phone, name, whatsappMessage(name, role, position, siteUrl() + DISCORD_PATH)), pretty = prettyPhone(r.phone), tel = r.phone ? 'tel:+' + (prettyPhone(r.phone).replace(/\D/g, '')) : '';
  const socials = SOCIAL_KEYS.map((k) => [k, socialUrl(k, r[k])] as const).filter(([, u]) => u);
  const days = r.available_days ?? [], times = r.available_times ?? [];
  const ratings = (s.ratings ?? {}) as Record<string, number>;
  const ratingList = (r.kind === 'manager' ? MANAGER_RATINGS : COACH_RATINGS).filter(([k]) => typeof ratings[k] === 'number');
  const roleLabel = isPlayer ? 'Player' : isCoach ? 'Coach' : 'Manager';
  const sub = [isPlayer ? realName : r.display_name !== r.real_name ? realName : '', age !== null ? String(age) : '', r.gender, where].filter(Boolean).join(' · ');

  const tags: ReactNode[] = [];
  if (r.tryout_team && (r.status === 'tryout' || r.status === 'accepted')) tags.push(<span key="try" className="tag trytag"><img src={teamLogo(r.tryout_team)} alt="" />🎮 Tryout · {teamShort(r.tryout_team)}</span>);
  if (!isPlayer) tags.push(<span key="role" className="tag hot">{roleLabel}</span>);
  if (isPlayer && r.player_role) tags.push(<span key="r" className="tag hot">{r.player_role}</span>);
  if (r.player_rank) tags.push(<span key="k" className={'tag' + (isPlayer ? ' hot' : '')}>{r.player_rank}{r.highest_stars ? ' · ' + r.highest_stars + '★' : ''}</span>);
  if (r.team) tags.push(<span key="t" className="tag"><img src={teamLogo(r.team)} alt="" />{r.team}</span>);
  if (r.occupation) tags.push(<span key="o" className="tag">{r.occupation}</span>);
  if (str(s.years_esports)) tags.push(<span key="y" className="tag">{str(s.years_esports)} in esports</span>);
  if (str(s.years_coaching)) tags.push(<span key="yc" className="tag">{str(s.years_coaching)} coaching</span>);
  if (str(s.style)) tags.push(<span key="st" className="tag">{str(s.style)} style</span>);
  if (str(s.commit_period)) tags.push(<span key="c" className="tag">{str(s.commit_period)}</span>);

  const statusLabel = isRequestStatus(r.status) ? STATUS_LABELS[r.status] : r.status;
  const summary = <>
    <p className="when"><span className="kind">{roleLabel}</span><span className="clock">🕒 Sent <b>{sentAt(r.created_at)}</b></span><span className="ago">{timeAgo(r.created_at, now)}</span></p>
    {tags.length > 0 && <div className="tags">{tags}</div>}
    <div className="acts">
      {wa ? <a className="act wa" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp<small>{pretty}</small></a> : <span className="act wa off">WhatsApp<small>No number</small></span>}
      <CopyDiscord name={r.discord ?? ''} />
      {tel ? <a className="act call" href={tel}>Call<small>Phone</small></a> : <span className="act call off">Call<small>—</small></span>}
    </div>
  </>;
  const details = <>
    {socials.length > 0 && <div className="socrow">{socials.map(([k, u]) => <a key={k} className="sbtn" href={u} target="_blank" rel="noopener noreferrer"><span className={'si ' + SI[k][0]}>{SI[k][1]}</span>{SOCIALS[k].label}</a>)}</div>}
    {r.resume_path && <a className="resume" href={`${base}/${r.id}/resume`} target="_blank" rel="noopener noreferrer"><span className="pi">PDF</span><span><b>Resume / CV</b><small>Private file · opens in a new tab</small></span><em>Open ↗</em></a>}

    <div className="grp"><h3>Personal</h3><dl>
      <Item k="Age" v={age !== null ? `${age}${r.birth_date ? ` (${new Date(r.birth_date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })})` : ''}` : ''} />
      <Item k="Gender" v={r.gender} />
      <Item k="Location" v={where} wide />
      {isPlayer && <Item k="Study / work" v={[r.occupation, r.occupation_detail].filter(Boolean).join(' · ')} wide />}
      {r.guardian_consent && <Item k="Under 18" v="Guardian permission given" wide />}
    </dl></div>

    {(days.length > 0 || times.length > 0) && <div className="grp"><h3>Availability</h3><dl>
      <div className="wide"><dt>Days</dt><dd><span className="days">{DAYS.map((d) => <span key={d} className={days.includes(d) ? 'on' : undefined}>{d[0]}</span>)}</span></dd></div>
      <Item k="Usual time" v={times.map(timeShort).join(', ')} wide />
    </dl></div>}

    {isPlayer && <div className="grp"><h3>MLBB</h3><dl>
      <Item k="MLBB ID" v={r.mlbb_id ? `${r.mlbb_id} (${r.server_id ?? ''})` : ''} />
      <div><dt>Preferred team</dt><dd className="team">{r.team && <img src={teamLogo(r.team)} alt="" />}{r.team || '—'}</dd></div>
      <Item k="Rank" v={r.player_rank} />
      <Item k="Highest stars" v={r.highest_stars} />
      <Item k="Favourite heroes" v={r.favourite_heroes} wide />
    </dl></div>}

    {r.kind === 'manager' && <div className="grp"><h3>Esports background</h3><dl>
      <Item k="IGN" v={str(s.ign)} />
      <Item k="Years in esports" v={str(s.years_esports)} />
      <Item k="Managed a team before" v={s.managed_before as boolean} />
      <Item k="Teams managed before" v={str(s.previous_teams)} wide />
      <Item k="Tournaments managed in" v={str(s.tournaments)} wide />
    </dl></div>}

    {isCoach && <div className="grp"><h3>MLBB profile</h3><dl>
      <Item k="IGN" v={str(s.ign)} />
      <Item k="MLBB ID" v={r.mlbb_id ? `${r.mlbb_id} (${r.server_id ?? ''})` : ''} />
      <Item k="Current rank" v={r.player_rank} />
      <Item k="Highest rank" v={str(s.highest_rank)} />
      <div className="wide"><dt>Prefers to coach</dt><dd className="team">{r.team && <img src={teamLogo(r.team)} alt="" />}{r.team || '—'}</dd></div>
      <Item k="Coached a team before" v={s.coached_before as boolean} />
      <Item k="Years coaching" v={str(s.years_coaching)} />
      <Item k="Teams coached before" v={str(s.teams_coached)} wide />
    </dl></div>}

    {r.achievements && <div className="grp"><h3>Achievements</h3><p className="txt">{r.achievements}</p></div>}
    {isPlayer && r.details && <div className="grp"><h3>Experience</h3><p className="txt">{r.details}</p></div>}

    {ratingList.length > 0 && <div className="grp"><h3>{isCoach ? 'Knowledge and skills' : 'Experience and skills'} (1–5)</h3><div className="bars">
      {ratingList.map(([k, l]) => <div key={k} className="bar2"><span>{l}</span><i><s style={{ width: ratings[k] * 20 + '%' }} /></i><b>{ratings[k]}</b></div>)}
    </div></div>}

    {!isPlayer && <div className="grp"><h3>Commitment</h3><dl>
      {r.kind === 'manager' ? <><Item k="Team meetings" v={s.meetings as boolean} /><Item k="Manage daily" v={s.daily as boolean} /><Item k="Commitment" v={str(s.commit_period)} wide /></>
        : <><Item k="Fixed schedule" v={s.fixed_schedule as boolean} /><Item k="Scrims and tournaments" v={s.scrims as boolean} /><Item k="Probation" v={s.probation as boolean} /></>}
      {str(s.portfolio) && <div className="wide"><dt>Portfolio</dt><dd><a href={str(s.portfolio)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--f3)' }}>Open link ↗</a></dd></div>}
    </dl></div>}

    {r.kind === 'manager' && str(s.about) && <div className="grp"><h3>Their answers</h3><div className="qa"><div className="qi"><p className="q">Why do you want to manage a DAG team?</p><p className="a">{str(s.about)}</p></div></div></div>}
    {isCoach && <div className="grp"><h3>Coaching approach</h3><div className="qa">
      {str(s.style) && <p className="style" style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Coaching style <b>{str(s.style)}</b></p>}
      {([['q_discipline', "How do you handle a player who isn't disciplined?"], ['q_underperform', 'How do you help a player who is underperforming?'], ['why_dag', 'Why do you want to coach at DE ANT GAMING?']] as const).map(([k, q]) => str(s[k]) && <div key={k} className="qi"><p className="q">{q}</p><p className="a">{str(s[k])}</p></div>)}
    </div></div>}

    <div className="grp"><h3>{isPlayer || isCoach ? 'Screenshots' : 'Attachments'}</h3><div className="shotrow">
      <Link href={`${base}/${r.id}`}><span aria-hidden="true">📷</span>{isPlayer || isCoach ? 'View all screenshots' : 'View attachments'}</Link>
    </div></div>

    {r.status === 'accepted' && <AddToRoster id={r.id} name={name} asked={r.team ?? ''} draft={{ ...rosterDraftFrom(r), team: r.tryout_team || rosterDraftFrom(r).team }} />}
    <RequestControls key={r.id + ':' + r.status + ':' + (r.tryout_team ?? '')} id={r.id} name={name} status={r.status} asked={r.team ?? ''} tryoutTeam={r.tryout_team ?? ''} canDelete={role === 'owner'} />
  </>;
  return <CardShell id={r.id} status={r.status} initialOpen={open}
    avatar={<div className="ava" aria-hidden="true">{name.trim().charAt(0).toUpperCase()}{r.team && <img className="mini" src={teamLogo(r.tryout_team || r.team)} alt="" />}</div>}
    name={name} sub={sub}
    badge={<span className={'badge s-' + r.status + (r.status === 'pending' ? ' new' : '')}>{statusLabel}</span>}
    summary={summary} details={details} />;
}
