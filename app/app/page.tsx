"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TEAM_DIVISIONS } from '../../lib/teamTheme';
import { TOPICS } from '../../lib/notificationMessages';
import { notify } from '../../lib/feedback';
import {
  canPromptInstall, onInstallAvailabilityChange, promptInstall, isStandalone, isIos,
  pushSupported, currentSubscription, enableAlerts, disableAlerts, savedPrefs,
} from '../../lib/pwa';

type Status = 'loading' | 'unsupported' | 'ios-install-first' | 'blocked' | 'off' | 'on';

export default function AppAndAlertsPage() {
  const [installed, setInstalled] = useState(false);
  const [installable, setInstallable] = useState(false);
  const [ios, setIos] = useState(false);
  const [status, setStatus] = useState<Status>('loading');
  const [teams, setTeams] = useState<string[]>(['*']);
  const [topics, setTopics] = useState<string[]>(TOPICS.map((t) => t.key));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIos());
    setInstallable(canPromptInstall());
    const off = onInstallAvailabilityChange(() => { setInstallable(canPromptInstall()); setInstalled(isStandalone()); });
    const prefs = savedPrefs();
    if (prefs) { setTeams(prefs.teams); setTopics(prefs.topics); }
    (async () => {
      if (!pushSupported()) { setStatus(isIos() && !isStandalone() ? 'ios-install-first' : 'unsupported'); return; }
      if (Notification.permission === 'denied') { setStatus('blocked'); return; }
      const sub = await currentSubscription();
      setStatus(sub && prefs ? 'on' : 'off');
    })();
    return off;
  }, []);

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const allTeams = teams.includes('*');

  async function save() {
    const chosenTeams = allTeams ? ['*'] : teams;
    if (chosenTeams.length === 0) { notify('Pick at least one team.', 'error'); return; }
    if (topics.length === 0) { notify('Pick at least one type of alert.', 'error'); return; }
    setBusy(true);
    try {
      await enableAlerts({ teams: chosenTeams, topics });
      setStatus('on');
      notify('Alerts are on. You’ll be notified on this device.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not turn on alerts.', 'error');
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') setStatus('blocked');
    } finally { setBusy(false); }
  }

  async function turnOff() {
    setBusy(true);
    await disableAlerts();
    setBusy(false);
    setStatus('off');
    notify('Alerts turned off for this device.', 'info');
  }

  async function install() {
    const ok = await promptInstall();
    if (ok) notify('DAG Esports is installed. Find it on your home screen.', 'success');
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#090808] px-4 pb-24 pt-6 text-white sm:px-6 sm:pt-12">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(235,49,41,0.22),transparent_65%)]" />
      <div className="relative z-10 mx-auto max-w-2xl">
        <Link href="/" className="dag-press inline-flex min-h-11 items-center text-sm font-bold text-gray-400 hover:text-white">← DAG Home</Link>

        <header className="mt-4 flex items-center gap-4">
          <Image src="/icons/icon-192.png" alt="" width={72} height={72} className="dag-float h-16 w-16 rounded-2xl shadow-[0_10px_40px_rgba(239,63,51,0.35)] sm:h-[72px] sm:w-[72px]" />
          <div>
            <h1 className="text-3xl font-black uppercase leading-none sm:text-4xl">App &amp; Alerts</h1>
            <p className="mt-2 text-sm text-gray-400">DAG Esports on your home screen, with match alerts.</p>
          </div>
        </header>

        {/* Install */}
        <section className="dag-reveal mt-8 rounded-3xl border border-red-500/30 bg-gradient-to-br from-[#2a1111] to-[#120d0d] p-5 sm:p-7">
          <h2 className="text-lg font-black uppercase">1 · Get the app</h2>
          {installed ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-green-300"><span aria-hidden="true">✓</span> You’re using the installed app.</p>
          ) : installable ? (
            <>
              <p className="mt-2 text-sm text-gray-300">Opens full-screen like a normal app, loads faster, and still shows pages you’ve visited when you’re offline.</p>
              <button type="button" onClick={() => { void install(); }} className="dag-press mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-600 text-sm font-black uppercase tracking-wide shadow-[0_10px_30px_-8px_rgba(239,63,51,0.7)] hover:bg-red-500 sm:w-auto sm:px-8">
                ⬇ Install DAG Esports
              </button>
            </>
          ) : ios ? (
            <ol className="mt-3 space-y-3 text-sm text-gray-200">
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black">1</span><span>Open this page in <strong>Safari</strong>.</span></li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black">2</span><span>Tap the <strong>Share</strong> button <span aria-hidden="true">(square with an arrow ↑)</span>.</span></li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-black">3</span><span>Choose <strong>Add to Home Screen</strong>, then open DAG Esports from your home screen.</span></li>
            </ol>
          ) : (
            <p className="mt-3 text-sm text-gray-300">
              In Chrome or Edge, open the browser menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
            </p>
          )}
        </section>

        {/* Alerts */}
        <section className="dag-reveal mt-6 rounded-3xl border border-white/10 bg-[#141011] p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-black uppercase">2 · Alerts</h2>
            {status === 'on' && <span className="rounded-full bg-green-500/15 px-3 py-1 text-[11px] font-black uppercase text-green-300">● On</span>}
          </div>

          {status === 'ios-install-first' && (
            <p className="mt-3 rounded-xl border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-100">
              On iPhone, alerts work only in the installed app. Add DAG Esports to your Home Screen (step 1), open it from there, then come back to this page.
            </p>
          )}
          {status === 'unsupported' && <p className="mt-3 text-sm text-gray-400">This browser can’t show notifications. Try Chrome, Edge, Firefox or the installed app.</p>}
          {status === 'blocked' && (
            <p className="mt-3 rounded-xl border border-red-800/60 bg-red-950/30 p-4 text-sm text-red-100">
              Notifications are blocked for this site. Allow them in your browser’s site settings (the lock icon next to the address), then reload.
            </p>
          )}

          {(status === 'on' || status === 'off' || status === 'loading') && (
            <>
              <fieldset className="mt-5">
                <legend className="text-xs font-black uppercase tracking-widest text-gray-400">Teams</legend>
                <label className="dag-press mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 has-[:checked]:border-red-400 has-[:checked]:bg-red-500/10">
                  <input type="checkbox" checked={allTeams} onChange={() => setTeams(allTeams ? [] : ['*'])} className="h-5 w-5 accent-red-500" />
                  <span className="font-bold">All seven teams</span>
                </label>
                {!allTeams && Object.entries(TEAM_DIVISIONS).map(([division, names]) => (
                  <div key={division} className="mt-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">{division}</p>
                    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                      {names.map((team) => (
                        <label key={team} className="dag-press flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 has-[:checked]:border-red-400 has-[:checked]:bg-red-500/10">
                          <input type="checkbox" checked={teams.includes(team)} onChange={() => setTeams((t) => toggle(t, team))} className="h-5 w-5 accent-red-500" />
                          <span className="text-sm font-bold">{team}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </fieldset>

              <fieldset className="mt-6">
                <legend className="text-xs font-black uppercase tracking-widest text-gray-400">Notify me about</legend>
                <div className="mt-3 space-y-2">
                  {TOPICS.map((topic) => (
                    <label key={topic.key} className="dag-press flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2 has-[:checked]:border-red-400 has-[:checked]:bg-red-500/10">
                      <input type="checkbox" checked={topics.includes(topic.key)} onChange={() => setTopics((t) => toggle(t, topic.key))} className="h-5 w-5 accent-red-500" />
                      <span><span className="block text-sm font-bold">{topic.label}</span><span className="block text-xs text-gray-500">{topic.hint}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={() => { void save(); }} disabled={busy || status === 'loading'}
                  className="dag-press flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-red-600 text-sm font-black uppercase tracking-wide hover:bg-red-500 disabled:opacity-50">
                  {busy ? 'Saving…' : status === 'on' ? 'Save changes' : '🔔 Turn on alerts'}
                </button>
                {status === 'on' && (
                  <button type="button" onClick={() => { void turnOff(); }} disabled={busy}
                    className="dag-press min-h-12 rounded-2xl border border-white/15 px-6 text-sm font-bold text-gray-300 hover:border-red-400 disabled:opacity-50">
                    Turn off
                  </button>
                )}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-gray-600">Alerts are per device. No account or personal details needed — you can turn them off any time.</p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
