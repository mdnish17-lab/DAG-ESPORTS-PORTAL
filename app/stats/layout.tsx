import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The page itself is interactive (client-side), so its title and link preview live here.
export const metadata: Metadata = {
  title: 'Opponents & Drafts',
  description: 'Head-to-head records against every opponent and hero pick and ban statistics for each DAG Esports team.',
  alternates: { canonical: '/stats' },
  openGraph: { title: 'Opponents & Drafts | DAG Esports', description: 'Head-to-head records against every opponent and hero pick and ban statistics for each DAG Esports team.', url: '/stats' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
