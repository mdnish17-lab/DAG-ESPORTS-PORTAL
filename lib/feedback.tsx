'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * In-page replacement for window.alert / window.confirm.
 *
 *   notify('Saved!', 'success');
 *   if (!(await confirmDialog({ message: 'Delete this?', danger: true }))) return;
 *
 * <FeedbackHost /> is mounted once in the root layout.
 */

export type Tone = 'success' | 'error' | 'info';
type Toast = { id: number; message: string; tone: Tone };
type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};
type PendingConfirm = ConfirmOptions & { resolve: (ok: boolean) => void };
type State = { toasts: Toast[]; confirm: PendingConfirm | null };

let state: State = { toasts: [], confirm: null };
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const setState = (patch: Partial<State>) => { state = { ...state, ...patch }; emit(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getSnapshot = () => state;
const EMPTY: State = { toasts: [], confirm: null };
const getServerSnapshot = () => EMPTY;

function dismiss(id: number) {
  setState({ toasts: state.toasts.filter((toast) => toast.id !== id) });
}

/** Show a short message. Errors stay longer so they can be read on a phone. */
export function notify(message: string, tone: Tone = 'info') {
  const id = nextId++;
  setState({ toasts: [...state.toasts.slice(-3), { id, message, tone }] });
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismiss(id), tone === 'error' ? 9000 : 4500);
  }
}

/** Promise-based confirmation dialog. Resolves false when cancelled or dismissed. */
export function confirmDialog(options: ConfirmOptions | string): Promise<boolean> {
  const opts = typeof options === 'string' ? { message: options } : options;
  // Only one dialog at a time: a newer request cancels the older one.
  state.confirm?.resolve(false);
  return new Promise<boolean>((resolve) => setState({ confirm: { ...opts, resolve } }));
}

function settle(ok: boolean) {
  const pending = state.confirm;
  if (!pending) return;
  setState({ confirm: null });
  pending.resolve(ok);
}

const toneClass: Record<Tone, string> = {
  success: 'border-green-600/70 bg-[#0f1f14] text-green-100',
  error: 'border-red-600/70 bg-[#241010] text-red-100',
  info: 'border-gray-600 bg-[#18161a] text-gray-100',
};
const toneIcon: Record<Tone, string> = { success: '✓', error: '!', info: 'i' };

export default function FeedbackHost() {
  const { toasts, confirm } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const confirmButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!confirm) return;
    confirmButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') settle(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirm]);

  return (
    <>
      <div aria-live="polite" aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:items-end sm:px-5">
        {toasts.map((toast) => (
          <div key={toast.id} role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur animate-fadeIn ${toneClass[toast.tone]}`}>
            <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-black">{toneIcon[toast.tone]}</span>
            <p className="min-w-0 flex-1 whitespace-pre-line break-words leading-5">{toast.message}</p>
            <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss message"
              className="-m-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg opacity-70 hover:opacity-100">×</button>
          </div>
        ))}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
          onClick={(event) => { if (event.target === event.currentTarget) settle(false); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="dag-confirm-title" aria-describedby="dag-confirm-message"
            className="w-full max-w-md rounded-2xl border border-gray-700 bg-[#151215] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl animate-fadeIn sm:p-6">
            <h2 id="dag-confirm-title" className="text-lg font-black text-white">{confirm.title || 'Please confirm'}</h2>
            <p id="dag-confirm-message" className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-300">{confirm.message}</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => settle(false)}
                className="min-h-11 rounded-xl border border-gray-600 px-5 text-sm font-bold text-gray-200 hover:bg-white/5">
                {confirm.cancelLabel || 'Cancel'}
              </button>
              <button type="button" ref={confirmButton} onClick={() => settle(true)}
                className={`min-h-11 rounded-xl px-5 text-sm font-black text-white ${confirm.danger ? 'bg-red-700 hover:bg-red-600' : 'bg-accent hover:brightness-110'}`}>
                {confirm.confirmLabel || (confirm.danger ? 'Delete' : 'Continue')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
