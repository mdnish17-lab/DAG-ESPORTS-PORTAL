import Link from 'next/link';
import Image from 'next/image';
import { requireAdmin } from '../../lib/require-admin';
import { createClient } from '../../lib/supabase-server';
import AdminLogoutButton from '../admin/AdminLogoutButton';

export default async function ManagementLanding() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: role } = await supabase.rpc('my_management_role');
  const isOwner = role === 'owner';
  const canReview = role === 'owner' || role === 'manager' || role === 'coach';
  const workspaces = [
    { href: '/management/coaches', title: 'Team operations', index: '01', description: 'Roster, matches, player evaluations, weekly goals, monthly reports and achievements.', action: 'Open coach / manager workspace' },
    { href: '/management/account', title: 'Account settings', index: '02', description: 'Manage your own login password and account access.', action: 'Manage account' },
    ...(canReview ? [{ href: '/management/owner/recruitment', title: 'Application Inbox', index: '03', description: 'Player, manager and coach applications: contact them on WhatsApp, review answers and add accepted people to a team roster.', action: 'Open application inbox' }] : []),
    ...(isOwner ? [{ href: '/management/owner', title: 'Organization HQ', index: '04', description: 'Organization statistics, sponsor management and website administration.', action: 'Open owner HQ' }] : []),
  ];
  return (
    <main className="dag-management-home min-h-dvh bg-[#0b0909] text-white">
      <div className="mx-auto grid max-w-7xl gap-4 px-3 pb-8 pt-4 sm:gap-6 sm:px-4 sm:pb-12 sm:pt-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:py-10">
        <aside className="min-w-0 rounded-2xl border border-white/10 bg-[#151111] p-4 lg:sticky lg:top-6 lg:self-start">
          <div className="flex items-center gap-3">
            <Image src="/team-logos/dag-esports.webp" width={48} height={48} alt="DAG Esports logo" className="rounded-xl object-contain" />
            <div><p className="font-black tracking-tight">DAG ESPORTS</p><p className="text-xs text-gray-400">Management portal</p></div>
          </div>
          <nav aria-label="Management navigation" className="mt-4 grid grid-cols-2 gap-1.5 lg:mt-5 lg:grid-cols-1 lg:gap-2">
            <Link href="/management" aria-current="page" className="dag-nav-link border-red-500/40 bg-red-500/10 text-red-200">Overview</Link>
            {workspaces.map(item => <Link key={item.href} href={item.href} className="dag-nav-link text-gray-300">{item.title}</Link>)}
            <Link href="/" className="dag-nav-link text-gray-300">Public website</Link>
          </nav>
          <div className="mt-5 border-t border-white/10 pt-4"><AdminLogoutButton /></div>
        </aside>
        <div className="min-w-0">
          <header className="relative overflow-hidden rounded-3xl border border-red-500/25 bg-gradient-to-br from-[#301513] via-[#1a1010] to-[#111010] p-4 sm:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full bg-red-500/10 blur-3xl" />
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-300">DAG / Management HQ</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Command center</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-300 sm:text-base">Your central workspace for team operations, performance and organization management.</p>
              <p className="mt-6 inline-flex rounded-full border border-white/15 bg-black/30 px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-200">Signed in as {String(role || 'unassigned')}</p>
            </div>
          </header>
          <section aria-label="Workspace summary" className="mt-5 grid grid-cols-2 gap-3">
            <div className="dag-dashboard-panel"><p className="text-xs font-medium uppercase tracking-wide text-gray-400">Available workspaces</p><p className="mt-2 text-3xl font-black tabular-nums">{workspaces.length}</p></div>
            <div className="dag-dashboard-panel"><p className="text-xs font-medium uppercase tracking-wide text-gray-400">Access level</p><p className="mt-2 text-xl font-black capitalize sm:text-3xl">{String(role || 'unassigned')}</p></div>
          </section>
          <section className="mt-8" aria-labelledby="workspace-title">
            <div className="mb-4"><p className="text-xs font-bold uppercase tracking-widest text-red-300">Quick access</p><h2 id="workspace-title" className="mt-1 text-2xl font-black">Your workspaces</h2></div>
            <div className="dag-stagger grid gap-4 sm:grid-cols-2">
              {workspaces.map(item => <Link key={item.href} href={item.href} className="dag-dashboard-panel dag-card group flex min-h-36 flex-col sm:min-h-48 hover:border-red-400/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400">
                <span className="text-xs font-bold tracking-widest text-red-300">WORKSPACE / {item.index}</span>
                <h3 className="mt-4 text-xl font-black">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-gray-400">{item.description}</p>
                <span className="mt-5 text-xs font-bold text-red-300 group-hover:text-white">{item.action} →</span>
              </Link>)}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
