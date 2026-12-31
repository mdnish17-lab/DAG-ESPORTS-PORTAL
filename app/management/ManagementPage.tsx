import Image from 'next/image';
import type { ReactNode } from 'react';
import ManagementSidebar from './ManagementSidebar';
import './portal.css';
import '../admin/ops.css';

type Props = {
  /** Sidebar item to highlight. */
  current: string;
  isOwner: boolean;
  eyebrow: string;
  title: string;
  sub?: string;
  children: ReactNode;
};

/** Shared layout for Management pages: left menu, logo header, then the page's tools. */
export default function ManagementPage({ current, isOwner, eyebrow, title, sub, children }: Props) {
  return (
    <main className="mg">
      <div className="mg-shell">
        <ManagementSidebar current={current} isOwner={isOwner} />
        <div className="min-w-0">
          <header className="mg-hero">
            <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={152} height={152} alt="" priority /></div>
            <div>
              <p className="mg-eyebrow">{eyebrow}</p>
              <h1>{title}</h1>
              {sub && <p className="mg-sub">{sub}</p>}
            </div>
          </header>
          <div className="mg-skin">{children}</div>
        </div>
      </div>
    </main>
  );
}
