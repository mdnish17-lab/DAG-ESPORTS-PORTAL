import Link from 'next/link';
import { T, LangToggle } from './i18n';

const baseLink = 'flex min-h-11 min-w-0 items-center justify-center rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold uppercase leading-tight transition-colors sm:px-4 sm:text-xs';
const normal = 'border-gray-700 text-gray-200 hover:border-red-400 hover:text-red-200';
const active = 'border-red-400 bg-red-500/20 text-red-100';
const manage = 'border-red-500/50 bg-red-500/10 font-black text-red-200 hover:bg-red-500/20';

/** Shared DAG organization-level navigation, distinct from team-page tabs. */
export default function DagHomeNavigation({ current = 'home' }: { current?: 'home' | 'planner' }) {
  const anchorBase = current === 'home' ? '' : '/';
  return (
    <nav aria-label="DAG Esports organization navigation"
      className="mt-4 grid w-full grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#130e0e]/95 p-2.5 shadow-xl sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:p-3">
      <Link href={anchorBase + '#about-owner'} className={baseLink + ' ' + normal}><T k="nav.meetOwner" /></Link>
      <Link href={anchorBase + '#dag-teams'} className={baseLink + ' ' + normal}><T k="nav.teamList" /></Link>
      <Link href={anchorBase + '#dag-hall-of-fame'} className={baseLink + ' ' + normal}><T k="nav.hallOfFame" /></Link>
      <Link href="/planner" aria-current={current === 'planner' ? 'page' : undefined}
        className={baseLink + ' ' + (current === 'planner' ? active : normal)}><T k="nav.planner" /></Link>
      <Link href="/management" className={baseLink + ' ' + manage}><T k="nav.management" /></Link>
      <LangToggle className="justify-self-stretch [&>button]:flex-1 sm:justify-self-auto" />
    </nav>
  );
}
