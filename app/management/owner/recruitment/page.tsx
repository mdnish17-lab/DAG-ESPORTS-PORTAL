import Link from 'next/link';
import { requireApplicationReviewer } from '../../../../lib/require-application-reviewer';
import { createClient } from '../../../../lib/supabase-server';
import { INBOX_FILTERS,KIND_FILTERS } from '../../../../lib/recruitmentInbox';
import ApplicationCard,{type ApplicationRow} from './ApplicationCard';
import './inbox.css';
export const dynamic='force-dynamic';
const base='/management/owner/recruitment';
const pageSize=30;
export default async function RecruitmentInbox({searchParams}:{searchParams:Promise<{filter?:string;page?:string;type?:string}>}){
 const role=await requireApplicationReviewer();
 const params=await searchParams;
 const filter=INBOX_FILTERS.find(f=>f.id===params.filter)?.id??'active';
 const type=KIND_FILTERS.find(k=>k.id===params.type)??KIND_FILTERS[0];
 const requestedPage=Number(params.page);
 const page=Number.isSafeInteger(requestedPage)&&requestedPage>0&&requestedPage<100000?requestedPage:1;
 const db=await createClient();
 let query=db.from('dag_portal_requests').select('id,created_at,kind,status,display_name,real_name,phone,email,birth_date,gender,country,state,town,discord,facebook,instagram,tiktok,threads,occupation,occupation_detail,available_days,available_times,team,player_role,player_rank,highest_stars,favourite_heroes,mlbb_id,server_id,details,achievements,guardian_consent,staff,resume_path,roster_player_id,roster_team',{count:'exact'}).in('kind',[...type.kinds]);
 if(filter==='active')query=query.neq('status','archived');
 else if(filter==='new')query=query.eq('status','pending');
 else if(filter==='reviewed')query=query.in('status',['reviewing','reviewed']);
 else if(filter!=='all')query=query.eq('status',filter);
 const requests=await query.order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*pageSize,page*pageSize-1);
 const rows=(requests.data??[]) as ApplicationRow[], total=requests.count??0;
 const pages=Math.max(1,Math.ceil(total/pageSize));
 const href=(f:string,p=1,t:string=type.id)=>base+'?type='+t+'&filter='+f+'&page='+p;
 return <main className="dag-inbox mx-auto min-h-screen w-full max-w-6xl px-3 py-6 text-white sm:px-4 sm:py-10">
  <Link href={role==='owner'?'/management/owner':'/management'} className="inline-flex min-h-11 items-center text-red-300">← {role==='owner'?'Organization HQ':'Management'}</Link>
  <h1 className="mt-4 text-2xl font-black sm:text-3xl">Application Inbox</h1><p className="mt-2 text-sm text-gray-400">Private applications from players, managers and coaches. Only the owner, managers and coaches can see this page.</p>
  <nav aria-label="Application type" className="tabs kinds mt-5">{KIND_FILTERS.map(k=><Link key={k.id} href={href(filter,1,k.id)} aria-current={type.id===k.id?'page':undefined}>{k.label}</Link>)}</nav>
  <nav aria-label="Filter applications" className="tabs mt-3">{INBOX_FILTERS.map(f=><Link key={f.id} href={href(f.id)} aria-current={filter===f.id?'page':undefined}>{f.label}</Link>)}</nav>
  {requests.error?<p role="alert" className="mt-5 text-red-300">Unable to load requests. Refresh and try again.</p>:<p className="mt-5 text-sm text-gray-400">{total} application{total===1?'':'s'} · Page {page} of {pages}</p>}
  {!requests.error&&!rows.length&&<p className="mt-4 rounded-xl border border-white/10 p-5 text-gray-400">No applications in this view.{page>1&&<> <Link href={href(filter)} className="text-red-300">Back to first page</Link></>}</p>}
  <div className="cards">{rows.map(r=><ApplicationCard key={r.id} r={r} role={role}/>)}</div>
  {!requests.error&&pages>1&&<nav aria-label="Application pages" className="mt-6 flex flex-wrap justify-between gap-2">{page>1?<Link href={href(filter,page-1)} className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4">← Previous</Link>:<span/>}{page<pages&&<Link href={href(filter,page+1)} className="inline-flex min-h-11 items-center rounded-xl border border-white/20 px-4">Next →</Link>}</nav>}
 </main>;
}
