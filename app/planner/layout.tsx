import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Strategy Planner',
  description: 'DAG Esports MLBB map planner for drafting rotations and strategies.',
  alternates: { canonical: '/planner' },
  openGraph: { title: 'Strategy Planner | DAG Esports', description: 'DAG Esports MLBB map planner for drafting rotations and strategies.', url: '/planner' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
