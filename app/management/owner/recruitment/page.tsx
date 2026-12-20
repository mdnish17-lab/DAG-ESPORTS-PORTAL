/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { requireApplicationReviewer } from '../../../../lib/require-application-reviewer';
import { createClient } from '../../../../lib/supabase-server';
import { getTeamTheme } from '../../../../lib/teamTheme';
import { INBOX_FILTERS, INBOX_TABS, STATUS_COLOURS, STATUS_LABELS, isRequestStatus, sentAt, timeAgo } from '../../../../lib/recruitmentInbox';
import ApplicationCard, { type ApplicationRow } from './ApplicationCard';
import { tidyName } from '../../../../lib/applications';
import './inbox.css';
export const dynamic = 'force-dynamic';

const base = '/management/owner/recruitment';
const pageSize = 30;
const COLUMNS = 'id,created_at,kind,status,display_name,real_name,phone,email,birth_date,gender,country,state,town,discord,facebook,instagram,tiktok,threads,occupation,occupation_detail,available_days,available_times,team,player_role,player_rank,highest_stars,favourite_heroes,mlbb_id,server_id,details,achievements,guardian_consent,staff,resume_path,roster_player_id,roster_team,tryout_team';

type Params = { filter?: string; page?: string; tab?: string; type?: string; view?: string; open?: string };

