import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Achievements',
  description: 'Tournament placements and trophies won by DAG Esports teams.',
  alternates: { canonical: '/achievement' },
  openGraph: { title: 'Achievements | DAG Esports', description: 'Tournament placements and trophies won by DAG Esports teams.', url: '/achievement' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
