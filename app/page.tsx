import Image from 'next/image';
import Link from 'next/link';
import { getTeamTheme, themeStyle, TEAM_DIVISIONS } from '../lib/teamTheme';
import DagHomeNavigation from '../lib/DagHomeNavigation';
import RemoteImage from '../lib/RemoteImage';
import PlayerOfMonthSection from '../lib/PlayerOfMonthSection';
import { createPublicClient } from '../lib/supabase-public';
import { teamHref } from '../lib/site';
import { T, type TKey } from '../lib/i18n';

// Rendered on the server and cached; refreshed at most once a minute,
// so visitors get a finished page instead of a "Loading..." flash.
export const revalidate = 60;

type SiteProfile = {
  intro_title: string; intro_body: string;
  ladies_intro: string; montrix_intro: string;
  owner_name: string; owner_title: string; owner_bio: string; owner_photo_url: string;
};
type Achievement = {
  id: number; team: string; date: string; placement: string;
  tournament: string; venue?: string | null; image_url?: string | null;
};
type Featured = { achievement_id: number; featured_order: number };

const fallback: SiteProfile = {
  intro_title: 'Welcome to DAG Esports',
  intro_body: 'De Ant Gaming brings together DAG Ladies and DAG Montrix. Discover the players, matches, growth and achievements behind our organization.',
  ladies_intro: 'Meet DAG Ladies and follow their esports journey.',
  montrix_intro: 'Meet DAG Montrix and follow their esports journey.',
  owner_name: '', owner_title: 'Founder & Owner', owner_bio: '', owner_photo_url: '',
};
const fallbackIntros: Record<string, string> = {
  'DAG Esports': 'Discover DAG Esports in the Men Division.',
  'DAG Inferyx': 'Discover DAG Inferyx in the Men Division.',
  'DAG Ascend': 'Discover DAG Ascend in the Men Division.',
  'DAG Junior': 'Discover DAG Junior in the Men Division.',
  'DAG Valkyrie': 'Discover DAG Valkyrie in the Ladies Division.',
};
const displayDate = (value: string) => {
  const d = new Date(value + 'T12:00:00Z');
  return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

async function loadHome() {
  const supabase = createPublicClient();
  const [site, selections, achievements, intros] = await Promise.all([
    supabase.from('dag_site_profile').select('intro_title,intro_body,ladies_intro,montrix_intro,owner_name,owner_title,owner_bio,owner_photo_url').eq('id', 1).maybeSingle(),
    supabase.from('dag_hall_of_fame').select('achievement_id,featured_order').order('featured_order').order('achievement_id'),
    supabase.from('team_achievements').select('id,team,date,placement,tournament,venue,image_url'),
    supabase.from('dag_team_introductions').select('team,intro'),
  ]);
  const profile: SiteProfile = { ...fallback, ...(site.data || {}) };
  const teamIntros: Record<string, string> = intros.error ? {} : Object.fromEntries((intros.data || []).map(({ team, intro }) => [team, intro]));
  let featured: Achievement[] = [];
  let notice = '';
  if (!selections.error && !achievements.error) {
    const achievementMap = new Map(((achievements.data || []) as Achievement[]).map((item) => [item.id, item]));
    featured = ((selections.data || []) as Featured[]).map((row) => achievementMap.get(row.achievement_id)).filter((row): row is Achievement => !!row);
  } else {
    // Before SQL 13 is installed, the public landing remains usable.
    notice = 'Featured achievements will appear once DAG site setup is complete.';
  }
  return { profile, teamIntros, featured, notice };
}

export default async function DagEsportsHome() {
  const { profile, teamIntros, featured, notice } = await loadHome();
  const year = new Date().getFullYear();

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#090808] text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(ellipse_at_top,rgba(235,49,41,0.23),transparent_63%)]" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10 md:pt-16">
        <section aria-labelledby="dag-title" className="relative overflow-hidden rounded-[2rem] border border-red-500/30 bg-gradient-to-b from-[#291111] via-[#171010] to-[#0e0b0b] px-5 py-10 text-center shadow-[0_28px_100px_rgba(0,0,0,0.4)] sm:px-10 md:py-16">
          <div className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full bg-red-600/10 blur-[95px]" />
          <div className="dag-float relative mx-auto mb-6 flex h-32 w-32 items-center justify-center rounded-full border border-red-300/30 bg-black/30 p-3 shadow-[0_0_60px_rgba(235,63,51,0.20)] sm:h-40 sm:w-40">
            <Image src="/team-logos/dag-esports.webp" alt="DAG Esports official logo" width={180} height={180}
              className="h-full w-full rounded-full object-contain" priority />
          </div>
          <div className="dag-stagger">
          <p className="text-xs font-black uppercase tracking-[0.45em] text-red-300">De Ant Gaming</p>
          <h1 id="dag-title" className="mt-3 text-[2.6rem] leading-none font-black uppercase tracking-tight sm:text-6xl md:text-7xl">DAG <span className="text-red-400">Esports</span></h1>
          <h2 className="mt-5 text-xl font-black text-white sm:text-2xl">{profile.intro_title}</h2>
          <p className="mx-auto mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-gray-300 sm:text-base">{profile.intro_body}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2 text-[11px] font-black uppercase tracking-widest text-gray-400">
            <span className="rounded-full border border-white/15 px-4 py-2"><T k="home.sevenTeams" /></span>
            <span className="rounded-full border border-white/15 px-4 py-2"><T k="home.oneOrg" /></span>
          </div>
          </div>
        </section>

        <DagHomeNavigation />

        <section id="about-owner" className="dag-reveal mt-12 scroll-mt-24 rounded-3xl border border-gray-800 bg-[#171313]/90 p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-red-400"><T k="home.leadership" /></p>
          <h2 className="mt-2 text-2xl font-black uppercase sm:text-3xl"><T k="nav.meetOwner" /></h2>
          <div className="mt-6 flex flex-col items-center gap-6 md:flex-row md:items-start">
            <div className="flex h-48 w-44 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-950/70 to-black/60">
              <RemoteImage src={profile.owner_photo_url} width={200} height={220}
                alt={profile.owner_name ? profile.owner_name + ' — DAG Esports owner' : 'DAG Esports owner'}
                className="h-full w-full object-cover"
                fallback={<span className="text-center text-5xl text-red-300/65" aria-label="Owner portrait pending">✦</span>} />
            </div>
            <div className="min-w-0 flex-1 text-center md:text-left">
              <h3 className="text-2xl font-black text-white">{profile.owner_name || <T k="home.ownerSoon" />}</h3>
              <p className="mt-1 text-sm font-bold uppercase tracking-wider text-red-300">{profile.owner_title}</p>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-300">{profile.owner_bio || <T k="home.ownerBioEmpty" />}</p>
            </div>
          </div>
        </section>

        <section id="dag-teams" className="mt-14 scroll-mt-24">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-red-400"><T k="home.divisions" /></p>
            <h2 className="mt-2 text-3xl font-black uppercase sm:text-4xl"><T k="nav.teamList" /></h2>
            <p className="mt-3 text-sm text-gray-400"><T k="home.teamListIntro" /></p>
          </div>
          <div className="mt-8 space-y-11">
            {Object.entries(TEAM_DIVISIONS).map(([division, names]) => (
              <div key={division} className="rounded-3xl border border-white/10 bg-[#140f0f]/85 p-4 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span className="h-7 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
                  <h3 className="text-xl font-black uppercase tracking-wider text-white sm:text-2xl"><T k={`division.${division}` as TKey} /></h3>
                  <span className="ml-auto rounded-full border border-white/15 px-3 py-1 text-xs text-gray-400"><T k="home.teams" vars={{ n: names.length }} /></span>
                </div>
                <div className="dag-reveal grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {names.map((team) => {
                    const theme = getTeamTheme(team);
                    const intro = team === 'DAG Ladies' ? profile.ladies_intro
                      : team === 'DAG Montrix' ? profile.montrix_intro
                      : teamIntros[team] || fallbackIntros[team] || 'Explore this DAG Esports team.';
                    return (
                      <Link key={team} href={teamHref('/team-performance', team)}
                        style={themeStyle(team)}
                        className="dag-card dag-press group flex min-h-64 sm:min-h-72 flex-col items-center rounded-2xl border border-accent/45 bg-gradient-to-b from-accent-deep/65 to-[#0b0a0f] px-4 py-6 text-center hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                        <div className="flex h-28 w-28 items-center justify-center rounded-full border border-accent/30 bg-black/40 p-2 sm:h-36 sm:w-36">
                          <Image src={theme.logo} width={150} height={150}
                            alt={team + ' team logo'} className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:rotate-[-4deg] group-hover:scale-110" />
                        </div>
                        <h4 className="mt-5 text-lg font-black uppercase tracking-wide text-white">{team}</h4>
                        <p className="mt-2 max-w-xs whitespace-pre-line text-xs leading-5 text-gray-300">{intro}</p>
                        <span className="mt-auto pt-5 text-[11px] font-black uppercase tracking-widest text-accent group-hover:text-white"><T k="home.exploreTeam" /> →</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <PlayerOfMonthSection />

        <section id="dag-hall-of-fame" className="mt-16 scroll-mt-24">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-300"><T k="home.legacy" /></p>
            <h2 className="mt-2 text-3xl font-black uppercase sm:text-4xl">🏆 DAG <T k="nav.hallOfFame" /></h2>
            <p className="mt-3 text-sm text-gray-400"><T k="home.hofIntro" /></p>
          </div>
          {featured.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-amber-700/40 bg-black/25 p-8 text-center text-sm text-gray-400">
                <T k="home.hofEmpty" />
                {notice && <p className="mt-3 text-xs text-gray-500">{notice}</p>}
              </div>
            ) : (
              <div className="dag-reveal mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {featured.map((achievement) => (
                  <article key={achievement.id} className="dag-card overflow-hidden rounded-2xl border border-amber-600/30 bg-[#171317] [--accent-glow:rgba(245,158,11,0.35)]">
                    <RemoteImage src={achievement.image_url} alt={achievement.tournament + ' achievement photo'}
                      width={500} height={240} className="h-44 w-full object-cover" />
                    <div className="p-5">
                      <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">{achievement.placement}</p>
                      <h3 className="mt-2 text-lg font-black">{achievement.tournament}</h3>
                      <p className="mt-2 text-xs text-gray-400">{achievement.team} · {displayDate(achievement.date)}</p>
                      {achievement.venue && <p className="mt-1 text-xs text-gray-500">{achievement.venue}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
        </section>

        <footer className="mt-16 border-t border-gray-800 pt-7 text-center text-xs text-gray-500">
          <p>© {year} DAG Esports · De Ant Gaming</p>
          <Link href="/management" className="mt-3 inline-block text-red-300 hover:underline"><T k="home.managementAccess" /></Link>
        </footer>
      </div>
    </main>
  );
}