export default async function ApplicationInbox({ searchParams }: { searchParams: Promise<Params> }) {
  const role = await requireApplicationReviewer();
  const params = await searchParams;
  const filter = INBOX_FILTERS.find((f) => f.id === params.filter)?.id ?? 'active';
  const legacyTab = params.type === 'manager' || params.type === 'coach' ? 'management' : undefined;
  const tab = INBOX_TABS.find((t) => t.id === (params.tab ?? legacyTab)) ?? INBOX_TABS[0];
  const view = params.view === 'list' ? 'list' : 'cards';
  const openId = /^[0-9a-f-]{36}$/i.test(params.open ?? '') ? params.open! : '';
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 100000 ? requestedPage : 1;
  const db = await createClient();

  let query = db.from('dag_portal_requests').select(COLUMNS, { count: 'exact' }).in('kind', [...tab.kinds]);
  if (filter === 'active') query = query.neq('status', 'archived');
  else if (filter === 'new') query = query.eq('status', 'pending');
  else if (filter !== 'all') query = query.eq('status', filter);
  const [requests, counts] = await Promise.all([
    query.order('created_at', { ascending: false }).order('id', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1),
    db.from('dag_portal_requests').select('kind,status').neq('status', 'archived').limit(5000),
  ]);
  const rows = (requests.data ?? []) as unknown as ApplicationRow[], total = requests.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const all = (counts.data ?? []) as { kind: string; status: string }[];
  const inTab = (t: typeof INBOX_TABS[number]) => all.filter((r) => (t.kinds as readonly string[]).includes(r.kind));
  const newIn = (t: typeof INBOX_TABS[number]) => inTab(t).filter((r) => r.status === 'pending').length;
  const stat = (s: string) => inTab(tab).filter((r) => r.status === s).length;
  const now = new Date();
  const href = (o: Partial<{ tab: string; filter: string; page: number; view: string; open: string }>) => {
    const q = new URLSearchParams({ tab: o.tab ?? tab.id, filter: o.filter ?? filter, view: o.view ?? view });
    if ((o.page ?? 1) > 1) q.set('page', String(o.page));
    if (o.open) q.set('open', o.open);
    return base + '?' + q.toString() + (o.open ? '#app-' + o.open : '');
  };
  const isPlayers = tab.id === 'players';

  return <main className="dag-inbox mx-auto min-h-screen w-full max-w-6xl px-3 py-6 text-white sm:px-4 sm:py-10">
    <Link href={role === 'owner' ? '/management/owner' : '/management'} className="inline-flex min-h-11 items-center text-red-300">← {role === 'owner' ? 'Organization HQ' : 'Management'}</Link>
    <header className="ihero">
      <div className="ilogo"><span className="ring" aria-hidden="true" /><img src={getTeamTheme('DAG Esports').logo} alt="DAG Esports" /></div>
      <div className="ititle"><p className="kick"><span className="live" aria-hidden="true" />Private · owner, managers and coaches</p><h1>Application Inbox</h1><p className="sub">Tap a name to see everything they filled in.</p></div>
      <div className="istats">{([['pending', 'New', 'new'], ['tryout', 'Tryout', 'try'], ['accepted', 'Accepted', 'acc']] as const).map(([s, l, c]) => <div key={s} className={'st st-' + c}><b>{stat(s)}</b><span>{l}</span></div>)}</div>
    </header>

    <nav className="maintabs" aria-label="Application type">{INBOX_TABS.map((t) => <Link key={t.id} href={href({ tab: t.id, filter: 'active', page: 1 })} aria-current={tab.id === t.id ? 'page' : undefined}>{t.icon} {t.label}{newIn(t) > 0 && <i>{newIn(t)}</i>}</Link>)}</nav>
    <nav className="sfilter" aria-label="Status">{INBOX_FILTERS.map((f) => <Link key={f.id} href={href({ filter: f.id, page: 1 })} aria-current={filter === f.id ? 'page' : undefined}>{f.id === 'new' && <i className="dot d-new" />}{f.id === 'tryout' && <i className="dot d-try" />}{f.id === 'accepted' && <i className="dot d-acc" />}{f.id === 'archived' && <i className="dot d-arc" />}{f.label}</Link>)}</nav>

    <div className="bar">
      {requests.error ? <p role="alert" className="count err-t">Unable to load applications. Refresh and try again.</p> : <p className="count">{total} application{total === 1 ? '' : 's'} · newest first{pages > 1 ? ` · page ${page} of ${pages}` : ''}</p>}
      <div className="view" role="group" aria-label="View"><Link href={href({ view: 'cards' })} aria-current={view === 'cards' ? 'page' : undefined}>▦ Cards</Link><Link href={href({ view: 'list' })} aria-current={view === 'list' ? 'page' : undefined}>☰ List</Link></div>
    </div>
    {!requests.error && !rows.length && <p className="empty">No applications here yet.{page > 1 && <> <Link href={href({ page: 1 })}>Back to first page</Link></>}</p>}

    {view === 'cards' ? <div className="cards">{rows.map((r, i) => <div key={r.id} className="cardwrap" style={{ ['--i' as string]: Math.min(i, 12) }}><ApplicationCard r={r} role={role} open={r.id === openId} now={now} /></div>)}</div>
      : rows.length > 0 && <div className="list" role="table" aria-label="Applications">
        <div className={'lrow h ' + (isPlayers ? 'p' : 'm')} role="row"><span role="columnheader">Name</span><span role="columnheader">Sent</span><span role="columnheader">{isPlayers ? 'Role' : 'Applying as'}</span><span role="columnheader">{isPlayers ? 'Rank' : 'Experience'}</span><span role="columnheader">Team</span><span role="columnheader">Status</span></div>
        {rows.map((r) => {
          const s = (r.staff ?? {}) as Record<string, unknown>;
          const name = r.display_name || r.real_name || 'Applicant';
          const team = r.tryout_team || r.team;
          const exp = r.kind === 'coach' ? (typeof s.years_coaching === 'string' && s.years_coaching ? s.years_coaching + ' coaching' : 'No coaching yet') : (typeof s.years_esports === 'string' ? s.years_esports + ' in esports' : '—');
          const st = isRequestStatus(r.status) ? r.status : 'pending';
          return <Link key={r.id} role="row" href={href({ view: 'cards', open: r.id })} className={'lrow ' + (isPlayers ? 'p' : 'm')} style={{ ['--k' as string]: STATUS_COLOURS[st] }}>
            <span className="lname" role="cell"><span className="ava">{name.charAt(0).toUpperCase()}</span><span className="ltxt"><b title={name}>{name}</b>{r.real_name && <small title={tidyName(r.real_name)}>{tidyName(r.real_name)}</small>}{(r.town || r.state) && <small className="lplace" title={tidyName([r.town, r.state].filter(Boolean).join(', '))}>📍 {tidyName([r.town, r.state].filter(Boolean).join(', '))}</small>}</span></span>
            <span className="d" role="cell">{sentAt(r.created_at)}<small>{timeAgo(r.created_at, now)}</small></span>
            <span className="type" role="cell">{isPlayers ? r.player_role : r.kind === 'coach' ? 'Coach' : 'Manager'}</span>
            <span className="type" role="cell">{isPlayers ? [r.player_rank, r.highest_stars ? r.highest_stars + '★' : ''].filter(Boolean).join(' · ') : exp}</span>
            <span className="tm" role="cell">{team ? <><img src={team === 'Any team' ? getTeamTheme('DAG Esports').logo : getTeamTheme(team).logo} alt="" />{team}</> : '—'}</span>
            <span role="cell"><span className={'badge s-' + st + (st === 'pending' ? ' new' : '')}>{STATUS_LABELS[st]}</span></span>
          </Link>;
        })}
      </div>}

    {!requests.error && pages > 1 && <nav aria-label="Application pages" className="pager">{page > 1 ? <Link href={href({ page: page - 1 })}>← Previous</Link> : <span />}{page < pages && <Link href={href({ page: page + 1 })}>Next →</Link>}</nav>}
  </main>;
}
