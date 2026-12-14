import Link from 'next/link';
import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
import SponsorEditor from './SponsorEditor';
export const dynamic = 'force-dynamic';
export default async function SponsorManagement(){
 await requireDagOwner();
 const {data,error}=await (await createClient()).from('dag_partners').select('id,name,category,description,website,logo_url,published').order('name');
 return <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 text-white"><Link href="/management/owner" className="text-red-300">← Organization HQ</Link><p className="mt-8 text-xs font-bold uppercase tracking-widest text-amber-300">Owner only / Public showcase</p><h1 className="mt-2 text-4xl font-black">Sponsor Management</h1><p className="mt-3 text-sm text-gray-400">Manage confirmed official sponsors and partners. Published listings appear on the homepage; drafts remain hidden.</p>{error?<p role="alert" className="mt-6 text-red-300">Unable to load sponsor records. Check database setup.</p>:<SponsorEditor sponsors={data??[]}/>}</main>;
}
