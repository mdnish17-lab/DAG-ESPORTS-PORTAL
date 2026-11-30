'use client';

import { useT } from './i18n';

/** Placeholder cards shown while a team page loads, so the layout does not jump. */
export function CardGridSkeleton({ count = 6, label = 'Loading' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="mt-2 w-full">
      <span className="sr-only">{label}…</span>
      <div className="mb-5 h-6 w-48 animate-pulse rounded bg-white/10" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex animate-pulse flex-col items-center rounded-xl border border-gray-800 bg-[#1e1e1e]/70 p-5">
            <div className="mb-4 h-20 w-20 rounded-full bg-white/10 sm:h-24 sm:w-24" />
            <div className="mb-2 h-4 w-24 rounded bg-white/10" />
            <div className="h-3 w-16 rounded bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex w-full flex-col gap-3">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl border border-gray-800 bg-[#1a1a1a]/70" />
      ))}
    </div>
  );
}

/** Friendly message with a retry button when Supabase cannot be reached. */
export function LoadError({ what, detail, onRetry }: { what: string; detail?: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <div role="alert" className="mt-2 w-full rounded-2xl border border-red-900/60 bg-red-950/20 p-6 text-center">
      <p className="font-bold text-red-200">{t('state.errorTitle', { what })}</p>
      <p className="mt-1 text-sm text-gray-400">{t('state.errorHint')}</p>
      {detail && <p className="mt-2 break-words text-xs text-gray-600">{detail}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry}
          className="mt-4 min-h-11 rounded-xl border border-red-700 px-6 text-sm font-bold text-red-100 hover:bg-red-900/30">
          {t('state.retry')}
        </button>
      )}
    </div>
  );
}
