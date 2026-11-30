'use client';

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_TEAM, isDagTeam } from './teamTheme';

const STORAGE_KEY = 'dag-active-team';

function readStoredTeam(): string | null {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function storeTeam(team: string) {
  try { localStorage.setItem(STORAGE_KEY, team); } catch { /* private mode: keep in memory only */ }
}

/**
 * Selected team for the public team pages.
 * Priority: ?team= in the link (so team pages can be shared) → last team chosen
 * on this device → DAG Ladies. Choosing a team updates both, without a reload.
 */
export function useActiveTeam(options: { syncUrl?: boolean } = {}) {
  const { syncUrl = true } = options;
  const [team, setTeamState] = useState<string>(DEFAULT_TEAM);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('team');
    const chosen = fromUrl && isDagTeam(fromUrl) ? fromUrl : readStoredTeam();
    if (chosen && isDagTeam(chosen)) {
      setTeamState(chosen);
      storeTeam(chosen);
    }
    setReady(true);
  }, []);

  const setTeam = useCallback((next: string) => {
    if (!isDagTeam(next)) return;
    setTeamState(next);
    storeTeam(next);
    if (syncUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('team', next);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [syncUrl]);

  return { team, setTeam, ready } as const;
}

export { teamHref } from './site';
