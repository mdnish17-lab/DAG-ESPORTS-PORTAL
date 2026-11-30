import type { MetadataRoute } from 'next';

/** Lets phones install the site as an app ("Add to Home Screen"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'DAG Esports',
    short_name: 'DAG Esports',
    description: 'DAG Esports (De Ant Gaming): seven MLBB teams, match results, rosters, player evaluations and alerts.',
    start_url: '/?source=app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#090808',
    theme_color: '#090808',
    categories: ['sports', 'entertainment'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Team Performance', url: '/team-performance', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Player Evaluation', url: '/evaluation', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Alerts', url: '/app', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
