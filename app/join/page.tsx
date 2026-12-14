import Link from 'next/link';
import PortalRequestForm from '../../lib/PortalRequestForm';
export default async function JoinPage({searchParams}:{searchParams:Promise<{result?:string}>}) {
 const {result}=await searchParams;
 return <main className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-8 pt-6 sm:pb-32 sm:pt-10 text-white"><Link href="/" className="text-sm text-red-300">← DAG Home</Link><p className="mt-8 text-xs font-bold uppercase tracking-[.25em] text-red-400">Recruitment / MLBB</p><h1 className="mt-3 text-3xl font-black sm:text-6xl">Join the next generation.</h1><p className="mt-4 text-gray-300">Apply to one of our eight teams. Applications are reviewed privately by the organization owner; submitting does not guarantee a roster spot.</p><PortalRequestForm kind="recruitment" result={result}/></main>;
}
