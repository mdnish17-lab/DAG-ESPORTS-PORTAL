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
    const initial = (
      <div className={`mb-3 flex h-20 w-20 items-center justify-center rounded-full border-2 sm:mb-4 sm:h-24 sm:w-24 ${isStaffCard ? 'border-yellow-500 bg-yellow-900/30' : 'border-accent bg-accent-deep'}`}>
        <span className="text-3xl font-bold text-white">{player.ign ? player.ign.charAt(0).toUpperCase() : '?'}</span>
      </div>
    );
    return (
      <article key={player.id}
        className={`dag-card rounded-xl border bg-[#1e1e1e]/90 backdrop-blur ${expanded ? 'col-span-2 md:col-span-1' : ''} ${
          expanded
            ? isStaffCard ? 'border-yellow-500 shadow-[0_0_25px_rgba(234,179,8,0.2)] ring-2 ring-yellow-500/30' : 'border-accent shadow-[0_0_25px_var(--accent-glow-soft)] ring-2 ring-accent/30'
            : isStaffCard ? 'border-yellow-900/60 hover:border-yellow-600' : 'border-gray-800 hover:border-accent'}`}>
        <button type="button" onClick={() => setExpandedId((prev) => (prev === player.id ? null : player.id))}
          aria-expanded={expanded} aria-controls={`player-details-${player.id}`}
          className="group flex w-full flex-col items-center p-4 text-center sm:p-5">
          <RemoteImage src={player.image_url} alt={player.ign} width={96} height={96}
            className={`mb-3 h-20 w-20 rounded-full border-2 object-cover object-top transition-transform group-hover:scale-105 sm:mb-4 sm:h-24 sm:w-24 ${isStaffCard ? 'border-yellow-500' : 'border-accent'}`}
            fallback={initial} />
          <h3 className="mb-1 break-all text-lg font-bold text-white transition-colors group-hover:text-accent sm:text-xl">{player.ign}</h3>
          <span className={`mb-2 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
            isStaffCard ? 'border-yellow-600/50 bg-yellow-600/20 text-yellow-400' : 'border-accent/40 bg-accent/10 text-accent'}`}>
            {isStaffCard ? '★ ' : ''}{player.role}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider ${expanded ? (isStaffCard ? 'text-yellow-400' : 'text-accent') : 'text-gray-500'}`}>
            {expanded ? '▲ ' + t('roster.hide') : '▼ ' + t('roster.show')}
          </span>
        </button>

        {expanded && (
          <div id={`player-details-${player.id}`} className="mx-4 flex animate-fadeIn flex-col gap-2 border-t border-gray-800 pb-5 pt-4 text-sm sm:mx-5">
            <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">{t('roster.fullName')}</span><span className="text-right text-white">{player.full_name || '—'}</span></div>
            <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">{t('roster.age')}</span><span className="text-right text-white">{player.age != null ? t('roster.ageValue', { n: player.age }) : '—'}</span></div>
            <div className="flex justify-between gap-4"><span className="font-semibold text-gray-400">{t('roster.location')}</span><span className="text-right text-white">{player.stay || '—'}</span></div>
            <div className="mt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{t('roster.achievements')}</span>
              {player.achievements ? (
                <ul className="mt-1 list-inside list-disc space-y-1 text-xs text-gray-200">
                  {player.achievements.split('\n').filter((a) => a.trim()).map((a, i) => (<li key={i}>{a.trim()}</li>))}
                </ul>
              ) : (
                <p className="mt-1 text-xs italic text-gray-500">{t('roster.noAchievements')}</p>
              )}
            </div>
            {!isStaffCard && (
              <Link href={playerPath(player.id, player.ign)}
                className="mt-3 flex min-h-11 items-center justify-center rounded-lg border border-accent/50 bg-accent/10 text-xs font-black uppercase tracking-widest text-accent hover:bg-accent/20">
                {t('roster.profile')} →
              </Link>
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
          <section className="mt-2 w-full">
            <h2 className="mb-1 text-xl font-bold uppercase tracking-widest text-gray-200 sm:text-2xl">{t('roster.active', { n: players.length })}</h2>
            <p className="mb-5 border-b border-gray-800 pb-3 text-xs text-gray-500">{t('roster.hint')}</p>
            {players.length === 0 ? (
              <p className="py-10 text-center italic text-gray-500">{t('roster.empty', { team: activeTeam })}</p>
            ) : (
              <div className="dag-stagger grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">{players.map(renderCard)}</div>
            )}
          </section>

          {staff.length > 0 && (
            <section className="mt-12 w-full">
              <h2 className="mb-1 text-xl font-bold uppercase tracking-widest text-yellow-400 sm:text-2xl">★ {t('roster.staff', { n: staff.length })}</h2>
              <p className="mb-5 border-b border-yellow-900/50 pb-3 text-xs text-gray-500">{t('roster.staffHint')}</p>
              <div className="dag-stagger grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">{staff.map(renderCard)}</div>
            </section>
          )}
        </>
      )}
    </TeamPageShell>
  );
}
