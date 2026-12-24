"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminLogoutButton from './AdminLogoutButton';
import PlayerEvaluationPanel from './PlayerEvaluationPanel';
import MatchEvaluationTracker from './MatchEvaluationTracker';
import AttendanceOnlyActivities, { isAttendanceOnlyType, ATTENDANCE_ONLY_TYPES } from './AttendanceOnlyActivities';
import CoachDashboard from './CoachDashboard';
import WeeklyReportPanel from './WeeklyReportPanel';
import AdminGuide from './tabs/AdminGuide';
import RosterManager from './tabs/RosterManager';
import UpcomingMatches from './tabs/UpcomingMatches';
import AchievementsManager from './tabs/AchievementsManager';
import MonthlyArchives from './tabs/MonthlyArchives';
import { MATCH_TYPES } from './shared';
import { getTeamTheme } from '../../lib/teamTheme';
import TeamBar from '../management/TeamBar';
import '../management/portal.css';
import './ops.css';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { notify, confirmDialog } from '../../lib/feedback';
import { confirmLeaveUnsaved, hasUnsavedWork } from '../../lib/unsavedGuard';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ImageUploadField, MultiImageUploadField } from '../../lib/ImageUploadField';
import { sendAlert } from '../../lib/sendAlert';
import { malaysiaToday } from '../../lib/recruitment';

const MATCH_LOG_TYPES = [...MATCH_TYPES, ...ATTENDANCE_ONLY_TYPES];
const TABS = ['Coach Dashboard', 'Guide', 'Roster', 'Match Log', 'Player Evaluation', 'Weekly Report', 'Upcoming', 'Achievements', 'Monthly Archives'] as const;
type Tab = (typeof TABS)[number];
/** Links from the Management overview open a tab directly: /management/coaches?tab=roster */
const TAB_LINKS: Record<string, Tab> = {
  dashboard: 'Coach Dashboard', guide: 'Guide', roster: 'Roster', matches: 'Match Log', evaluation: 'Player Evaluation',
  report: 'Weekly Report', upcoming: 'Upcoming', achievements: 'Achievements', archives: 'Monthly Archives',
};

