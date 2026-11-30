"use client";

import { useState, type FormEvent } from 'react';
import { supabase } from '../../../lib/supabase';
import { notify, confirmDialog } from '../../../lib/feedback';
import { MATCH_TYPES, formatTime, todayMalaysia } from '../shared';
import { ImageUploadField } from '../../../lib/ImageUploadField';
import { sendAlert } from '../../../lib/sendAlert';

type Props = {
  activeTeam: string;
  /** Scheduled, awaiting-result and cancelled matches. */
  matches: any[];
  canMatches: boolean;
  canDeleteMatches: boolean;
  onChanged: () => void;
  /** Opens Match Log pre-filled so the confirmed score can be entered. */
  onEnterResult: (match: any) => void;
  onDelete: (id: number) => void;
};

/** Upcoming tab: schedule matches and move them through their status. */
export default function UpcomingMatches({ activeTeam, matches, canMatches, canDeleteMatches, onChanged, onEnterResult, onDelete }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [upDate, setUpDate] = useState('');
  const [upTime, setUpTime] = useState('');
  const [upMatchType, setUpMatchType] = useState('Scrim');
  const [upOpponent, setUpOpponent] = useState('');
  const [upLogo, setUpLogo] = useState('');
  const today = todayMalaysia();

  async function handleAddUpcomingMatch(e: FormEvent) {
    e.preventDefault();
    if (!canMatches) { notify('Only approved coaches and management can schedule matches.', 'error'); return; }
    setSubmitting(true);
    const { data: created, error } = await supabase.from('matches').insert({
      team: activeTeam,
      status: 'upcoming',
      match_type: upMatchType,
      match_date: upDate,
      match_time: upTime || null,
      opponent_name: upOpponent.trim(),
      opponent_logo: upLogo.trim() || null,
      dag_score: 0,
      opponent_score: 0,
      result: 'PENDING',
    }).select('id').single();
    setSubmitting(false);
    if (error) { notify('Failed to schedule match: ' + error.message, 'error'); return; }
    if (created?.id) sendAlert({ type: 'scheduled', matchId: created.id });
    notify(`DAG vs ${upOpponent.trim()} scheduled.`, 'success');
    setUpDate(''); setUpTime(''); setUpOpponent(''); setUpLogo(''); setUpMatchType('Scrim');
    onChanged();
  }

  async function changeScheduledStatus(m: any, newStatus: 'awaiting_result' | 'cancelled' | 'upcoming') {
    if (!canMatches) return;
    const action = newStatus === 'cancelled' ? 'Cancel' : newStatus === 'upcoming' ? 'Restore' : 'Mark as awaiting result';
    const ok = await confirmDialog({
      title: `${action}?`,
      message: `DAG vs ${m.opponent_name} on ${m.match_date}.`,
      confirmLabel: action,
      danger: newStatus === 'cancelled',
    });
    if (!ok) return;
    const { error } = await supabase.from('matches').update({ status: newStatus, result: 'PENDING' }).eq('id', m.id);
    if (error) { notify('Could not update scheduled match: ' + error.message, 'error'); return; }
    notify('Match status updated.', 'success');
    onChanged();
  }

  // Called explicitly by management, never by the calendar or an automatic job.
  async function finishScheduledMatch(m: any) {
    if (!canMatches) { notify('You do not have permission to record match results.', 'error'); return; }
    const ok = await confirmDialog({
      title: 'Record the result?',
      message: `DAG vs ${m.opponent_name}. Match Log will open — enter both confirmed scores there before saving.`,
      confirmLabel: 'Open Match Log',
    });
    if (ok) onEnterResult(m);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
      {canMatches && <div className="bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 h-fit shadow-xl">
        <h3 className="font-bold text-accent uppercase mb-4">Schedule Upcoming Match</h3>
        <form onSubmit={handleAddUpcomingMatch} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={upDate} onChange={(e) => setUpDate(e.target.value)} className="min-h-11 min-w-0 min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none w-full" required />
            <input type="time" value={upTime} onChange={(e) => setUpTime(e.target.value)} className="min-h-11 min-w-0 min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none w-full" title="Match time" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select value={upMatchType} onChange={(e) => setUpMatchType(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none w-full sm:w-1/3 text-sm">
              {MATCH_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input type="text" placeholder="Opponent Name *" value={upOpponent} onChange={(e) => setUpOpponent(e.target.value)} className="min-h-11 bg-[#121212] border border-gray-700 rounded px-3 py-2 outline-none w-full sm:w-2/3" required />
          </div>
          <ImageUploadField label="Opponent logo (optional)" value={upLogo} onChange={setUpLogo} kind="logo" folder="opponents" />
          <button type="submit" disabled={submitting} className="min-h-11 disabled:opacity-50 bg-blue-700 hover:bg-blue-600 font-bold uppercase py-2 rounded mt-2 text-white">Add to Schedule</button>
        </form>
      </div>}

      <div className="bg-[#1a1a1a]/80 backdrop-blur p-4 sm:p-6 rounded-xl border border-gray-800 shadow-xl">
        <h3 className="font-bold text-accent uppercase mb-4">Scheduled Matches</h3>
        <div className="flex flex-col gap-3">
          {matches.length === 0 && <p className="text-gray-500 italic text-sm">No scheduled matches.</p>}
          {matches.map((m) => (
            <div key={m.id} className="bg-[#121212] border border-gray-800 p-4 rounded flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
              <div className="min-w-0">
                <p className="text-accent text-xs font-bold">{m.match_date}{m.match_time ? ` · ${formatTime(m.match_time)}` : ''}</p>
                <p className="font-bold">DAG vs {m.opponent_name} <span className="text-gray-500 text-xs ml-2 font-normal bg-gray-900 px-2 py-0.5 rounded">{m.match_type}</span></p>
              </div>
              <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
                <span className={`rounded border px-2 py-1 text-[10px] font-bold ${m.status === 'cancelled' ? 'border-gray-700 text-gray-400' : m.status === 'awaiting_result' || m.match_date <= today ? 'border-amber-800 bg-amber-950/25 text-amber-300' : 'border-blue-800 text-blue-300'}`}>
                  {m.status === 'cancelled' ? 'Cancelled' : m.status === 'awaiting_result' || m.match_date <= today ? 'Awaiting confirmed result' : 'Scheduled'}
                </span>
                {canMatches && m.status !== 'cancelled' && <button type="button" onClick={() => { void finishScheduledMatch(m); }}
                  className="rounded bg-accent min-h-10 px-3 py-1.5 text-xs font-bold text-white hover:brightness-110">
                  Enter result
                </button>}
                {canMatches && m.status === 'upcoming' && <button type="button" onClick={() => { void changeScheduledStatus(m, 'awaiting_result'); }}
                  className="rounded border border-amber-800 min-h-10 px-3 py-1.5 text-xs font-bold text-amber-300">Mark awaiting result</button>}
                {canMatches && m.status !== 'cancelled' && <button type="button" onClick={() => { void changeScheduledStatus(m, 'cancelled'); }}
                  className="rounded border border-gray-700 min-h-10 px-3 py-1.5 text-xs text-gray-300">Cancel match</button>}
                {canMatches && m.status === 'cancelled' && <button type="button" onClick={() => { void changeScheduledStatus(m, 'upcoming'); }}
                  className="rounded border border-blue-800 min-h-10 px-3 py-1.5 text-xs text-blue-300">Restore</button>}
                {canDeleteMatches && <button type="button" onClick={() => onDelete(m.id)} className="bg-red-900 text-red-300 min-h-10 text-xs px-3 py-1.5 rounded">Delete</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
