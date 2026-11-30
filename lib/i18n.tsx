'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * English / Bahasa Melayu for the public website. The choice is remembered on
 * the device. Management pages stay in English. Text that the owner or coaches
 * type in (introductions, coach reports) is shown as written.
 */
export type Lang = 'en' | 'ms';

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

const ms: Record<TKey, string> = {
  'nav.home': 'Laman DAG',
  'nav.performance': 'Prestasi',
  'nav.roster': 'Roster',
  'nav.achievement': 'Pencapaian',
  'nav.evaluation': 'Penilaian',
  'nav.stats': 'Statistik',
  'nav.management': 'Pengurusan',
  'nav.meetOwner': 'Kenali Pemilik',
  'nav.teamList': 'Senarai Pasukan',
  'nav.hallOfFame': 'Dewan Kemasyhuran',
  'nav.planner': 'Perancang',
  'nav.playerOfMonth': 'Pemain Terbaik Bulanan',
  'lang.label': 'Bahasa',
  'team.viewing': 'Pasukan dipaparkan',
  'team.org': 'De Ant Gaming',
  'section.performance': 'Prestasi Pasukan',
  'section.roster': 'Roster',
  'section.achievement': 'Pencapaian',
  'section.evaluation': 'Penilaian',
  'section.stats': 'Lawan & Draf',
  'state.loading': 'Memuatkan',
  'state.errorTitle': 'Kami tidak dapat memuatkan {what}.',
  'state.errorHint': 'Semak sambungan internet anda dan cuba lagi.',
  'state.retry': 'Cuba lagi',
  'home.tagline': 'De Ant Gaming',
  'home.sevenTeams': 'Tujuh Pasukan',
  'home.oneOrg': 'Satu Organisasi',
  'home.leadership': 'Kenali kepimpinan kami',
  'home.ownerSoon': 'Profil pemilik akan datang',
  'home.ownerBioEmpty': 'Pengenalan dan biografi pemilik boleh diterbitkan melalui Pengurusan → Admin.',
  'home.divisions': 'Terokai divisyen kami',
  'home.teamListIntro': 'Terokai tujuh pasukan dalam Divisyen Lelaki dan Wanita. Pilih pasukan untuk melihat prestasi, roster, pencapaian dan penilaian.',
  'home.teams': '{n} Pasukan',
  'home.exploreTeam': 'Terokai Pasukan',
  'home.legacy': 'Legasi Kami',
  'home.hofIntro': 'Meraikan pencapaian cemerlang daripada ketujuh-tujuh pasukan DAG Esports.',
  'home.hofEmpty': 'Pencapaian pilihan akan dipaparkan di sini apabila dipilih oleh pemilik organisasi.',
  'home.managementAccess': 'Akses pengurusan',
  'division.Men Division': 'Divisyen Lelaki',
  'division.Ladies Division': 'Divisyen Wanita',
  'potm.title': 'Pemain Terbaik Bulanan',
  'potm.soFar': 'setakat ini',
  'potm.subtitle': 'Penilaian keseluruhan tertinggi daripada tujuh pasukan, berdasarkan rating jurulatih dan kehadiran.',
  'potm.ratedMatches': 'perlawanan dinilai',
  'potm.attendance': 'kehadiran',
  'potm.viewProfile': 'Lihat profil',
  'potm.teamBest': 'Terbaik setiap pasukan',
  'potm.rule': 'Dikira secara automatik: 70% rating jurulatih + 30% kehadiran, sekurang-kurangnya 2 perlawanan dinilai penuh.',
  'roster.active': 'Pemain Aktif ({n})',
  'roster.hint': 'Tekan kad untuk melihat nama penuh, umur, lokasi umum dan pencapaian pemain. Maklumat akaun sensitif kekal peribadi.',
  'roster.empty': 'Belum ada pemain untuk {team}.',
  'roster.staff': 'Jurulatih & Pengurusan ({n})',
  'roster.staffHint': 'Kakitangan pasukan. Kehadiran mereka dipaparkan di halaman Penilaian.',
  'roster.show': 'Tunjuk butiran',
  'roster.hide': 'Sembunyi butiran',
  'roster.fullName': 'Nama Penuh',
  'roster.age': 'Umur',
  'roster.ageValue': '{n} tahun',
  'roster.location': 'Lokasi',
  'roster.achievements': 'Pencapaian',
  'roster.noAchievements': 'Tiada pencapaian disenaraikan.',
  'roster.profile': 'Lihat profil penuh',
  'ach.hof': 'Dewan Kemasyhuran',
  'ach.trophies': 'Trofi',
  'ach.titles': 'Juara',
  'ach.latest': 'Terkini',
  'ach.empty': 'Legasi {team} bermula di sini. Belum ada pencapaian disenaraikan.',
  'perf.roster': 'Roster Aktif',
  'perf.played': 'Perlawanan',
  'perf.wins': 'Jumlah Menang',
  'perf.losses': 'Jumlah Kalah',
  'perf.winRate': 'Kadar Menang',
  'perf.form': 'Prestasi Terkini',
  'perf.latestFirst': 'Terkini dahulu',
  'perf.scheduled': 'Dijadualkan / Menunggu Keputusan',
  'perf.noScheduled': 'Tiada perlawanan dijadualkan.',
  'perf.awaiting': 'Menunggu keputusan rasmi',
  'perf.history': 'Sejarah Perlawanan',
  'perf.noHistory': 'Tiada sejarah perlawanan.',
  'perf.readReview': 'Baca Ulasan Jurulatih',
  'perf.hideReview': 'Sembunyi Ulasan Jurulatih',
  'perf.viewShots': 'Lihat Tangkapan Skrin ({n})',
  'perf.hideShots': 'Sembunyi Tangkapan Skrin ({n})',
  'eval.title': 'Penilaian Pemain',
  'eval.hint': 'Pilih pemain untuk melihat kehadiran, rating, graf KPI mingguan dan pecahan setiap perlawanan.',
  'eval.empty': 'Tiada pemain aktif untuk {team}.',
  'eval.attendance': 'Kehadiran',
  'eval.matchesPlayed': 'Perlawanan Dimainkan',
  'eval.overall': 'Penilaian Keseluruhan',
  'eval.notRated': 'Belum dinilai',
  'eval.notRatedHint': 'Jurulatih perlu memberi markah untuk keenam-enam kategori dalam perlawanan yang selesai.',
  'eval.kda': 'Jumlah K / D / A',
  'eval.reports': 'Laporan Mingguan Jurulatih',
  'eval.close': 'Tutup',
  'eval.fullProfile': 'Profil penuh pemain',
  'eval.breakdown': 'Pecahan Setiap Perlawanan',
  'eval.staffAttendance': 'Kehadiran Pengurusan',
  'stats.period': 'Tempoh',
  'stats.last30': '30 hari lepas',
  'stats.last90': '90 hari lepas',
  'stats.all': 'Sepanjang masa',
  'stats.type': 'Jenis perlawanan',
  'stats.allTypes': 'Semua jenis',
  'stats.played': 'Main',
  'stats.record': 'M – K – S',
  'stats.winRate': 'Kadar menang',
  'stats.h2h': 'Rekod bersemuka',
  'stats.h2hHint': 'Rekod kita menentang setiap lawan, paling kerap dahulu.',
  'stats.opponent': 'Lawan',
  'stats.last': 'Terakhir',
  'stats.games': 'Game +/-',
  'stats.noMatches': 'Tiada perlawanan selesai dalam tempoh ini.',
  'stats.drafts': 'Statistik draf',
  'stats.draftsHint': 'Daripada pick dan ban yang direkodkan dalam Match Log.',
  'stats.noDrafts': 'Belum ada draf direkodkan. Jurulatih boleh menambah pick dan ban semasa merekod perlawanan.',
  'stats.ourPicks': 'Hero paling kerap kita pilih',
  'stats.ourBans': 'Hero paling kerap kita ban',
  'stats.bannedVsUs': 'Paling kerap di-ban terhadap kita',
  'stats.pickedVsUs': 'Paling kerap dipilih lawan',
  'stats.pickedVsUsHint': 'Kadar menang = keputusan kita apabila lawan memilih hero ini.',
  'stats.hero': 'Hero',
  'stats.times': 'Kali',
  'stats.by': 'oleh',
  'player.attendance': 'Kehadiran',
  'player.matchesPlayed': 'Perlawanan dimainkan',
  'player.overall': 'Penilaian keseluruhan',
  'player.notRated': 'Belum dinilai',
  'player.achievements': 'Pencapaian pemain',
  'player.reports': 'Laporan jurulatih terkini',
  'player.weekOf': 'Minggu',
  'player.toImprove': 'Perlu diperbaiki:',
  'player.recent': 'Perlawanan terkini',
  'player.noMatches': 'Belum ada rekod perlawanan.',
  'player.absent': 'Tidak hadir',
  'player.benched': 'Simpanan',
  'player.unrated': 'Tidak dinilai',
  'player.teamEvals': 'Penilaian pasukan',
  'player.backRoster': 'Kembali ke roster',
  'player.signature': 'Hero utama',
  'player.rosterOf': 'Roster {team}',
  'nf.title': 'Halaman tidak dijumpai',
  'nf.body': 'Halaman ini tidak wujud atau pemain telah bertukar pasukan. Cuba halaman utama atau pilih pasukan di bawah.',
  'nf.rosters': 'Roster',
  'err.title': 'Sesuatu tidak kena',
  'err.body': 'Halaman tidak dapat dimuatkan. Biasanya ini masalah sambungan sementara — sila cuba lagi.',
};

