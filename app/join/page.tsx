/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { Metadata } from 'next';
import { Oxanium } from 'next/font/google';
import ApplicationForms from '../../lib/ApplicationForms';
import Embers from '../../lib/Embers';
import { getTeamTheme } from '../../lib/teamTheme';
import './apply.css';

const oxanium = Oxanium({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-oxanium' });

export const metadata: Metadata = {
  title: 'Join DAG',
  description: 'Apply to DAG Esports as a player, manager or coach.',
  alternates: { canonical: '/join' },
};

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const logo = getTeamTheme('DAG Esports').logo;
  return <main className={`dag-apply ${oxanium.variable}`}>
    <Embers />
    <img className="bgmark" src={logo} alt="" aria-hidden="true" />
    <div className="wrap">
      <Link href="/" className="back">← DAG Home</Link>
      <header className="hero">
        <div className="herologo"><span className="flare" /><span className="ring" /><span className="ring r2" /><img src={logo} alt="DAG Esports logo" width={200} height={200} /></div>
        <p className="kick"><span className="live" />Recruitment open</p>
        <h1>JOIN THE SQUAD</h1>
        <p className="sub">DAG Esports is looking for players, managers and coaches. Pick your path and apply in a few minutes. Applications are reviewed privately by the organization owner.</p>
        <ApplicationForms initial={type === 'staff' ? 'staff' : 'player'} />
      </header>
    </div>
  </main>;
}
