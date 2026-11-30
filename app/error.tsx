'use client';

import Link from 'next/link';
import { useEffect } from 'react';

/** Shown instead of a blank screen when a page crashes or Supabase fails during rendering. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#090808] px-6 py-16 text-center text-white">
      <p className="text-5xl" aria-hidden="true">⚠</p>
      <h1 className="mt-4 text-2xl font-black uppercase sm:text-3xl">Something went wrong</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-gray-400">
        The page couldn’t load. This is usually a brief connection problem — please try again.
      </p>
      {error.digest && <p className="mt-2 text-xs text-gray-600">Reference: {error.digest}</p>}
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-red-600 px-5 text-sm font-black uppercase hover:bg-red-500">Try again</button>
        <Link href="/" className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-700 px-5 text-sm font-black uppercase text-gray-200 hover:border-red-400">DAG Home</Link>
      </div>
    </main>
  );
}
