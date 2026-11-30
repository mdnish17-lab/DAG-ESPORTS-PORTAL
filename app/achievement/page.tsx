"use client";

import { useEffect, useState } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { CardGridSkeleton, LoadError } from '../../lib/PageStates';
import { useT } from '../../lib/i18n';

const CURRENT = '/achievement';

type Achievement = { id: number; team: string; date: string; placement: string; tournament: string | null; venue: string | null; image_url: string | null };

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString + 'T12:00:00Z');
  return isNaN(date.getTime()) ? dateString : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

export default function AchievementsPage() {
  const t = useT();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!teamReady) return;
    let cancelled = false;
    async function fetchAchievements() {
      setLoading(true);
      setLoadError('');
      const { data, error } = await supabase
        .from('team_achievements').select('id,team,date,placement,tournament,venue,image_url')
        .eq('team', activeTeam).order('date', { ascending: false });
      if (cancelled) return;
      if (error) setLoadError(error.message);
      setAchievements((data || []) as Achievement[]);
      setLoading(false);
    }
    void fetchAchievements();
    return () => { cancelled = true; };
  }, [activeTeam, teamReady, reloadKey]);

  const champions = achievements.filter((a) => {
    const p = (a.placement || '').toLowerCase();
    return p.includes('champion') && !p.includes('runner');
  }).length;

  return (
    <TeamPageShell team={activeTeam} onTeamChange={setActiveTeam} section={t('section.achievement')} current={CURRENT}>
      <section className="w-full">
        <h2 className="mb-6 bg-gradient-to-r from-yellow-400 via-accent to-yellow-400 bg-clip-text text-center text-2xl font-black uppercase tracking-[0.15em] text-transparent drop-shadow-lg sm:text-3xl sm:tracking-[0.25em] md:text-4xl">
          🏆 {t('ach.hof')} 🏆
        </h2>

        {!loading && !loadError && achievements.length > 0 && (
          <div className="dag-stagger mx-auto mb-8 grid max-w-xl grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl border border-yellow-900/40 bg-[#1a1a1a]/80 p-3 text-center sm:p-4">
              <p className="text-2xl font-black text-yellow-400 sm:text-3xl">{achievements.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('ach.trophies')}</p>
            </div>
            <div className="rounded-xl border border-yellow-900/40 bg-[#1a1a1a]/80 p-3 text-center sm:p-4">
              <p className="text-2xl font-black text-yellow-400 sm:text-3xl">{champions}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('ach.titles')}</p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-yellow-900/40 bg-[#1a1a1a]/80 p-3 text-center sm:p-4">
              <p className="text-xs font-black leading-6 text-yellow-400 sm:text-sm sm:leading-9">{formatDate(achievements[0].date)}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{t('ach.latest')}</p>
            </div>
          </div>
        )}

        {loading ? (
          <CardGridSkeleton count={3} label={t('state.loading')} />
        ) : loadError ? (
          <LoadError what={t('section.achievement')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
        ) : achievements.length === 0 ? (
          <p className="py-16 text-center italic text-gray-500">{t('ach.empty', { team: activeTeam })}</p>
        ) : (
          <div className="dag-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {achievements.map((ach) => (
              <article key={ach.id}
                className="group overflow-hidden rounded-2xl border border-yellow-900/40 bg-[#1a1a1a]/90 shadow-2xl backdrop-blur transition-all hover:-translate-y-1.5 hover:border-yellow-500/60 hover:shadow-[0_0_30px_rgba(234,179,8,0.2)]">
                <div className="relative h-44 overflow-hidden bg-black sm:h-48">
                  <RemoteImage src={ach.image_url} alt={`${ach.placement} — ${ach.tournament || 'tournament'}`} width={480} height={192}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    fallback={<div className="flex h-full items-center justify-center bg-gradient-to-br from-accent-deep to-[#121212]"><span className="text-6xl">🏆</span></div>} />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1a1a1a] via-transparent to-transparent" />
                </div>
                <div className="p-5">
                  <span className="rounded-full border border-yellow-700/40 bg-yellow-900/30 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-yellow-500">
                    {formatDate(ach.date)}
                  </span>
                  <h3 className="mb-1 mt-3 text-xl font-black uppercase text-white drop-shadow">{ach.placement}</h3>
                  <p className="text-sm font-semibold text-gray-300">{ach.tournament || ach.venue || '—'}</p>
                  {ach.tournament && ach.venue && <p className="mt-1 text-xs text-gray-500">📍 {ach.venue}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </TeamPageShell>
  );
}
