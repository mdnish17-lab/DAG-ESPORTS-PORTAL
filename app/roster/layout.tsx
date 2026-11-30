import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Team Rosters',
  description: 'Meet the players, coaches and managers of all seven DAG Esports MLBB teams.',
  alternates: { canonical: '/roster' },
  openGraph: { title: 'Team Rosters | DAG Esports', description: 'Meet the players, coaches and managers of all seven DAG Esports MLBB teams.', url: '/roster' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
