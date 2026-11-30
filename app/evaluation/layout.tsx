import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Player Evaluation',
  description: 'Attendance, coach KPI ratings and weekly performance graphs for DAG Esports players.',
  alternates: { canonical: '/evaluation' },
  openGraph: { title: 'Player Evaluation | DAG Esports', description: 'Attendance, coach KPI ratings and weekly performance graphs for DAG Esports players.', url: '/evaluation' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
