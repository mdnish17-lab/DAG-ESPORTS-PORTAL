"use client";

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { notify, confirmDialog } from '../../../lib/feedback';
import { fieldClass } from '../shared';
import { StorageMeterView } from '../../../lib/ImageUploadField';
import { formatBytes } from '../../../lib/imageUpload';

/**
 * Monthly Archives (see ARCHIVE_AND_RETENTION_PLAN.md and supabase/17_*.sql).
 *
 * - "Create archive" captures one team-month into an immutable snapshot:
 *   completed matches, every player assessment, attendance-only activities,
 *   weekly reports/targets, a roster snapshot, and durable copies of match screenshots.
 * - Archives can never be edited or deleted; re-archiving creates a new version.
 * - The retention panel is a DRY RUN only. Nothing in the app deletes old data.
 */

type ArchiveRow = {
  id: number; team: string; report_month: string; version: number; status: 'complete' | 'incomplete';
  match_count: number; assessment_count: number; image_count: number; images_copied: number;
  created_at: string; manifest: Manifest;
};
type ImageRecord = { match_id: number; source_url: string; stored_path: string | null; error: string | null };
type Manifest = {
  generated_at: string; time_zone: string; month_start: string; month_end: string;
  counts: Record<string, number>; images: ImageRecord[]; problems: string[];
};
type DryRunRow = {
  report_month: string; eligible_matches: number; eligible_stats: number;
  has_complete_archive: boolean; would_delete: boolean; cutoff_date: string;
};

const BUCKET = 'monthly-archives';

/** First day of the month before the current Malaysia month, as YYYY-MM. */
function previousMonthMY(): string {
  const now = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}
