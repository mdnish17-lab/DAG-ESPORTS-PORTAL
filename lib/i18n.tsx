/**
 * All public-site wording in one place. (A Bahasa Melayu option existed briefly
 * and was removed; keeping the text here makes it easy to edit or to add a
 * language again later.)
 *
 * No 'use client' and no React hooks: works in server and client components,
 * so pages render their final text on the server.
 */

const en = {
  // navigation
  'nav.home': 'DAG Home',
  'nav.performance': 'Performance',
  'nav.roster': 'Roster',
  'nav.achievement': 'Achievement',
  'nav.evaluation': 'Evaluation',
  'nav.stats': 'Stats',
  'nav.management': 'Management',
  'nav.meetOwner': 'Meet the Owner',
  'nav.teamList': 'Team List',
  'nav.hallOfFame': 'Hall of Fame',
  'nav.planner': 'Planner',
  'nav.playerOfMonth': 'Player of the Month',
  'lang.label': 'Language',
  // team pages
  'team.viewing': 'Viewing team',
  'team.org': 'De Ant Gaming',
  'section.performance': 'Team Performance',
  'section.roster': 'Roster',
  'section.achievement': 'Achievement',
  'section.evaluation': 'Evaluation',
  'section.stats': 'Opponents & Drafts',
  // states
  'state.loading': 'Loading',
  'state.errorTitle': 'We couldn’t load {what}.',
  'state.errorHint': 'Check your connection and try again.',
  'state.retry': 'Try again',
  // home
  'home.tagline': 'De Ant Gaming',
  'home.sevenTeams': 'Seven Teams',
  'home.oneOrg': 'One Organization',
  'home.leadership': 'Meet the leadership',
  'home.ownerSoon': 'Owner profile coming soon',
  'home.ownerBioEmpty': 'The owner’s introduction and biography can be published from Management → Admin.',
  'home.divisions': 'Explore our divisions',
  'home.teamListIntro': 'Explore seven teams across our Men and Ladies Divisions. Select a team for performance, roster, achievements and evaluations.',
  'home.teams': '{n} Teams',
  'home.exploreTeam': 'Explore Team',
  'home.legacy': 'Our Legacy',
  'home.hofIntro': 'Honoring standout achievements from all seven DAG Esports teams.',
  'home.hofEmpty': 'Featured achievements will appear here when selected by the organization owner.',
  'home.managementAccess': 'Management access',
  'division.Men Division': 'Men Division',
  'division.Ladies Division': 'Ladies Division',
  // player of the month
  'potm.title': 'Player of the Month',
  'potm.soFar': 'so far',
  'potm.subtitle': 'Highest overall evaluation across all seven teams, from coach ratings and attendance.',
  'potm.ratedMatches': 'rated matches',
  'potm.attendance': 'attendance',
  'potm.viewProfile': 'View profile',
  'potm.teamBest': 'Best in each team',
  'potm.rule': 'Calculated automatically: 70% coach rating + 30% attendance, minimum 2 fully rated matches.',
  // roster
  'roster.active': 'Active Players ({n})',
  'roster.hint': 'Tap a card to view full name, age, general location and player achievements. Sensitive account information remains private.',
  'roster.empty': 'No players for {team} yet.',
  'roster.staff': 'Coaching & Management ({n})',
  'roster.staffHint': 'Team staff. Their attendance is shown on the Evaluation page.',
  'roster.show': 'Show details',
  'roster.hide': 'Hide details',
  'roster.fullName': 'Full Name',
  'roster.age': 'Age',
  'roster.ageValue': '{n} years old',
  'roster.location': 'Location',
  'roster.achievements': 'Achievements',
  'roster.noAchievements': 'No achievements listed.',
  'roster.profile': 'View full profile',
  // achievements
  'ach.hof': 'Hall of Fame',
  'ach.trophies': 'Trophies',
  'ach.titles': 'Titles',
  'ach.latest': 'Latest',
  'ach.empty': 'The legacy of {team} begins here. No achievements listed yet.',
  // performance
  'perf.roster': 'Active Roster',
  'perf.played': 'Matches Played',
  'perf.wins': 'Total Wins',
  'perf.losses': 'Total Losses',
  'perf.winRate': 'Win Rate',
  'perf.form': 'Recent Form',
  'perf.latestFirst': 'Latest first',
  'perf.scheduled': 'Scheduled / Awaiting Result',
  'perf.noScheduled': 'No scheduled matches.',
  'perf.awaiting': 'Awaiting official result',
  'perf.history': 'Match History',
  'perf.noHistory': 'No match history available.',
  'perf.readReview': 'Read Coach Review',
  'perf.hideReview': 'Hide Coach Review',
  'perf.viewShots': 'View Match Screenshots ({n})',
  'perf.hideShots': 'Hide Screenshots ({n})',
  // evaluation
  'eval.title': 'Player Evaluation',
  'eval.hint': 'Select a player to view attendance, ratings, weekly KPI graphs, and match breakdown.',
  'eval.empty': 'No active players found for {team}.',
  'eval.attendance': 'Attendance',
  'eval.matchesPlayed': 'Matches Played',
  'eval.overall': 'Overall Evaluation',
  'eval.notRated': 'Not rated yet',
  'eval.notRatedHint': 'A coach must score all six categories in a completed match.',
  'eval.kda': 'Total K / D / A',
  'eval.reports': 'Weekly Coach Reports',
  'eval.close': 'Close',
  'eval.fullProfile': 'Full player profile',
  'eval.breakdown': 'Match-by-Match Breakdown',
  'eval.staffAttendance': 'Management Attendance',
  // stats
  'stats.period': 'Period',
  'stats.last30': 'Last 30 days',
  'stats.last90': 'Last 90 days',
  'stats.all': 'All time',
  'stats.type': 'Match type',
  'stats.allTypes': 'All types',
  'stats.played': 'Played',
  'stats.record': 'W – L – D',
  'stats.winRate': 'Win rate',
  'stats.h2h': 'Head-to-head',
  'stats.h2hHint': 'Our record against every opponent, most played first.',
  'stats.opponent': 'Opponent',
  'stats.last': 'Last',
  'stats.games': 'Games +/-',
  'stats.noMatches': 'No completed matches in this period.',
  'stats.drafts': 'Draft stats',
  'stats.draftsHint': 'From picks and bans recorded in the Match Log.',
  'stats.noDrafts': 'No drafts recorded yet. Coaches can add picks and bans when logging a match.',
  'stats.ourPicks': 'Our most-picked heroes',
  'stats.ourBans': 'Heroes we ban most',
  'stats.bannedVsUs': 'Most banned against us',
  'stats.pickedVsUs': 'Most picked against us',
  'stats.pickedVsUsHint': 'Win rate = our results when the opponent picked this hero.',
  'stats.hero': 'Hero',
  'stats.times': 'Times',
  'stats.by': 'by',
  // player page
  'player.attendance': 'Attendance',
  'player.matchesPlayed': 'Matches played',
  'player.overall': 'Overall evaluation',
  'player.notRated': 'Not rated yet',
  'player.achievements': 'Player achievements',
  'player.reports': 'Latest coach reports',
  'player.weekOf': 'Week of',
  'player.toImprove': 'To improve:',
  'player.recent': 'Recent matches',
  'player.noMatches': 'No match records yet.',
  'player.absent': 'Absent',
  'player.benched': 'Benched',
  'player.unrated': 'Not rated',
  'player.teamEvals': 'Team evaluations',
  'player.backRoster': 'Back to roster',
  'player.signature': 'Signature hero',
  'player.rosterOf': '{team} roster',
  // 404 / error
  'nf.title': 'Page not found',
  'nf.body': 'This page doesn’t exist or the player has moved teams. Try the home page or pick a team below.',
  'nf.rosters': 'Rosters',
  'err.title': 'Something went wrong',
  'err.body': 'The page couldn’t load. This is usually a brief connection problem — please try again.',
} as const;

export type TKey = keyof typeof en;

export function translate(key: TKey, vars?: Record<string, string | number>): string {
  let text: string = en[key] ?? key;
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value));
  return text;
}

/** const t = useT(); t('nav.roster') — kept as a function so existing pages need no changes. */
export function useT() {
  return translate;
}

/** <T k="potm.title" /> */
export function T({ k, vars }: { k: TKey; vars?: Record<string, string | number> }) {
  return <>{translate(k, vars)}</>;
}
