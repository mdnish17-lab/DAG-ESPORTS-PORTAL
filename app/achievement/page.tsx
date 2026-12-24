"use client";

import { useEffect, useState } from 'react';
import TeamPageShell from '../../lib/TeamPageShell';
import RemoteImage from '../../lib/RemoteImage';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { CardGridSkeleton, LoadError } from '../../lib/PageStates';
import { useT } from '../../lib/i18n';
import Image from 'next/image';
import { getTeamTheme } from '../../lib/teamTheme';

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
      <section className="tp-hof">
        <h2 className="tp-hoft">🏆 {t('ach.hof')}</h2>
        {!loading && !loadError && achievements.length > 0 && (
          <div className="tp-tiles three">
            <div className="tp-tile gold"><p>{t('ach.trophies')}</p><b>{achievements.length}</b></div>
            <div className="tp-tile gold"><p>{t('ach.titles')}</p><b>{champions}</b></div>
            <div className="tp-tile gold"><p>{t('ach.latest')}</p><b className="sm">{formatDate(achievements[0].date)}</b></div>
          </div>
        )}
      </section>

      {loading ? (
        <CardGridSkeleton count={3} label={t('state.loading')} />
      ) : loadError ? (
        <LoadError what={t('section.achievement')} detail={loadError} onRetry={() => setReloadKey((n) => n + 1)} />
      ) : achievements.length === 0 ? (
        <div className="tp-empty" style={{ marginTop: 14 }}>
          <Image src={getTeamTheme(activeTeam).logo} alt="" width={104} height={104} />
          <div><b>{t('ach.empty', { team: activeTeam })}</b><span>Trophies and titles appear here once they are won.</span></div>
        </div>
      ) : (
        <div className="tp-achg">
          {achievements.map((ach) => (
            <article key={ach.id} className="tp-ac">
              <div className="tp-acph">
                <RemoteImage src={ach.image_url} alt={`${ach.placement} — ${ach.tournament || 'tournament'}`} width={480} height={300}
                  fallback={<span className="tro" aria-hidden="true">🏆</span>} />
              </div>
              <div className="tp-acb">
                <span className="tp-when">{formatDate(ach.date)}</span>
                <b>{ach.placement}</b>
                <p>{ach.tournament || ach.venue || '—'}</p>
                {ach.tournament && ach.venue && <small>📍 {ach.venue}</small>}
              </div>
            </article>
          ))}
        </div>
      )}
    </TeamPageShell>
  );
}