function monthRange(month: string) {
  const [y, m] = month.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10);
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { start, end };
}
const monthLabel = (isoDate: string) =>
  new Date(isoDate.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function splitUrls(text: string | null | undefined): string[] {
  return (text || '').split('\n').map((s) => s.trim()).filter((s) => /^https?:\/\//i.test(s));
}

/** Copies one screenshot into private storage. Returns the stored path or an error message. */
async function copyImage(url: string, path: string): Promise<{ path: string | null; error: string | null }> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return { path: null, error: `Download failed (HTTP ${response.status})` };
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) return { path: null, error: 'Link is not an image' };
    const ext = (blob.type.split('/')[1] || 'img').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'img';
    const fullPath = `${path}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(fullPath, blob, { contentType: blob.type, upsert: false });
    if (error) return { path: null, error: error.message };
    return { path: fullPath, error: null };
  } catch {
    // Most often the image host blocks cross-site downloads (CORS).
    return { path: null, error: 'The image host does not allow copying (CORS). Download it manually.' };
  }
}

export default function MonthlyArchives({ activeTeam }: { activeTeam: string }) {
  const [month, setMonth] = useState(previousMonthMY());
  const [archives, setArchives] = useState<ArchiveRow[]>([]);
  const [setupMissing, setSetupMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState('');
  const [dryRun, setDryRun] = useState<DryRunRow[] | null>(null);
  const [dryRunError, setDryRunError] = useState('');
  const [usage, setUsage] = useState<Array<{ bucket_id: string; total_bytes: number; file_count: number }> | null>(null);

  useEffect(() => {
    // Needs SQL 18. If it isn't installed yet the meter simply stays hidden.
    void supabase.rpc('storage_usage').then(({ data, error }) => {
      if (!error) setUsage((data || []) as Array<{ bucket_id: string; total_bytes: number; file_count: number }>);
    });
  }, []);

  const loadArchives = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('monthly_archives')
      .select('id,team,report_month,version,status,match_count,assessment_count,image_count,images_copied,created_at,manifest')
      .eq('team', activeTeam).order('report_month', { ascending: false }).order('version', { ascending: false });
    if (error) {
      // 42P01 / PGRST205: table not created yet → SQL 17 has not been run.
      setSetupMissing(['42P01', 'PGRST205'].includes(error.code || ''));
      if (!['42P01', 'PGRST205'].includes(error.code || '')) notify('Could not load archives: ' + error.message, 'error');
      setArchives([]);
    } else {
      setSetupMissing(false);
      setArchives((data || []) as ArchiveRow[]);
    }
    setLoading(false);
  }, [activeTeam]);

  useEffect(() => { void loadArchives(); }, [loadArchives]);

  async function createArchive() {
    if (!/^\d{4}-\d{2}$/.test(month)) { notify('Choose a month first.', 'error'); return; }
    const { start, end } = monthRange(month);
    const existing = archives.filter((a) => a.report_month.slice(0, 7) === month);
    const version = existing.reduce((max, a) => Math.max(max, a.version), 0) + 1;
    const ok = await confirmDialog({
      title: `Archive ${monthLabel(start)}?`,
      message: `${activeTeam} · version ${version}.\n\nA permanent snapshot of this month's matches, player assessments, attendance and reports will be saved, and match screenshots will be copied into private storage. Archives cannot be edited or deleted later.`,
      confirmLabel: 'Create archive',
    });
    if (!ok) return;

    const problems: string[] = [];
    try {
      setWorking('Collecting matches…');
      const { data: matches, error: mErr } = await supabase.from('matches').select('*')
        .eq('team', activeTeam).eq('status', 'completed').gte('match_date', start).lte('match_date', end)
        .order('match_date');
      if (mErr) throw mErr;
      const matchIds = (matches || []).map((m) => m.id);

      setWorking('Collecting player assessments…');
      const [stats, roster, reports, targets, activities] = await Promise.all([
        matchIds.length ? supabase.from('match_player_stats').select('*').in('match_id', matchIds).order('match_id') : Promise.resolve({ data: [], error: null }),
        supabase.from('public_player_profiles').select('*').eq('team', activeTeam).order('id'),
        supabase.from('weekly_player_reports').select('*').eq('team', activeTeam).gte('week_start', start).lte('week_start', end),
        supabase.from('weekly_player_targets').select('*').eq('team', activeTeam).gte('week_start', start).lte('week_start', end),
        supabase.from('attendance_only_activities').select('*, attendance_only_activity_members(*)')
          .eq('team', activeTeam).gte('activity_date', start).lte('activity_date', end),
      ]);
      for (const [label, res] of Object.entries({ stats, roster, reports, targets, activities })) {
        if (res.error) {
          if (label === 'stats') throw res.error; // assessments are essential
          problems.push(`${label}: ${res.error.message}`);
        }
      }
      // Picks & bans (SQL 18). Missing table = no drafts recorded yet.
      const draftRes = matchIds.length ? await supabase.from('match_drafts').select('*').in('match_id', matchIds) : { data: [], error: null };
      if (draftRes.error && !['42P01', 'PGRST205'].includes(draftRes.error.code || '')) problems.push('match_drafts: ' + draftRes.error.message);
      // Weekly KPI rows (only if the optional table is in use).
      const weeklyKpi = await supabase.from('weekly_player_kpi').select('*').eq('team', activeTeam).gte('week_start', start).lte('week_start', end);
      if (weeklyKpi.error && !['42P01', 'PGRST205'].includes(weeklyKpi.error.code || '')) problems.push('weekly_player_kpi: ' + weeklyKpi.error.message);

      // Durable copies of every match result screenshot.
      const images: ImageRecord[] = [];
      const imageJobs = (matches || []).flatMap((m) => splitUrls(m.result_screenshots).map((url, i) => ({ m, url, i })));
      for (const [n, job] of imageJobs.entries()) {
        setWorking(`Copying screenshots ${n + 1} / ${imageJobs.length}…`);
        const base = `${slug(activeTeam)}/${month}/v${version}/match-${job.m.id}-${job.i + 1}`;
        const result = await copyImage(job.url, base);
        images.push({ match_id: job.m.id, source_url: job.url, stored_path: result.path, error: result.error });
      }
      const copied = images.filter((img) => img.stored_path).length;
      if (copied < images.length) problems.push(`${images.length - copied} of ${images.length} screenshots could not be copied.`);

      const snapshot = {
        team: activeTeam,
        month,
        matches: matches || [],
        player_assessments: stats.data || [],
        match_drafts: draftRes.error ? [] : (draftRes.data || []),
        roster_snapshot: roster.data || [],
        weekly_reports: reports.data || [],
        weekly_targets: targets.data || [],
        weekly_player_kpi: weeklyKpi.error ? [] : (weeklyKpi.data || []),
        attendance_only_activities: activities.data || [],
      };
      const manifest: Manifest = {
        generated_at: new Date().toISOString(),
        time_zone: 'Asia/Kuala_Lumpur',
        month_start: start,
        month_end: end,
        counts: {
          matches: snapshot.matches.length,
          player_assessments: snapshot.player_assessments.length,
          match_drafts: snapshot.match_drafts.length,
          roster: snapshot.roster_snapshot.length,
          weekly_reports: snapshot.weekly_reports.length,
          weekly_targets: snapshot.weekly_targets.length,
          attendance_only_activities: snapshot.attendance_only_activities.length,
          screenshots: images.length,
          screenshots_copied: copied,
        },
        images,
        problems,
      };
      // "complete" is required before any future clean-up may touch this month.
      const status: ArchiveRow['status'] = problems.length === 0 ? 'complete' : 'incomplete';

      setWorking('Saving archive…');
      const { error: insertError } = await supabase.from('monthly_archives').insert({
        team: activeTeam,
        report_month: start,
        version,
        status,
        match_count: snapshot.matches.length,
        assessment_count: snapshot.player_assessments.length,
        image_count: images.length,
        images_copied: copied,
        snapshot,
        manifest,
      });
      if (insertError) throw insertError;

      // Verify: read the stored row back and compare counts.
      const { data: check, error: checkError } = await supabase.from('monthly_archives')
        .select('match_count,assessment_count').eq('team', activeTeam).eq('report_month', start).eq('version', version).single();
      if (checkError || !check || check.match_count !== snapshot.matches.length || check.assessment_count !== snapshot.player_assessments.length) {
        notify('Archive saved but could not be verified. Please check it before relying on it.', 'error');
      } else if (status === 'complete') {
        notify(`Archive v${version} for ${monthLabel(start)} saved and verified.`, 'success');
      } else {
        notify(`Archive v${version} saved as INCOMPLETE:\n${problems.join('\n')}`, 'error');
      }
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : 'Unknown error';
      notify('Archive failed — nothing was saved: ' + message, 'error');
    } finally {
      setWorking('');
      void loadArchives();
    }
  }

  async function download(archive: ArchiveRow) {
    const { data, error } = await supabase.from('monthly_archives').select('*').eq('id', archive.id).single();
    if (error || !data) { notify('Could not download archive: ' + (error?.message || 'not found'), 'error'); return; }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug(archive.team)}-${archive.report_month.slice(0, 7)}-v${archive.version}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function openImage(path: string) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 10);
    if (error || !data) { notify('Could not open image: ' + (error?.message || ''), 'error'); return; }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function runDryRun() {
    setDryRunError('');
    setDryRun(null);
    const { data, error } = await supabase.rpc('retention_dry_run', { p_team: activeTeam });
    if (error) { setDryRunError(error.message); return; }
    setDryRun((data || []) as DryRunRow[]);
  }

  if (setupMissing) {
    return (
      <div className="animate-fadeIn rounded-2xl border border-amber-800/60 bg-amber-950/20 p-5 sm:p-8">
        <h2 className="text-xl font-black uppercase text-amber-200">Monthly Archives need one-time setup</h2>
        <p className="mt-3 text-sm leading-6 text-gray-300">
          Run <code className="rounded bg-black/40 px-1.5 py-0.5 text-amber-200">supabase/17_PERFORMANCE_AND_MONTHLY_ARCHIVES.sql</code> in the
          Supabase SQL Editor, then reload this page. It adds the archive table, a private storage bucket for screenshots and the
          dry-run retention check. It does not delete or change any existing data.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn space-y-6">
      <section className="rounded-2xl border border-accent/40 bg-gradient-to-r from-[#24101c] to-[#151014] p-5 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-accent">Immutable monthly record</p>
        <h2 className="mt-2 text-2xl font-black uppercase md:text-3xl">Monthly Archives</h2>
        <p className="mt-2 text-sm leading-6 text-gray-300">
          Save a permanent copy of a month for {activeTeam}: completed matches, all six-KPI assessments, attendance (including Rank / MRO),
          weekly coach reports and goals, a roster snapshot and copies of match screenshots. Use the Monthly Performance Reports in the
          Coach Dashboard for the PDF / Excel version.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-300 sm:w-56">Report month
            <input type="month" value={month} max={new Date().toISOString().slice(0, 7)} onChange={(e) => setMonth(e.target.value)} className={fieldClass + ' mt-2'} />
          </label>
          <button type="button" onClick={() => { void createArchive(); }} disabled={!!working}
            className="min-h-11 rounded-xl bg-accent px-6 font-black uppercase text-white hover:brightness-110 disabled:opacity-50">
            {working || 'Create archive'}
          </button>
        </div>
        {working && <p role="status" className="mt-3 text-xs text-gray-400">Keep this page open until it finishes.</p>}
      </section>

      {usage && (
        <section className="rounded-2xl border border-gray-800 bg-[#1a1a1a]/90 p-4 sm:p-6">
          <StorageMeterView usedBytes={usage.reduce((sum, b) => sum + Number(b.total_bytes), 0)} />
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500">
            {usage.map((b) => (
              <li key={b.bucket_id}>
                {b.bucket_id === 'dag-media' ? 'Photos & screenshots' : b.bucket_id === 'monthly-archives' ? 'Archive copies' : b.bucket_id}:{' '}
                {formatBytes(Number(b.total_bytes))} ({b.file_count} files)
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-gray-600">Supabase Free includes 1 GB for all files. Uploads are compressed automatically.</p>
        </section>
      )}

      <section className="rounded-2xl border border-gray-800 bg-[#1a1a1a]/90 p-4 sm:p-6">
        <h3 className="mb-4 font-black uppercase text-accent">Saved archives</h3>
        {loading ? <p className="text-sm text-gray-500">Loading…</p>
          : archives.length === 0 ? <p className="text-sm italic text-gray-500">No archives for {activeTeam} yet.</p>
          : (
            <ul className="flex flex-col gap-3">
              {archives.map((a) => (
                <li key={a.id} className="rounded-xl border border-gray-800 bg-[#121212] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-black">{monthLabel(a.report_month)} <span className="text-xs font-bold text-gray-500">v{a.version}</span></p>
                      <p className="mt-1 text-xs text-gray-400">
                        {a.match_count} matches · {a.assessment_count} assessments · {a.images_copied}/{a.image_count} screenshots copied
                      </p>
                      <p className="mt-1 text-[11px] text-gray-600">Saved {new Date(a.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Kuala_Lumpur' })} MYT</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase ${a.status === 'complete' ? 'border-green-700 text-green-300' : 'border-amber-700 text-amber-300'}`}>
                        {a.status}
                      </span>
                      <button type="button" onClick={() => { void download(a); }} className="min-h-10 rounded-lg border border-gray-700 px-3 text-xs font-bold text-gray-200 hover:border-accent">Download JSON</button>
                    </div>
                  </div>
                  {(a.manifest?.problems?.length || 0) > 0 && (
                    <ul className="mt-3 list-inside list-disc text-xs text-amber-300/90">
                      {a.manifest.problems.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  )}
                  {(a.manifest?.images || []).some((img) => img.stored_path) && (
                    <details className="mt-3">
                      <summary className="min-h-10 cursor-pointer py-2 text-xs font-bold text-blue-300">Archived screenshots</summary>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {a.manifest.images.filter((img) => img.stored_path).map((img) => (
                          <button key={img.stored_path} type="button" onClick={() => { void openImage(img.stored_path!); }}
                            className="min-h-10 rounded-lg border border-gray-700 px-3 text-xs text-gray-300 hover:border-accent">
                            Match {img.match_id} · {img.stored_path!.split('/').pop()}
                          </button>
                        ))}
                      </div>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className="rounded-2xl border border-gray-800 bg-[#1a1a1a]/90 p-4 sm:p-6">
        <h3 className="font-black uppercase text-accent">3-month retention check</h3>
        <p className="mt-2 text-sm leading-6 text-gray-400">
          <strong className="text-gray-200">Dry run only — nothing is deleted.</strong> Shows which completed matches and assessments are older than the
          3-month window (by match date, Malaysia time, never cutting into the public 12-week graph) and whether each month has a complete archive.
          Automatic deletion stays switched off until you decide to enable it.
        </p>
        <button type="button" onClick={() => { void runDryRun(); }} className="mt-4 min-h-11 rounded-xl border border-gray-600 px-5 text-sm font-bold hover:border-accent">
          Run dry run
        </button>
        {dryRunError && <p role="alert" className="mt-3 text-sm text-red-300">{dryRunError}</p>}
        {dryRun && (dryRun.length === 0 ? (
          <p className="mt-3 text-sm text-gray-400">No matches are old enough for clean-up yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <p className="mb-2 text-xs text-gray-500">Cut-off: matches before {dryRun[0].cutoff_date}</p>
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-gray-500">
                <tr><th className="py-2 pr-3">Month</th><th className="py-2 pr-3">Matches</th><th className="py-2 pr-3">Assessments</th><th className="py-2">Archive</th></tr>
              </thead>
              <tbody>
                {dryRun.map((row) => (
                  <tr key={row.report_month} className="border-t border-gray-800">
                    <td className="py-2 pr-3 font-bold">{monthLabel(row.report_month)}</td>
                    <td className="py-2 pr-3">{row.eligible_matches}</td>
                    <td className="py-2 pr-3">{row.eligible_stats}</td>
                    <td className={`py-2 ${row.has_complete_archive ? 'text-green-300' : 'text-amber-300'}`}>
                      {row.has_complete_archive ? 'Complete — eligible' : 'Missing — would be kept'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>
    </div>
  );
}
