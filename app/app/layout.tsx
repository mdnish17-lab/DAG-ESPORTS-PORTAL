import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'App & Alerts',
  description: 'Install DAG Esports on your phone and get match reminders, results and weekly coach report alerts.',
  alternates: { canonical: '/app' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
