import Link from 'next/link';
import { themeStyle, TEAM_DIVISIONS, TEAMS as HERO_TEAMS, getTeamTheme } from '../lib/teamTheme';
import DagHomeNavigation from '../lib/DagHomeNavigation';
import RemoteImage from '../lib/RemoteImage';
import TeamLogo from '../lib/TeamLogo';
import HeroEffects from '../lib/HeroEffects';
import PlayerOfMonthSection from '../lib/PlayerOfMonthSection';
import { createPublicClient } from '../lib/supabase-public';
import { teamHref } from '../lib/site';
import { T, type TKey } from '../lib/i18n';
import { DISCORD_PATH, WHATSAPP_COMMUNITY } from '../lib/community';
import './home.css';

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
  intro_body: 'De Ant Gaming unites eight teams across the Men and Ladies Divisions. Discover our players, matches, growth and achievements.',
  ladies_intro: 'Meet DAG Ladies and follow their esports journey.',
  montrix_intro: 'Meet DAG Montrix and follow their esports journey.',
  owner_name: '', owner_title: 'Founder & Owner', owner_bio: '', owner_photo_url: '',
};
const fallbackIntros: Record<string, string> = {
  'DAG Esports': 'Discover DAG Esports in the Men Division.',
  'DAG Inferyx': 'Discover DAG Inferyx in the Men Division.',
  'DAG Ascend': 'Discover DAG Ascend in the Men Division.',
  'DAG Junior': 'Discover DAG Junior in the Men Division.',
  'DAG Bornexy': 'Discover DAG Bornexy in the Men Division.',
  'DAG Valkyrie': 'Discover DAG Valkyrie in the Ladies Division.',
};
const displayDate = (value: string) => {
  const d = new Date(value + 'T12:00:00Z');
  return isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Medal for a placement: champion gold, runner-up silver, third bronze. */
function medalOf(placement: string) {
  const p = (placement || '').toLowerCase();
  if (p.includes('runner') || p.includes('2nd') || p.includes('second')) return { icon: '🥈', cls: 'silver' };
  if (p.includes('3rd') || p.includes('third')) return { icon: '🥉', cls: 'bronze' };
  if (p.includes('champion') || p.includes('1st') || p.includes('winner')) return { icon: '🥇', cls: '' };
  return { icon: '🏆', cls: '' };
}

async function loadHome() {
  const supabase = createPublicClient();
  const [site, selections, achievements, intros, partners] = await Promise.all([
    supabase.from('dag_site_profile').select('intro_title,intro_body,ladies_intro,montrix_intro,owner_name,owner_title,owner_bio,owner_photo_url').eq('id', 1).maybeSingle(),
    supabase.from('dag_hall_of_fame').select('achievement_id,featured_order').order('featured_order').order('achievement_id'),
    supabase.from('team_achievements').select('id,team,date,placement,tournament,venue,image_url'),
    supabase.from('dag_team_introductions').select('team,intro'),
    supabase.from('dag_partners').select('id,name,category,description,website,logo_url').eq('published',true).order('name'),
  ]);
  const profile: SiteProfile = { ...fallback, ...(site.data || {}) };
  const teamIntros: Record<string, string> = intros.error ? {} : Object.fromEntries((intros.data || []).map(({ team, intro }) => [team, intro]));
  let featured: Achievement[] = [];
  if (!selections.error && !achievements.error) {
    const achievementMap = new Map(((achievements.data || []) as Achievement[]).map((item) => [item.id, item]));
    featured = ((selections.data || []) as Featured[]).map((row) => achievementMap.get(row.achievement_id)).filter((row): row is Achievement => !!row);
  }
  return { profile, teamIntros, featured, partners: partners.data || [] };
}

export default async function DagEsportsHome() {
  const { profile, teamIntros, featured, partners } = await loadHome();
  const year = new Date().getFullYear();
  // Title sponsor: one marked "title" in its category, otherwise the first published sponsor.
  const titleSponsor = partners.find((p) => (p.category || '').toLowerCase().includes('title')) || partners[0] || null;
  const otherSponsors = partners.filter((p) => p !== titleSponsor);

  return (
    <main className="dag-public-home relative min-h-screen overflow-x-clip bg-[#090808] text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(ellipse_at_top,rgba(235,49,41,0.23),transparent_63%)]" />
      <div className="relative z-10 mx-auto max-w-7xl px-3 pb-8 pt-4 sm:px-6 sm:pt-10 md:pb-24 md:pt-16">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:gap-3"><Link href="/" className="flex min-w-0 items-center gap-2 text-sm font-black tracking-wide sm:gap-3 sm:text-base"><TeamLogo team="DAG Esports" size={42} priority/> DE ANT GAMING</Link><div className="flex min-w-0 flex-wrap gap-2 text-xs font-bold"><Link href="#dag-partners" className="rounded-lg border border-white/15 px-3 py-3">Sponsors</Link><Link href="/join" className="rounded-lg bg-red-700 px-4 py-3">Join DAG</Link></div></header>
        <HeroEffects />
        <section id="dag-hero" aria-labelledby="dag-title" className="dag-hero relative isolate overflow-hidden rounded-3xl border p-4 sm:p-10 lg:p-16">
          <div aria-hidden="true" className="dag-hero-wash pointer-events-none absolute inset-0 -z-10" />
          <div aria-hidden="true" className="dag-hero-stripes pointer-events-none absolute inset-0 -z-10 opacity-30" />
          <span aria-hidden="true" className="dag-hero-slash" />
          <div className="grid min-w-0 items-center gap-5 sm:gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="text-xs font-black uppercase tracking-[.32em] text-amber-300">DAG Esports / Malaysia</p>
              <h1 id="dag-title" aria-label="Built to compete. United to win." className="mt-4 text-[clamp(1.9rem,8.5vw,2.5rem)] font-black uppercase leading-[1.02] tracking-tight sm:mt-5 sm:text-6xl lg:text-7xl"><span data-type-line="1" aria-hidden="true">Built to compete.</span><br/><span data-type-line="2" aria-hidden="true" className="dag-hero-line2">United to win.</span></h1>
              <p className="dag-hero-rise mt-5 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">Eight teams. Two divisions. One organization. Explore our Mobile Legends teams, celebrate their progress and be part of the next generation.</p>
              <div className="dag-hero-rise dag-hero-rise-2 mt-5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:mt-7 sm:flex sm:flex-wrap sm:gap-3"><Link href="#dag-teams" className="rounded-xl bg-red-700 px-4 py-3 text-center font-bold sm:px-5">Explore teams →</Link><Link href="/join" className="rounded-xl border border-amber-400/40 px-4 py-3 text-center font-bold text-amber-200 sm:px-5">Apply to join</Link></div>
            </div>
            <div className="flex flex-col items-center">
              <div className="dag-hero-logo relative rounded-full border bg-black/40 p-3"><span aria-hidden="true" className="dag-hero-rays" /><span aria-hidden="true" className="dag-hero-ring" /><span aria-hidden="true" className="dag-hero-ring dag-hero-ring-2" />
                <div className="dag-hero-stack relative size-32 min-[380px]:size-40 sm:size-56 lg:size-72">
                  {HERO_TEAMS.map((t, i) => <span key={t} data-hero-logo={i} aria-hidden={i === 0 ? undefined : true} className={'dag-hero-swap' + (i === 0 ? ' is-on' : '')}><TeamLogo team={t} size={300} fluid priority={i === 0} className="h-full w-full ring-0" alt={i === 0 ? 'DAG Esports official logo' : ''}/></span>)}
                </div>
                <span aria-hidden="true" className="dag-hero-shock" /><span aria-hidden="true" className="dag-hero-flash" />
              </div>
              <p className="dag-hero-team mt-6 text-center" aria-live="polite"><span data-hero-division className="dag-hero-division">Men Division</span><span data-hero-name className="block text-xl font-black uppercase tracking-wider sm:text-3xl">DAG Esports</span></p>
              <div className="dag-hero-rail mt-4" role="group" aria-label="Show a team">{HERO_TEAMS.map((t, i) => <button key={t} type="button" data-hero-pick={i} aria-label={t} aria-current={i === 0} style={{ ['--c' as string]: getTeamTheme(t).accent }}><TeamLogo team={t} size={44} alt="" className="h-full w-full ring-0" /><i aria-hidden="true"><s /></i></button>)}</div>
            </div>
          </div>
        </section>
        <DagHomeNavigation />

        <section id="dag-teams" className="mt-16 scroll-mt-24">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-red-400"><T k="home.divisions" /></p>
            <h2 className="mt-2 text-3xl font-black uppercase sm:text-4xl"><T k="nav.teamList" /></h2>
            <p className="mt-3 text-sm text-gray-400"><T k="home.teamListIntro" /></p>
          </div>
          <div className="mt-8 space-y-11">
            {Object.entries(TEAM_DIVISIONS).map(([division, names]) => (
              <div key={division} className="rounded-3xl border border-white/10 bg-[#140f0f]/85 p-3 sm:p-6">
                <div className="mb-5 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                  <span className="h-7 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
                  <h3 className="min-w-0 text-lg font-black uppercase tracking-wide text-white sm:text-2xl"><T k={`division.${division}` as TKey} /></h3>
                  <span className="ml-auto rounded-full border border-white/15 px-3 py-1 text-xs text-gray-400"><T k="home.teams" vars={{ n: names.length }} /></span>
                </div>
                <div className="dag-reveal grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
                  {names.map((team) => {
                    const intro = team === 'DAG Ladies' ? profile.ladies_intro
                      : team === 'DAG Montrix' ? profile.montrix_intro
                      : teamIntros[team] || fallbackIntros[team] || 'Explore this DAG Esports team.';
                    return (
                      <Link key={team} href={teamHref('/team-performance', team)}
                        style={themeStyle(team)}
                        className="dag-card dag-press dag-team-card group flex min-w-0 min-h-52 sm:min-h-72 flex-col items-center rounded-2xl border border-accent/45 bg-gradient-to-b from-accent-deep/65 to-[#0b0a0f] px-2 py-4 sm:px-4 sm:py-6 text-center hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                        <span className="block transition-transform duration-500 ease-out group-hover:rotate-[-4deg] group-hover:scale-105">
                          <TeamLogo team={team} size={128} fluid className="h-16 w-16 min-[380px]:h-20 min-[380px]:w-20 sm:h-32 sm:w-32" alt={team + ' team logo'} />
                        </span>
                        <h4 className="mt-3 max-w-full break-words text-xs font-black uppercase tracking-wide text-white min-[380px]:text-sm sm:mt-5 sm:text-lg">{team}</h4>
                        <p className="mt-2 hidden line-clamp-3 max-w-xs whitespace-pre-line text-xs leading-5 text-gray-300 sm:block">{intro}</p>
                        <span className="mt-auto pt-4 text-[10px] font-black uppercase tracking-wide sm:pt-5 sm:text-[11px] sm:tracking-widest text-accent group-hover:text-white"><T k="home.exploreTeam" /> →</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <PlayerOfMonthSection />



        {featured.length > 0 && (
        <section id="dag-hall-of-fame" className="dag-reveal mt-16 scroll-mt-24">
          <div className="hm-hall">
            <div className="hm-sh" style={{ ['--hm-c' as string]: '#ffc94a' }}><p><T k="home.legacy" /></p><h2>🏆 DAG <T k="nav.hallOfFame" /></h2></div>
            <p className="hm-lead"><T k="home.hofIntro" /></p>
            <div className="hm-hofs">
              {featured.map((achievement) => {
                const tier = medalOf(achievement.placement);
                return (
                  <article key={achievement.id} className={`hm-hof ${tier.cls}`}>
                    <div className="hm-hph">
                      <RemoteImage src={achievement.image_url} alt={achievement.tournament + ' achievement photo'} width={500} height={320}
                        fallback={null} />
                      <span className="hm-hmed" aria-hidden="true">{tier.icon}</span>
                      {getTeamTheme(achievement.team) && <span className="hm-hteam"><TeamLogo team={achievement.team} size={52} alt={achievement.team + ' logo'} className="h-full w-full ring-0" /></span>}
                    </div>
                    <div className="hm-hb">
                      <span className="hm-hpl">{achievement.placement}</span>
                      <h3>{achievement.tournament}</h3>
                      <p>{achievement.team} · {displayDate(achievement.date)}</p>
                      {achievement.venue && <small>📍 {achievement.venue}</small>}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        )}

        <section id="dag-partners" aria-labelledby="partners-title" className="dag-reveal mt-16 scroll-mt-24">
          <div className="hm-spon">
            <div className="hm-sh" style={{ ['--hm-c' as string]: '#ffc94a' }}><p>Proudly supported by</p><h2 id="partners-title">🤝 Our sponsors</h2></div>
            <p className="hm-lead">Big thanks to the brands backing DE ANT GAMING. Every scrim, jersey and tournament entry is powered by you.</p>
            {titleSponsor && (
              <div className="hm-sfeat">
                <div className={`hm-slogo big${titleSponsor.logo_url ? ' has' : ''}`}>
                  {titleSponsor.logo_url ? <RemoteImage src={titleSponsor.logo_url} alt={titleSponsor.name + ' logo'} width={110} height={110} fallback={<>LOGO</>} /> : <>LOGO</>}
                </div>
                <div>
                  <span className="hm-stier">★ {titleSponsor.category || 'Title sponsor'}</span>
                  <b>{titleSponsor.name}</b>
                  {titleSponsor.description && <p>{titleSponsor.description}</p>}
                  {titleSponsor.website?.startsWith('https://') && <a href={titleSponsor.website} target="_blank" rel="noopener noreferrer" className="hm-slink">Visit sponsor →</a>}
                </div>
              </div>
            )}
            <div className="hm-sgrid">
              {otherSponsors.map((p) => {
                const inner = (<>
                  <div className={`hm-slogo${p.logo_url ? ' has' : ''}`}>{p.logo_url ? <RemoteImage src={p.logo_url} alt={p.name + ' logo'} width={64} height={64} fallback={<>LOGO</>} /> : <>LOGO</>}</div>
                  <b>{p.name}</b><small>{p.category || 'Official partner'}</small>
                </>);
                return p.website?.startsWith('https://')
                  ? <a key={p.id} className="hm-scard" href={p.website} target="_blank" rel="noopener noreferrer">{inner}</a>
                  : <div key={p.id} className="hm-scard">{inner}</div>;
              })}
              <a className="hm-scard open" href="#dag-community">
                <div className="hm-slogo">＋</div><b>Your brand here</b><small>Become a sponsor</small>
              </a>
            </div>
          </div>
        </section>

        <section id="dag-community" aria-labelledby="community-title" className="dag-reveal mt-16 scroll-mt-24">
          <div className="hm-comm">
            <div className="hm-sh" style={{ ['--hm-c' as string]: '#ff8a5c' }}><p>DAG family</p><h2 id="community-title">Join our community</h2></div>
            <p className="hm-lead">Scrims, tryout news, match day hype and announcements. Hang out with DAG players, coaches and fans.</p>
            <div className="hm-ccards">
              <a className="hm-cc dc" href={DISCORD_PATH} target="_blank" rel="noopener noreferrer"><img src="/community/discord.png" alt="" width={54} height={54} /><span><b>Discord server</b><small>Voice chat, scrim calls and team channels</small></span><em>Join →</em></a>
              <a className="hm-cc wa" href={WHATSAPP_COMMUNITY} target="_blank" rel="noopener noreferrer"><img src="/community/whatsapp.png" alt="" width={54} height={54} /><span><b>WhatsApp community</b><small>Announcements and quick updates</small></span><em>Join →</em></a>
            </div>
          </div>
        </section>

        <section id="about-owner" className="dag-reveal mt-12 scroll-mt-24 rounded-3xl border border-gray-800 bg-[#171313]/90 p-5 sm:p-8">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-red-400">About DAG</p>
          <h2 className="mt-2 text-2xl font-black uppercase sm:text-3xl">{profile.intro_title}</h2>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-gray-300">{profile.intro_body}</p>
          <p className="mt-10 border-t border-white/10 pt-8 text-xs font-black uppercase tracking-[0.25em] text-red-400"><T k="home.leadership" /></p>
          <h2 className="mt-2 text-2xl font-black uppercase sm:text-3xl"><T k="nav.meetOwner" /></h2>
          <div className="mt-6 flex flex-col items-center gap-6 md:flex-row md:items-start">
            <div className="flex w-full max-w-[280px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-red-500/30 bg-[#0e0a0a] sm:max-w-[340px]">
              <RemoteImage src={profile.owner_photo_url} width={640} height={800}
                alt={profile.owner_name ? profile.owner_name + ' — DAG Esports owner' : 'DAG Esports owner'}
                className="block h-auto max-h-[520px] w-full object-contain object-top" sizes="(max-width: 640px) 280px, 340px"
                fallback={<span className="text-center text-5xl text-red-300/65" aria-label="Owner portrait pending">✦</span>} />
            </div>
            <div className="min-w-0 flex-1 text-center md:text-left">
              <h3 className="text-2xl font-black text-white">{profile.owner_name || <T k="home.ownerSoon" />}</h3>
              <p className="mt-1 text-sm font-bold uppercase tracking-wider text-red-300">{profile.owner_title}</p>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-300">{profile.owner_bio || <T k="home.ownerBioEmpty" />}</p>
            </div>
          </div>
        </section>

        <section className="mt-12 rounded-3xl border border-red-500/20 bg-[#191212] p-6 text-center sm:p-10"><h2 className="text-2xl font-black">Ready to compete?</h2><p className="mt-3 text-sm text-gray-300">Submit your player application and tell us what you bring to the team.</p><Link href="/join" className="mt-5 inline-block rounded-xl bg-red-700 px-4 py-3 text-sm font-bold">Apply now →</Link></section>

        <footer className="mt-16 border-t border-gray-800 pt-7 text-center text-xs text-gray-500">
          <p>© {year} DAG Esports · De Ant Gaming</p>
          <Link href="/management" className="mt-3 inline-block text-red-300 hover:underline"><T k="home.managementAccess" /></Link>
        </footer>
      </div>
    </main>
  );
}
