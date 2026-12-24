import Image from 'next/image';
import Link from 'next/link';
import AdminLogoutButton from '../admin/AdminLogoutButton';

/** Left quick-access menu shared by the Management pages. */
export default function ManagementSidebar({ current, isOwner }: { current: string; isOwner: boolean }) {
  const items = [
    { href: '/management', title: 'Overview' },
    { href: '/management/coaches', title: 'Team operations' },
    { href: '/management/account', title: 'Account settings' },
    { href: '/management/owner/recruitment', title: 'Application Inbox' },
    ...(isOwner ? [{ href: '/management/owner', title: 'Organization HQ' }] : []),
  ];
  return (
    <aside className="mg-side">
      <div className="mg-brand">
        <Image src="/team-logos/dag-esports.webp" width={84} height={84} alt="DAG Esports logo" />
        <div><b>DAG ESPORTS</b><small>Management portal</small></div>
      </div>
      <nav className="mg-nav" aria-label="Management navigation">
        {items.map((w) => <Link key={w.href} href={w.href} aria-current={w.href === current ? 'page' : undefined}>{w.title}</Link>)}
        <span className="sep" aria-hidden="true" />
        <Link href="/">Public website</Link>
      </nav>
      <div className="mg-out"><AdminLogoutButton /></div>
    </aside>
  );
}
