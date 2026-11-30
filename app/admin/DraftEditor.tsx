"use client";

import { useEffect, useId, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { isStaffRole } from '../../lib/playerSummary';
import { displayHero, type DraftRow } from '../../lib/teamStats';

/** Draft for one match: up to 5 picks and 5 bans per side. All optional. */
export type Draft = {
  dagPicks: Array<{ hero: string; player: string }>;
  dagBans: string[];
  oppPicks: string[];
  oppBans: string[];
};

export const emptyDraft = (): Draft => ({
  dagPicks: Array.from({ length: 5 }, () => ({ hero: '', player: '' })),
  dagBans: ['', '', '', '', ''],
  oppPicks: ['', '', '', '', ''],
  oppBans: ['', '', '', '', ''],
});

export const draftHasContent = (d: Draft) =>
  d.dagPicks.some((p) => p.hero.trim()) || [...d.dagBans, ...d.oppPicks, ...d.oppBans].some((h) => h.trim());

export function draftToRows(matchId: number, d: Draft): Omit<DraftRow, never>[] {
  const rows: DraftRow[] = [];
  d.dagPicks.forEach((p, i) => { if (p.hero.trim()) rows.push({ match_id: matchId, side: 'dag', kind: 'pick', slot: i + 1, hero: displayHero(p.hero), player_ign: p.player || null }); });
  d.dagBans.forEach((h, i) => { if (h.trim()) rows.push({ match_id: matchId, side: 'dag', kind: 'ban', slot: i + 1, hero: displayHero(h) }); });
  d.oppPicks.forEach((h, i) => { if (h.trim()) rows.push({ match_id: matchId, side: 'opponent', kind: 'pick', slot: i + 1, hero: displayHero(h) }); });
  d.oppBans.forEach((h, i) => { if (h.trim()) rows.push({ match_id: matchId, side: 'opponent', kind: 'ban', slot: i + 1, hero: displayHero(h) }); });
  return rows;
}

export function rowsToDraft(rows: DraftRow[]): Draft {
  const d = emptyDraft();
  for (const r of rows) {
    const i = r.slot - 1;
    if (i < 0 || i > 4) continue;
    if (r.side === 'dag' && r.kind === 'pick') d.dagPicks[i] = { hero: r.hero, player: r.player_ign || '' };
    else if (r.side === 'dag') d.dagBans[i] = r.hero;
    else if (r.kind === 'pick') d.oppPicks[i] = r.hero;
    else d.oppBans[i] = r.hero;
  }
  return d;
}

const missingTable = (code?: string) => code === '42P01' || code === 'PGRST205';

export async function loadDraft(matchId: number): Promise<Draft> {
  const { data, error } = await supabase.from('match_drafts').select('match_id,side,kind,slot,hero,player_ign').eq('match_id', matchId);
  if (error) return emptyDraft();
  return rowsToDraft((data || []) as DraftRow[]);
}

/** Replaces the saved draft for a match. Throws a readable error. */
export async function saveDraft(matchId: number, d: Draft): Promise<void> {
  const del = await supabase.from('match_drafts').delete().eq('match_id', matchId);
  if (del.error) {
    if (missingTable(del.error.code)) throw new Error('Draft tracking needs one-time setup: run supabase/18_MEDIA_UPLOADS_AND_MATCH_DRAFTS.sql.');
    throw new Error(del.error.message);
  }
  const rows = draftToRows(matchId, d);
  if (rows.length === 0) return;
  const ins = await supabase.from('match_drafts').insert(rows);
  if (ins.error) throw new Error(ins.error.message);
}

const heroInput = 'min-h-11 w-full min-w-0 rounded-lg border border-gray-700 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-accent';

type Props = { value: Draft; onChange: (d: Draft) => void; roster: any[] };

export default function DraftEditor({ value, onChange, roster }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(draftHasContent(value));
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const players = roster.filter((p) => !isStaffRole(p.role));

  useEffect(() => { if (draftHasContent(value)) setOpen(true); }, [value]);

  // Suggest heroes the team has already entered, so spelling stays consistent.
  useEffect(() => {
    let cancelled = false;
    void supabase.from('match_drafts').select('hero').limit(2000).then(({ data }) => {
      if (cancelled) return;
      const names = new Set<string>();
      (data || []).forEach((r: { hero: string }) => names.add(displayHero(r.hero)));
      roster.forEach((p) => { if (p.main_hero) names.add(displayHero(p.main_hero)); });
      setSuggestions([...names].sort());
    });
    return () => { cancelled = true; };
  }, [roster]);

  const setList = (key: 'dagBans' | 'oppPicks' | 'oppBans', i: number, hero: string) => {
    const next = [...value[key]];
    next[i] = hero;
    onChange({ ...value, [key]: next });
  };

  const heroList = (key: 'dagBans' | 'oppPicks' | 'oppBans', title: string, tone: string) => (
    <fieldset className="min-w-0">
      <legend className={`mb-2 text-xs font-black uppercase tracking-wider ${tone}`}>{title}</legend>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-1">
        {value[key].map((hero, i) => (
          <input key={i} list={listId} value={hero} placeholder={`Hero ${i + 1}`} aria-label={`${title} ${i + 1}`}
            onChange={(e) => setList(key, i, e.target.value)} className={heroInput} autoCapitalize="words" />
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="rounded-xl border border-gray-800 bg-black/20">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-bold text-gray-200">
        <span>Draft — picks &amp; bans <span className="font-normal text-gray-500">(optional)</span></span>
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="space-y-5 border-t border-gray-800 p-4">
          <datalist id={listId}>{suggestions.map((h) => <option key={h} value={h} />)}</datalist>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs font-black uppercase tracking-wider text-green-400">DAG picks</legend>
            <div className="space-y-2">
              {value.dagPicks.map((pick, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                  <input list={listId} value={pick.hero} placeholder={`Hero ${i + 1}`} aria-label={`DAG pick ${i + 1} hero`} autoCapitalize="words"
                    onChange={(e) => { const next = [...value.dagPicks]; next[i] = { ...pick, hero: e.target.value }; onChange({ ...value, dagPicks: next }); }}
                    className={heroInput} />
                  <select value={pick.player} aria-label={`DAG pick ${i + 1} player`}
                    onChange={(e) => { const next = [...value.dagPicks]; next[i] = { ...pick, player: e.target.value }; onChange({ ...value, dagPicks: next }); }}
                    className={heroInput}>
                    <option value="">Player (optional)</option>
                    {players.map((p) => <option key={p.id} value={p.ign}>{p.ign} · {p.role}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {heroList('dagBans', 'DAG bans', 'text-amber-300')}
            {heroList('oppPicks', 'Opponent picks', 'text-red-300')}
            {heroList('oppBans', 'Opponent bans', 'text-gray-300')}
          </div>
          <button type="button" onClick={() => onChange(emptyDraft())} className="min-h-10 text-xs text-gray-500 hover:text-red-300">Clear draft</button>
        </div>
      )}
    </div>
  );
}
