import Link from 'next/link';
import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
import { ageFromBirthDate } from '../../../../lib/recruitment';
import { INBOX_FILTERS,STATUS_LABELS,isRequestStatus } from '../../../../lib/recruitmentInbox';
import RequestControls from './RequestControls';
export const dynamic='force-dynamic';
const base='/management/owner/recruitment';
const pageSize=30;
export default async function RecruitmentInbox({searchParams}:{searchParams:Promise<{filter?:string;page?:string}>}){
 await requireDagOwner();
 const params=await searchParams;
 const filter=INBOX_FILTERS.find(f=>f.id===params.filter)?.id??'active';
 const requestedPage=Number(params.page);
 const page=Number.isSafeInteger(requestedPage)&&requestedPage>0&&requestedPage<100000?requestedPage:1;
 const db=await createClient();
 let query=db.from('dag_portal_requests').select('id,created_at,display_name,real_name,phone,email,birth_date,team,player_role,player_rank,highest_stars,favourite_heroes,details,status,guardian_consent,mlbb_id,server_id',{count:'exact'}).eq('kind','recruitment');
 if(filter==='active')query=query.neq('status','archived');
 else if(filter==='new')query=query.eq('status','pending');
 else if(filter==='reviewed')query=query.in('status',['reviewing','reviewed']);
 else if(filter!=='all')query=query.eq('status',filter);
 const requests=await query.order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*pageSize,page*pageSize-1);
 const rows=requests.data??[], total=requests.count??0;
 const pages=Math.max(1,Math.ceil(total/pageSize));
 const href=(f:string,p=1)=>base+'?filter='+f+'&page='+p;
 return <main className="mx-auto min-h-screen w-full max-w-6xl px-3 py-6 text-white sm:px-4 sm:py-10">
  <Link href="/management/owner" className="inline-flex min-h-11 items-center text-red-300">← Organization HQ</Link>
  <h1 className="mt-4 text-2xl font-black sm:text-3xl">Player Recruitment Inbox</h1><p className="mt-2 text-sm text-gray-400">Review private applications, archive completed records, or permanently remove them. Changes do not create player accounts or send messages.</p>
  <nav aria-label="Filter applications" className="mt-5 flex flex-wrap gap-2">{INBOX_FILTERS.map(f=><Link key={f.id} href={href(f.id)} aria-current={filter===f.id?'page':undefined} className={'inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-sm font-bold '+(filter===f.id?'border-red-400/70 bg-red-500/15 text-red-200':'border-white/15 text-gray-300')}>{f.label}</Link>)}</nav>
  {requests.error?<p role="alert" className="mt-5 text-red-300">Unable to load requests. Refresh and try again.</p>:<p className="mt-5 text-sm text-gray-400">{total} application{total===1?'':'s'} · Page {page} of {pages}</p>}
  {!requests.error&&!rows.length&&<p className="mt-4 rounded-xl border border-white/10 p-5 text-gray-400">No applications in this view.{page>1&&<> <Link href={href(filter)} className="text-red-300">Back to first page</Link></>}</p>}
  <div className="mt-4 grid gap-4">{rows.map(r=>{const age=r.birth_date?ageFromBirthDate(r.birth_date):null;return <article key={r.id} className="dag-dashboard-panel">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs uppercase text-red-300">Application · {new Date(r.created_at).toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur'})}</p><span className={'rounded-full border px-3 py-1 text-xs font-bold '+(r.status==='pending'?'border-red-400/40 text-red-200':'border-white/15 text-gray-300')}>{isRequestStatus(r.status)?STATUS_LABELS[r.status]:r.status}</span></div>
    <h2 className="mt-2 text-xl font-bold">{r.display_name}</h2><p className="text-sm text-gray-300">{r.real_name||'Real name not provided'}</p>
    <div className="my-3 grid gap-2 text-sm sm:grid-cols-2"><p>Contact: {r.phone?<a className="break-all text-red-300" href={'tel:'+r.phone.replace(/[^+0-9]/g,'')}>{r.phone}</a>:r.email||'Not provided'}</p><p>Birth date: {r.birth_date||'—'} · Age: {age??'—'}</p><p className="break-all">MLBB ID: {r.mlbb_id||'—'}</p><p className="break-all">Server ID: {r.server_id||'—'}</p><p>Team: {r.team}</p><p>Role: {r.player_role}</p><p>Current rank: {r.player_rank}</p><p>Highest stars: {r.highest_stars||'—'}</p><p className="whitespace-pre-wrap break-words sm:col-span-2">Favourite heroes: {r.favourite_heroes||'—'}</p>{r.guardian_consent&&<p>Guardian permission indicated</p>}</div>
    <p className="my-3 whitespace-pre-wrap break-words text-sm">{r.details}</p><Link href={base+'/'+r.id} className="inline-flex min-h-11 items-center text-red-300 underline">View private MLBB screenshots →</Link>
    <RequestControls key={r.id+':'+r.status} id={r.id} name={r.display_name} status={r.status}/>
   </article>})}</div>
  {!requests.error&&pages>1&&<nav aria-label="Application pages" className="mt-6 flex flex-wrap justify-between gap-2">{page>1?<Link href={href(filter,page-1)} className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4">← Previous</Link>:<span/>}{page<pages&&<Link href={href(filter,page+1)} className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4">Next →</Link>}</nav>}
 </main>;
}
