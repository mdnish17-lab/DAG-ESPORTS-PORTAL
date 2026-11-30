import Link from 'next/link';
import Image from 'next/image';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#090808] px-6 py-16 text-center text-white">
      <Image src="/team-logos/dag-esports.webp" alt="" width={110} height={110} className="h-24 w-24 object-contain opacity-80" />
      <p className="mt-6 text-xs font-black uppercase tracking-[0.35em] text-red-300">Error 404</p>
      <h1 className="mt-2 text-3xl font-black uppercase sm:text-4xl">Page not found</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-gray-400">
        This page doesn’t exist or the player has moved teams. Try the home page or pick a team below.
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
        <Link href="/" className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-red-600 px-5 text-sm font-black uppercase hover:bg-red-500">DAG Home</Link>
        <Link href="/roster" className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-700 px-5 text-sm font-black uppercase text-gray-200 hover:border-red-400">Rosters</Link>
      </div>
    </main>
  );
}
