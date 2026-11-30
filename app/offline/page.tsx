import Image from 'next/image';

export const metadata = { title: 'Offline', robots: { index: false } };

/** Shown by the installed app when there is no internet connection. */
export default function Offline() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#090808] px-6 text-center text-white">
      <Image src="/team-logos/dag-esports.webp" alt="" width={110} height={110} className="h-24 w-24 rounded-2xl object-contain opacity-80" />
      <h1 className="mt-6 text-2xl font-black uppercase">You’re offline</h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-gray-400">
        No internet connection right now. Pages you opened before still work. Results and rosters will update as soon as you’re back online.
      </p>
      <a href="/" className="mt-8 flex min-h-11 items-center rounded-xl bg-red-600 px-6 text-sm font-black uppercase hover:bg-red-500">Try again</a>
    </main>
  );
}
