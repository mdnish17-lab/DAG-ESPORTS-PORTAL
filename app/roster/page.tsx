"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { isStaffRole } from '../../lib/playerSummary';
import { playerPath } from '../../lib/site';
import { CardGridSkeleton, LoadError } from '../../lib/PageStates';
import { useT } from '../../lib/i18n';
import Image from 'next/image';
import { getTeamTheme } from '../../lib/teamTheme';

const CURRENT = '/roster';

type RosterMember = {
  id: number; team: string; ign: string; role: string; image_url: string | null;
  achievements: string | null; full_name: string | null; stay: string | null; age: number | null;
};

export default function RosterPage() {
  const t = useT();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam();
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    if (!teamReady) return;
    let cancelled = false;
    async function fetchRoster() {
      setLoading(true);
      setLoadError('');
      const { data, error } = await supabase.from('public_player_profiles')
        .select('id,team,ign,role,image_url,achievements,full_name,stay,age').eq('team', activeTeam).order('id');
      if (cancelled) return;
      if (error) setLoadError(error.message);
      setRoster((data || []) as RosterMember[]);
      setExpandedId(null);
      setLoading(false);
    }
    void fetchRoster();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  const players = roster.filter((p) => !isStaffRole(p.role));
  const staff = roster.filter((p) => isStaffRole(p.role));

  const renderCard = (player: RosterMember) => {
    const expanded = expandedId === player.id;
    const isStaffCard = isStaffRole(player.role);
    const initial = <span>{player.ign ? player.ign.charAt(0).toUpperCase() : '?'}</span>;
    return (
      <article key={player.id} className={`tp-p${isStaffCard ? ' staff' : ''}${expanded ? ' open' : ''}`}>
        <button type="button" className="tp-pbtn" onClick={() => setExpandedId((prev) => (prev === player.id ? null : player.id))}
          aria-expanded={expanded} aria-controls={`player-details-${player.id}`}>
          <span className="tp-av">
            {initial}
            {player.image_url && <RemoteImage src={player.image_url} alt={player.ign} width={144} height={144} fallback={null} />}
          </span>
          <span className="nm">{player.ign}</span>
          <span className="tp-role">{isStaffCard ? '★ ' : ''}{player.role}</span>
          <span className="tp-more">{expanded ? '▲ ' + t('roster.hide') : '▼ ' + t('roster.show')}</span>
        </button>

        {expanded && (
          <div id={`player-details-${player.id}`} className="tp-pd">
            <div><span>{t('roster.fullName')}</span><b>{player.full_name || '—'}</b></div>
            <div><span>{t('roster.age')}</span><b>{player.age != null ? t('roster.ageValue', { n: player.age }) : '—'}</b></div>
            <div><span>{t('roster.location')}</span><b>{player.stay || '—'}</b></div>
            <div className="pa">
              <span>{t('roster.achievements')}</span>
              {player.achievements ? (
                <ul>{player.achievements.split('\n').filter((a) => a.trim()).map((a, i) => (<li key={i}>{a.trim()}</li>))}</ul>
              ) : <p className="m-0 mt-1 text-xs italic text-gray-500">{t('roster.noAchievements')}</p>}
            </div>
            {!isStaffCard && (
              <Link href={playerPath(player.id, player.ign)} className="tp-pfull">{t('roster.profile')} →</Link>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.roster')} current={CURRENT}>
      {loading ? (
        <CardGridSkeleton count={6} label={t('state.loading')} />
      ) : loadError ? (
        <LoadError what={t('section.roster')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
      ) : (
        <>
          <div className="tp-h" style={{ marginTop: 4 }}>{t('roster.active', { n: players.length })}</div>
          <p className="tp-hint">{t('roster.hint')}</p>
          {players.length === 0 ? (
            <div className="tp-empty">
              <Image src={getTeamTheme(activeTeam).logo} alt="" width={104} height={104} />
              <div><b>{t('roster.empty', { team: activeTeam })}</b><span>Players appear here once they join the roster.</span></div>
            </div>
          ) : (
            <div className="tp-roster">{players.map(renderCard)}</div>
          )}

          {staff.length > 0 && (
            <>
              <div className="tp-h gold">★ {t('roster.staff', { n: staff.length })}</div>
              <p className="tp-hint">{t('roster.staffHint')}</p>
              <div className="tp-roster">{staff.map(renderCard)}</div>
            </>
          )}
        </>
      )}
    </TeamPageShell>
  );
}
