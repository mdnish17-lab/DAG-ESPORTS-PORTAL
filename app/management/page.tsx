import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '../../lib/require-admin';
import { createClient } from '../../lib/supabase-server';
import ManagementSidebar from './ManagementSidebar';
import ManagementWorkspace from './ManagementWorkspace';
import LocalClock from './LocalClock';
import './portal.css';

export default async function ManagementLanding() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: roleData } = await supabase.rpc('my_management_role');
  // requireAdmin already sent viewers away; only owner, manager and coach reach this page.
  const role = (['owner', 'manager', 'coach'].includes(String(roleData)) ? roleData : 'coach') as 'owner' | 'manager' | 'coach';
  const isOwner = role === 'owner';
  const [requests, noLogo] = await Promise.all([
    supabase.from('dag_portal_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    isOwner
      ? supabase.from('dag_partners').select('id', { count: 'exact', head: true }).eq('published', true).is('logo_url', null)
      : Promise.resolve({ count: 0 }),
  ]);
  const pending = requests.count ?? 0;

  return (
    <main className="mg">
      <div className="mg-shell">
        <ManagementSidebar current="/management" isOwner={isOwner} />

        <div>
          <header className="mg-hero">
            <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={152} height={152} alt="" priority /></div>
            <div>
              <p className="mg-eyebrow">DAG / Management HQ</p>
              <h1>Command center</h1>
              <p className="mg-sub">Your central workspace for team operations, performance and organization management.</p>
            </div>
          </header>

          <section className="mg-strip three" aria-label="Summary">
            <div className="mg-st"><p>Signed in as</p><b className="r">{role}</b><span className="mg-live"><i aria-hidden="true" />Online</span></div>
            <div className="mg-st"><p>Local time</p><LocalClock /></div>
            <Link href="/management/owner/recruitment" className={`mg-st${pending ? ' ping' : ''}`}>
              <p>New applications</p><b className={pending ? 'hot' : undefined}>{pending}</b><span className="mg-dim">{pending ? 'waiting for review' : 'nothing new'}</span>
            </Link>
          </section>

          <ManagementWorkspace role={role} pending={pending} sponsorsNoLogo={noLogo.count ?? 0} />
        </div>
      </div>
    </main>
  );
}
