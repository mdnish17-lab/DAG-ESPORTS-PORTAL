'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { TEAM_DIVISIONS, getTeamTheme } from '../../lib/teamTheme';
import { isStaffRole } from '../../lib/playerSummary';
import { currentMalaysiaWeekStart, formatWeek } from '../../lib/weeklyKpi';

type Role = 'owner' | 'manager' | 'coach';
type Props = { role: Role; pending: number; sponsorsNoLogo: number };
type TeamTodo = { n: number; tone: 'red' | 'amb' | ''; title: string; sub: string; href: string };
type Upcoming = { id: number; match_date: string; match_time: string | null; match_type: string | null; opponent_name: string };

const DIVISION_OF: Record<string, string> = Object.fromEntries(
  Object.entries(TEAM_DIVISIONS).flatMap(([d, names]) => names.map((t) => [t, d])),
);
const ICONS: Record<string, ReactNode> = {
  inbox: <><path d="M4 13l2.2-7h11.6L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M4 13h4.5l1.2 2h4.6l1.2-2H20" /></>,
  match: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4" /></>,
  star: <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" />,
  report: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>,
  roster: <><circle cx="9" cy="8" r="3" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 7v6M13 10h6" /></>,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4" />,
};
const malaysiaToday = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const prettyDate = (d: string, t: string | null) => {
  const date = new Date(d + 'T12:00:00Z');
  const day = isNaN(date.getTime()) ? d : date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  if (!t) return day;
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${day} · ${hour % 12 || 12}:${m} ${hour >= 12 ? 'pm' : 'am'}`;
};

export default function ManagementWorkspace({ role, pending, sponsorsNoLogo }: Props) {
  const { team, setTeam, ready } = useActiveTeam({ syncUrl: false });
  const [teamTodos, setTeamTodos] = useState<TeamTodo[]>([]);
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
  const [loading, setLoading] = useState(true);
  const theme = getTeamTheme(team);
  const short = team.replace('DAG ', '');
  const ops = (tab: string) => `/management/coaches?team=${encodeURIComponent(team)}&tab=${tab}`;
  const canRoster = role === 'owner' || role === 'manager';

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const today = malaysiaToday();
      const thisWeek = currentMalaysiaWeekStart();
      const lastWeekDate = new Date(thisWeek + 'T12:00:00Z');
      lastWeekDate.setUTCDate(lastWeekDate.getUTCDate() - 7);
      const lastWeek = lastWeekDate.toISOString().slice(0, 10);
      const [open, players, reports] = await Promise.all([
        supabase.from('matches').select('id,match_date,match_time,match_type,status,opponent_name')
          .eq('team', team).in('status', ['upcoming', 'awaiting_result']).order('match_date', { ascending: true }),
        supabase.from('public_player_profiles').select('id,ign,role').eq('team', team),
        supabase.from('weekly_player_reports').select('player_id').eq('team', team).eq('week_start', lastWeek),
      ]);
      if (cancelled) return;
      const rows = (open.data || []) as Array<Upcoming & { status: string }>;
      const waiting = rows.filter((m) => m.status === 'awaiting_result' || m.match_date < today);
      const next = rows.filter((m) => m.status === 'upcoming' && m.match_date >= today).slice(0, 3);
      const roster = ((players.data || []) as Array<{ id: number; ign: string; role: string | null }>).filter((p) => !isStaffRole(p.role));
      const reported = new Set(((reports.data || []) as Array<{ player_id: number }>).map((r) => r.player_id));
      const noReport = reports.error ? [] : roster.filter((p) => !reported.has(p.id));
      const todos: TeamTodo[] = [];
      if (waiting.length) {
        const m = waiting[0];
        todos.push({ n: waiting.length, tone: 'amb', title: waiting.length === 1 ? 'Match waiting for result' : 'Matches waiting for result',
          sub: `vs ${m.opponent_name} · ${prettyDate(m.match_date, null)}`, href: ops('upcoming') });
      }
      if (noReport.length) {
        const names = noReport.slice(0, 3).map((p) => p.ign).join(', ') + (noReport.length > 3 ? '…' : '');
        todos.push({ n: noReport.length, tone: 'amb', title: `Weekly report missing · week of ${formatWeek(lastWeek)}`, sub: names, href: ops('report') });
      }
      setTeamTodos(todos);
      setUpcoming(next);
      setLoading(false);
    })();
    return () => { cancelled = true; };
    // ops depends on team only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team, ready]);

  const actions = [
    { k: 'inbox', t: 'Review applications', d: pending ? `${pending} new waiting` : 'All applications', href: '/management/owner/recruitment', badge: pending, team: false, show: true },
    { k: 'match', t: 'Add match', d: '', href: ops('upcoming'), team: true, show: true },
    { k: 'star', t: 'Rate players', d: '', href: ops('evaluation'), team: true, show: true },
    { k: 'report', t: 'Weekly report', d: '', href: ops('report'), team: true, show: true },
    { k: 'roster', t: 'Edit roster', d: '', href: ops('roster'), team: true, show: canRoster },
    { k: 'trophy', t: 'Add achievement', d: '', href: ops('achievements'), team: true, show: canRoster },
  ].filter((a) => a.show);

  const orgTodos: TeamTodo[] = [];
  if (pending) orgTodos.push({ n: pending, tone: 'red', title: pending === 1 ? 'New application' : 'New applications', sub: 'Contact them on WhatsApp · all teams', href: '/management/owner/recruitment' });
  if (role === 'owner' && sponsorsNoLogo) orgTodos.push({ n: sponsorsNoLogo, tone: '', title: sponsorsNoLogo === 1 ? 'Sponsor logo missing' : 'Sponsor logos missing', sub: 'Sponsor Management · all teams', href: '/management/owner/sponsors' });
  const todos = [...orgTodos, ...teamTodos];

  return (
    <>
      <section className="mg-team" style={{ ['--tc' as string]: theme.accent }} aria-label="Team you are working on">
        <div className="mg-tcur">
          <Image key={team} src={theme.logo} alt="" width={92} height={92} />
          <div><p>Working on</p><b>{team}</b><small>{DIVISION_OF[team]}</small></div>
        </div>
        <div className="mg-tpick" role="radiogroup" aria-label="Team">
          {Object.values(TEAM_DIVISIONS).flat().map((name) => {
            const th = getTeamTheme(name);
            return (
              <button key={name} type="button" role="radio" aria-checked={name === team} onClick={() => setTeam(name)} style={{ ['--c' as string]: th.accent }}>
                <Image src={th.logo} alt="" width={56} height={56} />{name.replace('DAG ', '')}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mg-grid2" style={{ ['--tc' as string]: theme.accent }}>
        <section>
          <div className="mg-sh"><h2>Quick actions</h2></div>
          <div className="mg-acts">
            {actions.map((a) => (
              <Link key={a.k} href={a.href} className="mg-act">
                <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[a.k]}</svg>
                {a.badge ? <span className="mg-badge">{a.badge}</span> : null}
                <b>{a.t}</b>
                <small>{a.team ? <>for <em>{short}</em></> : a.d}</small>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <div className="mg-sh"><h2>Needs attention</h2>{todos.length > 0 && <span>{todos.length} {todos.length === 1 ? 'item' : 'items'}</span>}</div>
          <ul className="mg-todo">
            {todos.length === 0 ? <li className="mg-ok">{loading ? 'Checking…' : 'All clear. Nothing needs you right now.'}</li> : todos.map((t) => (
              <li key={t.title}><Link href={t.href}>
                <span className={`mg-n ${t.tone}`}>{t.n}</span>
                <span><b>{t.title}</b><small>{orgTodos.includes(t) ? t.sub : <><em>{team}</em> · {t.sub}</>}</small></span>
                <span className="mg-ar" aria-hidden="true">→</span>
              </Link></li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mg-sh"><h2>Upcoming</h2><span>{team}</span></div>
      <section className="mg-up">
        {upcoming.length === 0 ? <p className="mg-none">{loading ? 'Loading…' : `No matches scheduled for ${team}.`}</p> : upcoming.map((m) => (
          <div key={m.id} className="mg-m">
            <span className="d">{prettyDate(m.match_date, m.match_time)}</span>
            <b>{team} vs {m.opponent_name}</b>
            <span className="ty">{m.match_type || 'Scrim'}</span>
          </div>
        ))}
      </section>
    </>
  );
}
