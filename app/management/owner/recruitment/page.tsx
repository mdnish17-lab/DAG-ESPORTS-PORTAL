import Link from 'next/link';
import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
import { updateRequest } from '../actions';
export default async function RecruitmentInbox(){
 await requireDagOwner();
 const requests=await (await createClient()).from('dag_portal_requests').select('*').eq('kind','recruitment').order('created_at',{ascending:false}).limit(100);
 const rows=requests.data??[];
 return <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 text-white"><Link href="/management/owner" className="text-red-300">← Organization HQ</Link><h2 className="mt-10 text-2xl font-black">Player recruitment inbox</h2><p className="mt-2 text-sm text-gray-400">Private submissions, latest 100. Status changes do not create player accounts or send emails.</p>{requests.error&&<p role="alert">Unable to load requests.</p>}{!requests.error&&!rows.length&&<p className="mt-4 text-gray-400">No requests yet.</p>}<div className="mt-4 grid gap-3">{rows.map(r=><article key={r.id} className="dag-dashboard-panel"><p className="text-xs uppercase text-red-300">{r.kind} · {new Date(r.created_at).toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur'})}</p><h3 className="mt-2 text-lg font-bold">{r.display_name}</h3><p className="break-all text-sm text-gray-300">{r.email}</p>{r.team&&<p className="mt-2 text-sm">{r.team} · {r.player_role} · {r.player_rank}</p>}<p className="my-3 whitespace-pre-wrap break-words text-sm">{r.details}</p><form action={updateRequest} className="flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id}/><select name="status" defaultValue={r.status} className="rounded-lg border border-white/20 bg-black p-2">{['pending','reviewing','accepted','declined','archived'].map(s=><option key={s}>{s}</option>)}</select><button className="rounded-lg bg-red-800 px-4 py-2">Save status</button></form></article>)}</div></main>;
}