const dictionaries: Record<Lang, Record<TKey, string>> = { en, ms };
const STORAGE_KEY = 'dag-lang';

export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>): string {
  let text: string = dictionaries[lang][key] ?? en[key] ?? key;
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}

type Ctx = { lang: Lang; setLang: (lang: Lang) => void };
const LangContext = createContext<Ctx>({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    if (saved === 'ms') setLangState('ms');
  }, []);

  useEffect(() => { document.documentElement.lang = lang === 'ms' ? 'ms' : 'en'; }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

/** const t = useT(); t('nav.roster') */
export function useT() {
  const { lang } = useContext(LangContext);
  return useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
}

/** For server-rendered pages: <T k="potm.title" /> */
export function T({ k, vars }: { k: TKey; vars?: Record<string, string | number> }) {
  return <>{useT()(k, vars)}</>;
}

/** EN | BM switch. */
export function LangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <div role="group" aria-label={t('lang.label')} className={`inline-flex shrink-0 overflow-hidden rounded-xl border border-white/15 ${className}`}>
      {(['en', 'ms'] as const).map((code) => (
        <button key={code} type="button" onClick={() => setLang(code)} aria-pressed={lang === code}
          lang={code}
          className={`min-h-11 min-w-11 px-3 text-xs font-black uppercase transition-colors ${lang === code ? 'bg-accent text-white' : 'bg-black/30 text-gray-400 hover:text-white'}`}>
          {code === 'en' ? 'EN' : 'BM'}
        </button>
      ))}
    </div>
  );
}
