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
import { getTeamTheme, themeStyle } from '../../lib/teamTheme';
import TeamSelector from '../../lib/TeamSelector';
import { supabase } from '../../lib/supabase';
import { useActiveTeam } from '../../lib/useActiveTeam';
import { useSlidingPill } from '../../lib/useSlidingPill';
import { notify, confirmDialog } from '../../lib/feedback';
import { confirmLeaveUnsaved, hasUnsavedWork } from '../../lib/unsavedGuard';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ImageUploadField, MultiImageUploadField } from '../../lib/ImageUploadField';
import { sendAlert } from '../../lib/sendAlert';

const MATCH_LOG_TYPES = [...MATCH_TYPES, ...ATTENDANCE_ONLY_TYPES];
const TABS = ['Coach Dashboard', 'Guide', 'Roster', 'Match Log', 'Player Evaluation', 'Weekly Report', 'Upcoming', 'Achievements', 'Monthly Archives'] as const;
type Tab = (typeof TABS)[number];
/** Links from the Management overview open a tab directly: /management/coaches?tab=roster */
const TAB_LINKS: Record<string, Tab> = {
  dashboard: 'Coach Dashboard', guide: 'Guide', roster: 'Roster', matches: 'Match Log', evaluation: 'Player Evaluation',
  report: 'Weekly Report', upcoming: 'Upcoming', achievements: 'Achievements', archives: 'Monthly Archives',
};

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
  const tabPill = useSlidingPill(activeTab);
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
  const [matchDate, setMatchDate] = useState('');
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
    setMatchDate(''); setMatchType('Scrim'); setOpponentName(''); setOpponentLogo('');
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

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0a0508] px-3 pb-24 pt-4 text-white sm:p-6 md:p-10" style={themeStyle(activeTeam)}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center">
        <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#121212]/90 via-[#121212]/80 to-[#121212]" />
        <Image key={activeTeam} src={getTeamTheme(activeTeam).logo} alt="" width={900} height={900}
          className="z-0 w-[120vw] max-w-none object-contain opacity-10 mix-blend-lighten md:w-[70vw] md:opacity-15 md:blur-[2px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Navigation is separate from the wallpaper/hero visual. */}
        <div className="mb-6 flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-gray-800 bg-[#151015]/95 p-3 shadow-xl sm:mb-8 sm:p-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-3">
            <Link href="/management" onClick={async (event) => {
              if (!hasUnsavedWork()) return;
              event.preventDefault();
              if (await confirmLeaveUnsaved()) router.push('/management');
            }} className="flex min-h-11 items-center rounded bg-gray-800/80 px-4 text-sm font-bold uppercase backdrop-blur transition-colors hover:bg-gray-700">← Management</Link>
            <AdminLogoutButton />
          </div>
          <TeamSelector value={activeTeam} onChange={(team) => { void changeTeam(team); }} />
        </div>

        <div className="mb-5 sm:mb-8">
          <h1 className="bg-gradient-to-r from-accent via-accent-dark to-white bg-clip-text text-2xl font-black uppercase tracking-wide text-transparent sm:text-3xl md:text-4xl">Coaches / Manager</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gray-500 sm:text-sm sm:tracking-[0.3em]">{activeTeam} · {managementRole === 'none' ? 'Verifying role' : managementRole + ' access'}</p>
        </div>

        {/* Tabs: one swipeable row on phones, wrapping buttons on large screens. */}
        <div ref={tabPill.containerRef} role="tablist" aria-label="Coaching workspace tabs"
          className="scroll-row sticky top-0 z-40 -mx-3 mb-6 flex gap-1.5 overflow-x-auto border-y border-gray-800 bg-[#151015]/85 p-2 backdrop-blur-md sm:relative sm:mx-0 sm:mb-8 sm:rounded-xl sm:border lg:flex-wrap lg:overflow-visible">
          <span aria-hidden="true" className={`${tabPill.pillClass} bg-accent/20 ring-1 ring-accent`} style={tabPill.pillStyle} />
          {TABS.filter((tab) => (tab !== 'Player Evaluation' || canEvaluate) && (tab !== 'Monthly Archives' || canReports)).map((tab) => (
            <button key={tab} ref={tabPill.itemRef(tab)} type="button" role="tab" aria-selected={activeTab === tab}
              onClick={() => { void goToTab(tab, () => {
                if (tab === 'Player Evaluation') { setFocusEvalMatchId(null); setEvalOpenVersion((n) => n + 1); }
                if (tab === 'Weekly Report') setReportFocus(null);
              }); }}
              className={`dag-press relative z-10 flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-4 text-center text-xs font-bold uppercase tracking-wide ${
                activeTab === tab ? 'text-accent' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}>
              {tab}
            </button>
          ))}
        </div>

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
            <div className="rounded-2xl border border-accent/40 bg-gradient-to-r from-[#24101c] to-[#151014] p-5 md:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-accent">Step 1 · Register the match</p>
              <h2 className="mt-2 text-2xl md:text-3xl font-black uppercase">Match Log</h2>
              <p className="mt-2 text-sm text-gray-300">Scrim and Tournament matches use scores and player evaluations. Rank and MRO are attendance-only: date, attendance and screenshots, with no KPI ratings.</p>
            </div>
            <div className="rounded-xl border border-gray-800 bg-[#1a1a1a]/90 p-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-300">Match Log type
                <select value={matchType} disabled={editingMatchId !== null} onChange={(event) => { resetMatchForm(); setMatchType(event.target.value); }}
                  className="mt-2 w-full max-w-md rounded-lg border border-gray-700 bg-[#121212] px-4 py-3 text-sm text-white outline-none focus:border-accent">
                  {MATCH_LOG_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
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
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="text-xs font-bold text-gray-400">Match date<input type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" required /></label>
                    <label className="text-xs font-bold text-gray-400">Type<input type="text" value={matchType} readOnly className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-gray-300" /></label>
                    <label className="text-xs font-bold text-gray-400">Opponent<input type="text" value={opponentName} placeholder="Opponent team" onChange={(e) => setOpponentName(e.target.value)} className="mt-2 w-full rounded-lg border border-gray-700 bg-[#121212] px-3 py-3 text-white outline-none focus:border-accent" required /></label>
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
    </main>
  );
}