const TAB_INFO: Record<Tab, { label: string; desc: string; icon: ReactNode }> = {
  'Coach Dashboard': { label: 'Coach dashboard', desc: 'Track evaluations, weekly player reports and team KPI trends in one place.',
    icon: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></> },
  Guide: { label: 'Guide', desc: 'How to use each part of Team operations.', icon: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5M9 7h6" /></> },
  Roster: { label: 'Roster', desc: 'Players and staff of this team.', icon: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M15 14.3c2.6-.4 5 1.2 5.6 4.2" /></> },
  Upcoming: { label: 'Upcoming', desc: 'Scheduled matches. Enter the result after the match.', icon: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></> },
  'Match Log': { label: 'Match log', desc: 'Register completed matches, scores, review and screenshots.', icon: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13l2 2 4-4" /></> },
  Achievements: { label: 'Achievements', desc: 'Trophies and titles shown on the team page.', icon: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" /> },
  'Player Evaluation': { label: 'Player evaluation', desc: 'Rate each player after a match.', icon: <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" /> },
  'Weekly Report': { label: 'Weekly report', desc: 'Coach comments and what to improve, for each player every week.', icon: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></> },
  'Monthly Archives': { label: 'Monthly archives', desc: 'Save and read past months of team performance.', icon: <><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" /></> },
};
const TAB_GROUPS: Array<[string, Tab[]]> = [
  ['Overview', ['Coach Dashboard', 'Guide']],
  ['Team', ['Roster', 'Upcoming', 'Match Log', 'Achievements']],
  ['Players', ['Player Evaluation', 'Weekly Report', 'Monthly Archives']],
];

// Throws a readable error if a Supabase call failed
function check(res: { error: any }, label: string) {
  if (res.error) throw new Error(`${label}: ${res.error.message} (${res.error.code ?? ''})`);
}

export default function AdminPage() {
  const router = useRouter();
  const { team: activeTeam, setTeam: setActiveTeam, ready: teamReady } = useActiveTeam({ syncUrl: false });
  const [activeTab, setActiveTab] = useState<Tab>('Coach Dashboard');
  useEffect(() => {
    const wanted = TAB_LINKS[new URLSearchParams(window.location.search).get('tab') || ''];
    if (wanted) setActiveTab(wanted);
  }, []);
  const [managementRole, setManagementRole] = useState('none');
  const canRoster = managementRole === 'owner' || managementRole === 'manager';
  const canMatches = canRoster || managementRole === 'coach';
  const canDeleteMatches = canRoster;
  const canEvaluate = canMatches;
  const canReports = canMatches;
  const canAchievements = canRoster;
  useEffect(() => {
    let cancelled = false;
    void supabase.rpc('my_management_role').then(({ data, error }) => {
      if (!cancelled) setManagementRole(error ? 'none' : String(data || 'none'));
    });
    return () => { cancelled = true; };
  }, []);


  const [roster, setRoster] = useState<any[]>([]);
  const [allMatches, setAllMatches] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // --- Completed Match Form State ---
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null);
  const [matchDate, setMatchDate] = useState(malaysiaToday);
  const [matchType, setMatchType] = useState('Scrim');
  const attendanceOnlySelected = isAttendanceOnlyType(matchType);
  const [opponentName, setOpponentName] = useState('');
  const [opponentLogo, setOpponentLogo] = useState('');
  const [dagScore, setDagScore] = useState('0');
  const [oppScore, setOppScore] = useState('0');
  const [matchReview, setMatchReview] = useState('');
  const [matchScreenshots, setMatchScreenshots] = useState(''); // one image URL per line
  // True while entering the result of a scheduled match, so followers get a result alert.
  const [resultFromSchedule, setResultFromSchedule] = useState(false);
  const [focusEvalMatchId, setFocusEvalMatchId] = useState<number | null>(null);
  const [evalOpenVersion, setEvalOpenVersion] = useState(0);
  const [reportFocus, setReportFocus] = useState<{ playerId: number; weekStart: string } | null>(null);

  const loadData = useCallback(async () => {
    const playerSource = canRoster ? 'players' : 'public_player_profiles';
    // The three lists are independent, so they load in parallel.
    const [players, matches, ach] = await Promise.all([
      supabase.from(playerSource).select('*').eq('team', activeTeam).order('id'),
      // Never fabricate a score or DRAW because a scheduled date has passed.
      // An overdue match remains scheduled until management explicitly confirms a result.
      supabase.from('matches').select('*').eq('team', activeTeam).order('match_date', { ascending: false }),
      supabase.from('team_achievements').select('*').eq('team', activeTeam).order('date', { ascending: false }),
    ]);
    const error = players.error || matches.error || ach.error;
    if (error) notify('Some workspace data could not load: ' + error.message, 'error');
    setRoster(players.data || []);
    setAllMatches(matches.data || []);
    setAchievements(ach.data || []);
  }, [activeTeam, canRoster]);

  useEffect(() => {
    if (teamReady) void loadData();
  }, [teamReady, loadData]);

  // Switching tab or team asks first when Player Evaluation holds unsaved ratings.
  async function goToTab(tab: Tab, beforeSwitch?: () => void) {
    if (tab === activeTab && !beforeSwitch) return;
    if (!(await confirmLeaveUnsaved())) return;
    beforeSwitch?.();
    setActiveTab(tab);
  }

  const completedMatches = allMatches.filter((m) => m.status === 'completed');
  const upcomingMatchesList = allMatches.filter((m) => ['upcoming', 'awaiting_result', 'cancelled'].includes(m.status));

  const result = (() => {
    const d = Number(dagScore), o = Number(oppScore);
    if (d > o) return 'WIN';
    if (d < o) return 'LOSS';
    return 'DRAW';
  })();

  // Match Log only handles match metadata. Existing player evaluations are
  // never deleted, reset or overwritten when a coach edits the match log.
  async function handleSaveMatch(e: FormEvent) {
    e.preventDefault();
    if (!canMatches) { notify('Only an authorized coach or manager can edit matches.', 'error'); return; }
    if (attendanceOnlySelected) { notify('Use the attendance-only form for Rank or MRO.', 'error'); return; }
    if (!matchDate || !opponentName.trim()) { notify('Fill in the date and opponent.', 'error'); return; }
    if (dagScore.trim() === '' || oppScore.trim() === '') { notify('Enter both confirmed match scores. No default DRAW result will be used.', 'error'); return; }
    const ourScore = Number(dagScore), theirScore = Number(oppScore);
    if (![ourScore, theirScore].every((value) => Number.isInteger(value) && value >= 0)) {
      notify('Both match scores must be non-negative whole numbers.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const matchPayload = {
        team: activeTeam,
        status: 'completed',
        match_type: matchType,
        match_date: matchDate,
        opponent_name: opponentName.trim(),
        opponent_logo: opponentLogo.trim() || null,
        dag_score: ourScore,
        opponent_score: theirScore,
        result,
        match_review: matchReview.trim() || null,
        result_screenshots: matchScreenshots.trim() || null,
      };
      let savedId: number;
      if (editingMatchId != null) {
        const { data, error } = await supabase.from('matches')
          .update(matchPayload).eq('id', editingMatchId).select('id');
        if (error) throw error;
        if (!data?.length) throw new Error('Match not updated. Check authorization and RLS.');
        savedId = editingMatchId;
      } else {
        const { data, error } = await supabase.from('matches').insert(matchPayload).select('id').single();
        if (error) throw error;
        savedId = data.id;
      }
      // New results (or a scheduled match getting its score) alert followers; later corrections don't.
      if (editingMatchId == null || resultFromSchedule) sendAlert({ type: 'result', matchId: savedId });
      notify(editingMatchId ? 'Match Log updated. Existing player evaluations are preserved.' : 'Match registered! Now open Player Evaluation to rate the players in this match.', 'success');
      resetMatchForm();
      void loadData();
    } catch (err: any) {
      notify('Match Log error: ' + (err?.message || 'Unknown error'), 'error');
    } finally { setSubmitting(false); }
  }

  function resetMatchForm() {
    setEditingMatchId(null);
    setMatchDate(malaysiaToday()); setMatchType('Scrim'); setOpponentName(''); setOpponentLogo('');
    setDagScore('0'); setOppScore('0'); setMatchReview(''); setMatchScreenshots('');
    setResultFromSchedule(false);
  }

  // Opened from Upcoming → "Enter result" after the user confirmed there.
  function prefillResultFromSchedule(m: any) {
    setResultFromSchedule(true);
    setEditingMatchId(m.id);
    setMatchDate(m.match_date);
    setMatchType(m.match_type || 'Scrim');
    setOpponentName(m.opponent_name);
    setOpponentLogo(m.opponent_logo || '');
    setDagScore('');
    setOppScore('');
    setMatchReview(m.match_review || '');
    setMatchScreenshots(m.result_screenshots || '');
    setActiveTab('Match Log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startEditMatch(m: any) {
    if (!canMatches) return;
    setResultFromSchedule(false);
    setActiveTab('Match Log');
    setEditingMatchId(m.id);
    setMatchDate(m.match_date);
    setMatchType(m.match_type || 'Scrim');
    setOpponentName(m.opponent_name);
    setOpponentLogo(m.opponent_logo || '');
    setDagScore(String(m.dag_score ?? 0));
    setOppScore(String(m.opponent_score ?? 0));
    setMatchReview(m.match_review || '');
    setMatchScreenshots(m.result_screenshots || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDashboardWeeklyReport(playerId: number, weekStart: string) {
    setReportFocus({ playerId, weekStart });
    setActiveTab('Weekly Report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openMatchForEvaluation(id: number) {
    setFocusEvalMatchId(id);
    setEvalOpenVersion((n) => n + 1);
    setActiveTab('Player Evaluation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteRecord(table: 'matches' | 'team_achievements', id: number) {
    if (table === 'matches' && !canDeleteMatches) { notify('Only a manager or owner can delete matches.', 'error'); return; }
    if (table === 'team_achievements' && !canAchievements) { notify('Only a manager or owner can delete achievements.', 'error'); return; }
    const ok = await confirmDialog({
      title: table === 'matches' ? 'Delete this match?' : 'Delete this achievement?',
      message: table === 'matches'
        ? 'The match and every player evaluation recorded for it will be permanently deleted. This cannot be undone.'
        : 'The achievement will be removed from the public Achievement page. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    if (table === 'matches') {
      const r = await supabase.from('match_player_stats').delete().eq('match_id', id);
      if (r.error) { notify('Delete failed: ' + r.error.message, 'error'); return; }
    }
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { notify('Delete failed: ' + error.message, 'error'); return; }
    notify('Deleted.', 'success');
    void loadData();
  }

  async function changeTeam(team: string) {
    if (team === activeTeam) return;
    if (!(await confirmLeaveUnsaved())) return;
    setActiveTeam(team);
    resetMatchForm();
    setFocusEvalMatchId(null);
    setEvalOpenVersion((n) => n + 1);
  }

  const tabAllowed = (tab: Tab) => (tab !== 'Player Evaluation' || canEvaluate) && (tab !== 'Monthly Archives' || canReports)
    && (tab !== 'Achievements' || canAchievements || managementRole === 'none');
  const info = TAB_INFO[activeTab];
  const teamTheme = getTeamTheme(activeTeam);
  const leave = async (event: { preventDefault: () => void }, href: string) => {
    if (!hasUnsavedWork()) return;
    event.preventDefault();
    if (await confirmLeaveUnsaved()) router.push(href);
  };

  return (
    <main className="mg op" style={{ ['--tc' as string]: teamTheme.accent }}>
      <div className="mg-shell">
        <aside className="mg-side">
          <div className="mg-brand">
            <Image src="/team-logos/dag-esports.webp" width={84} height={84} alt="DAG Esports logo" />
            <div><b>TEAM OPERATIONS</b><small>DAG Esports</small></div>
          </div>
          <nav className="op-nav" role="tablist" aria-label="Team operations">
            {TAB_GROUPS.map(([group, tabs]) => (
              <div key={group} className="op-g">
                <p>{group}</p>
                {tabs.filter(tabAllowed).map((tab) => (
                  <button key={tab} type="button" role="tab" aria-selected={activeTab === tab}
                    ref={(el) => { if (el && activeTab === tab && window.innerWidth < 1000) el.scrollIntoView({ inline: 'center', block: 'nearest' }); }}
                    onClick={() => { void goToTab(tab, () => {
                      if (tab === 'Player Evaluation') { setFocusEvalMatchId(null); setEvalOpenVersion((n) => n + 1); }
                      if (tab === 'Weekly Report') setReportFocus(null);
                    }); }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">{TAB_INFO[tab].icon}</svg>{TAB_INFO[tab].label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="op-back">
            <Link href="/management" onClick={(e) => { void leave(e, '/management'); }}>← Management</Link>
            <AdminLogoutButton />
          </div>
        </aside>

        <div className="min-w-0">
          <header className="mg-hero">
            <div className="mg-hl"><Image key={activeTeam} src={teamTheme.logo} width={152} height={152} alt="" priority /></div>
            <div>
              <p className="mg-eyebrow">Team operations · {activeTeam}</p>
              <h1>{info.label}</h1>
              <p className="mg-sub">{info.desc}</p>
              <span className="op-role"><i aria-hidden="true" /><b>{managementRole === 'none' ? 'Checking' : managementRole}</b> access</span>
            </div>
          </header>

          <TeamBar team={activeTeam} onChange={(team) => { void changeTeam(team); }} />

          <div className="op-content" key={activeTab}>
        {activeTab === 'Coach Dashboard' && (
          <CoachDashboard activeTeam={activeTeam} roster={roster} matches={completedMatches}
            managementRole={managementRole} canEdit={canMatches} onEvaluateMatch={openMatchForEvaluation} onOpenMatchLog={() => { void goToTab('Match Log'); }}
            onOpenReport={openDashboardWeeklyReport} onOpenReports={() => { void goToTab('Weekly Report', () => setReportFocus(null)); }} />
        )}

        {activeTab === 'Guide' && <AdminGuide />}

        {activeTab === 'Roster' && (
          <RosterManager key={activeTeam} activeTeam={activeTeam} roster={roster} canRoster={canRoster} onChanged={() => { void loadData(); }} />
        )}

        {activeTab === 'Upcoming' && (
          <UpcomingMatches key={activeTeam} activeTeam={activeTeam} matches={upcomingMatchesList}
            canMatches={canMatches} canDeleteMatches={canDeleteMatches}
            onChanged={() => { void loadData(); }} onEnterResult={prefillResultFromSchedule}
            onDelete={(id) => { void deleteRecord('matches', id); }} />
        )}

        {activeTab === 'Achievements' && (
          <AchievementsManager key={activeTeam} activeTeam={activeTeam} achievements={achievements} canAchievements={canAchievements}
            onChanged={() => { void loadData(); }} onDelete={(id) => { void deleteRecord('team_achievements', id); }} />
        )}

        {activeTab === 'Monthly Archives' && canReports && (
          <MonthlyArchives key={activeTeam} activeTeam={activeTeam} />
        )}

        {activeTab === 'Match Log' && (
          <div className="animate-fadeIn space-y-7">
            <div className="op-card">
              <p className="op-lbl">Match log type{editingMatchId !== null ? ' · locked while editing' : ''}</p>
              <div className="op-seg" role="radiogroup" aria-label="Match log type">
                {MATCH_LOG_TYPES.map((type) => (
                  <button key={type} type="button" role="radio" aria-checked={matchType === type} disabled={editingMatchId !== null && matchType !== type}
                    onClick={() => { if (type !== matchType) { resetMatchForm(); setMatchType(type); } }}>{type}</button>
                ))}
              </div>
              <p className="op-hint">Scrim and Tournament use scores and player evaluations. Rank and MRO are attendance only: date, attendance and screenshots.</p>
            </div>
            {isAttendanceOnlyType(matchType) ? (
              <div className="rounded-2xl border border-gray-800 bg-[#1a1a1a]/90 p-4 shadow-xl sm:p-6 md:p-8">
                {canMatches ? (
                  <AttendanceOnlyActivities key={activeTeam + '-' + matchType} activeTeam={activeTeam} roster={roster}
                    activityType={matchType} canDelete={canDeleteMatches} />
                ) : <p className="text-sm text-gray-400">Coach, Manager or Owner access is required to record attendance.</p>}
              </div>
            ) : (
            <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
              <div className="h-fit rounded-2xl border border-gray-800 bg-[#1a1a1a]/90 p-4 shadow-xl sm:p-6 md:p-8">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h3 className="font-black uppercase text-accent">{editingMatchId ? 'Edit Match Record' : 'Log Completed Match'}</h3>
                  {editingMatchId && <button type="button" onClick={resetMatchForm} className="min-h-11 rounded bg-gray-700 px-4 text-xs hover:bg-gray-600">Cancel Edit</button>}
                </div>
                {canMatches ? <form onSubmit={handleSaveMatch} className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-xs font-bold text-gray-400">Match date<input type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" required /></label>
                    <label className="text-xs font-bold text-gray-400">Opponent<input type="text" value={opponentName} placeholder="Opponent team" onChange={(e) => {
                      const name = e.target.value;
                      setOpponentName(name);
                      // Re-use the logo from an earlier match against the same opponent.
                      if (!opponentLogo) {
                        const seen = allMatches.find((m) => m.opponent_logo && String(m.opponent_name || '').trim().toLowerCase() === name.trim().toLowerCase());
                        if (seen) setOpponentLogo(seen.opponent_logo);
                      }
                    }} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" required /></label>
                  </div>
                  <ImageUploadField label="Opponent logo (optional)" value={opponentLogo} onChange={setOpponentLogo} kind="logo" folder="opponents" />
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs font-bold text-gray-400">DAG score<input type="number" inputMode="numeric" min="0" step="1" value={dagScore} onChange={(e) => setDagScore(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" /></label>
                    <label className="text-xs font-bold text-gray-400">Opponent score<input type="number" inputMode="numeric" min="0" step="1" value={oppScore} onChange={(e) => setOppScore(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" /></label>
                  </div>
                  <label className="text-sm font-bold text-gray-300">Full Match Review
                    <textarea rows={4} value={matchReview} onChange={(e) => setMatchReview(e.target.value)} placeholder="Team-level match analysis..." className="mt-2 w-full resize-y rounded-lg border border-gray-700 bg-[#121212] px-4 py-3 text-white outline-none focus:border-accent" />
                  </label>
                  <MultiImageUploadField label="Match result screenshots" value={matchScreenshots} onChange={setMatchScreenshots} folder="screenshots" />
                  <button type="submit" disabled={submitting} className="rounded-xl bg-accent px-6 py-4 font-black uppercase text-white hover:brightness-110 disabled:opacity-50">
                    {submitting ? 'Saving...' : editingMatchId ? 'Update Match Log' : 'Register Completed Match'}
                  </button>
                </form> : <p className="text-sm text-gray-400">Read-only match history. Contact a Coach or Manager to update results.</p>}
              </div>
              <MatchEvaluationTracker activeTeam={activeTeam} roster={roster} matches={completedMatches}
                onEvaluate={openMatchForEvaluation} onEdit={startEditMatch}
                canEdit={canMatches} canDelete={canDeleteMatches}
                onDelete={(id) => { void deleteRecord('matches', id); }} />
            </div>
            )}
          </div>
        )}

        {activeTab === 'Player Evaluation' && (
          <PlayerEvaluationPanel key={`${activeTeam}-${evalOpenVersion}`} activeTeam={activeTeam} roster={roster}
            matches={completedMatches} initialMatchId={focusEvalMatchId} />
        )}

        {activeTab === 'Weekly Report' && (
          <WeeklyReportPanel key={`${activeTeam}-${reportFocus?.playerId ?? 'all'}-${reportFocus?.weekStart ?? 'latest'}`}
            activeTeam={activeTeam} roster={roster} initialPlayerId={reportFocus?.playerId}
            initialWeekStart={reportFocus?.weekStart} />
        )}
          </div>
        </div>
      </div>
    </main>
  );
}
