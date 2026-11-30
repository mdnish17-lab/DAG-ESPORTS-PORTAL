import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Team Performance',
  description: 'Win rate, recent form, upcoming matches and match history for each DAG Esports team.',
  alternates: { canonical: '/team-performance' },
  openGraph: { title: 'Team Performance | DAG Esports', description: 'Win rate, recent form, upcoming matches and match history for each DAG Esports team.', url: '/team-performance' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
