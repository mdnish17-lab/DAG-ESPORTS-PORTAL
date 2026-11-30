/** Instant feedback while a server-rendered page (home, player profile, management) loads. */
export default function Loading() {
  return (
    <main role="status" aria-label="Loading" className="flex min-h-screen flex-col items-center bg-[#090808] px-4 pt-10 text-white sm:pt-16">
      <span className="sr-only">Loading…</span>
      <div className="w-full max-w-5xl animate-pulse">
        <div className="mx-auto h-48 rounded-3xl border border-white/5 bg-white/[0.04] sm:h-64" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-11 rounded-xl bg-white/[0.05]" />)}
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-40 rounded-2xl bg-white/[0.04]" />)}
        </div>
      </div>
    </main>
  );
}
