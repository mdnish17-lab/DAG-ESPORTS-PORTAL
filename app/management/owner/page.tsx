import Image from 'next/image';
import Link from 'next/link';
import { requireDagOwner } from '../../../lib/require-dag-owner';
import { createClient } from '../../../lib/supabase-server';
import '../portal.css';

const ARROW = <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default async function OwnerHQ() {
  await requireDagOwner();
  const db = await createClient();
  const [requests, partners, players, matches] = await Promise.all([
    db.from('dag_portal_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    db.from('dag_partners').select('id', { count: 'exact', head: true }).eq('published', true),
    db.from('players').select('id', { count: 'exact', head: true }),
    db.from('matches').select('id', { count: 'exact', head: true }),
  ]);
  const pending = requests.count ?? 0;
  const live = partners.count ?? 0;
  const workspaces = [
    { href: '/management/owner/recruitment', label: 'Private inbox', name: 'Application Inbox', desc: 'Player, manager and coach applications. Managers and coaches can open it too.', tag: pending ? `${pending} new` : '', hot: true },
    { href: '/management/owner/sponsors', label: 'Public showcase', name: 'Sponsor Management', desc: 'Add, edit, upload logos, publish or remove official sponsors.', tag: `${live} live`, hot: false },
    { href: '/management/admin', label: 'Website', name: 'Website Administration', desc: 'Manage the owner profile, team introductions and Hall of Fame.', tag: '', hot: false },
  ];
  const n = (v: number | null) => (v == null ? '—' : v);

  return (
    <main className="mg">
      <div className="mg-wrap">
        <Link href="/management" className="mg-back">← Management</Link>
        <header className="mg-hero">
          <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={152} height={152} alt="DAG Esports logo" priority /></div>
          <div>
            <p className="mg-eyebrow">Owner only</p>
            <h1>Organization HQ</h1>
            <p className="mg-sub">Your organization overview and dedicated workspaces.</p>
          </div>
        </header>

        <div className="mg-sh"><h2>Overview</h2></div>
        <section className="mg-strip four" aria-label="Organization statistics">
          <div className="mg-st"><p>Players</p><b>{n(players.count)}</b></div>
          <div className="mg-st"><p>Matches</p><b>{n(matches.count)}</b></div>
          <Link href="/management/owner/recruitment" className={`mg-st${pending ? ' ping' : ''}`}>
            <p>Pending applications</p><b className={pending ? 'hot' : undefined}>{n(requests.count)}</b>{pending > 0 && <span className="mg-go">Review →</span>}
          </Link>
          <div className="mg-st"><p>Published sponsors</p><b>{n(partners.count)}</b></div>
        </section>
        {(requests.error || partners.error) && <p role="alert" className="mg-warn">New workspace data is unavailable. Check database setup.</p>}

        <div className="mg-sh"><h2>Owner workspaces</h2><span>{workspaces.length}</span></div>
        <section className="mg-ws">
          {workspaces.map((w, i) => (
            <Link key={w.href} href={w.href} className="mg-w">
              <div className="mg-wt"><span className="mg-num">{String(i + 1).padStart(2, '0')}</span>{w.tag && <span className={`mg-tag${w.hot ? '' : ' n'}`}>{w.tag}</span>}</div>
              <p className="mg-wl">{w.label}</p>
              <h3>{w.name}</h3>
              <p className="d">{w.desc}</p>
              <span className="mg-arrow">Open workspace {ARROW}</span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
