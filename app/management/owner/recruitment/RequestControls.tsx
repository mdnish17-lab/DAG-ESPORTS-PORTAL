'use client';
import { useRef,useState } from 'react';
import { useRouter } from 'next/navigation';
import { confirmDialog,notify } from '../../../../lib/feedback';
import { REQUEST_STATUSES,STATUS_LABELS,isRequestStatus } from '../../../../lib/recruitmentInbox';
import { updateRequest,deleteRequest } from '../actions';
const btn='min-h-11 rounded-xl border px-3 py-2 text-sm font-bold disabled:opacity-50';
export default function RequestControls({id,name,status,canDelete=true}:{id:string;name:string;status:string;canDelete?:boolean}){
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 const lock=useRef(false);
 const [selected,setSelected]=useState(status);
 const [removed,setRemoved]=useState(false);
 async function run(target:string){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  try{
   if(target==='delete'){
    const yes=await confirmDialog({title:'Permanently delete application?',message:'Delete the application from '+name+' including contact information and uploaded screenshots? This cannot be undone from the portal. Existing team rosters are not affected.',confirmLabel:'Delete permanently',danger:true});
    if(!yes)return;
    const result=await deleteRequest(id,true);notify(result.message,result.ok?'success':'error');if(result.ok){setRemoved(true);router.refresh();}
   }else{
    const result=await updateRequest(id,target);notify(result.message,result.ok?'success':'error');if(result.ok){setSelected(target);router.refresh();}
   }
  }catch{notify('Unable to complete the action. Refresh the inbox and try again.','error');}
  finally{lock.current=false;setBusy(false);}
 }
 if(removed)return <p role="status" className="text-sm text-green-300">Application deleted.</p>;
 return <div className="mt-4 grid gap-3 border-t border-white/10 pt-4">
  <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
   {status==='pending'||status==='reviewing'?<button type="button" disabled={busy} onClick={()=>void run('reviewed')} className={btn+' border-emerald-400/35 text-emerald-200'}>Mark as reviewed</button>:null}
   {status==='archived'?<button type="button" disabled={busy} onClick={()=>void run('reviewed')} className={btn+' border-amber-400/35 text-amber-200'}>Restore to inbox</button>:<button type="button" disabled={busy} onClick={()=>void run('archived')} className={btn+' border-white/20 text-gray-200'}>Archive</button>}
   {canDelete&&<button type="button" disabled={busy} onClick={()=>void run('delete')} className={btn+' border-red-500/40 text-red-300'}>Delete permanently</button>}
  </div>
  <form onSubmit={e=>{e.preventDefault();void run(selected);}} className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
   <label className="sr-only" htmlFor={'status-'+id}>Application status</label><select id={'status-'+id} disabled={busy} value={selected} onChange={e=>setSelected(e.target.value)} className="min-h-11 min-w-0 rounded-xl border border-white/20 bg-black px-3 text-sm">{REQUEST_STATUSES.map(s=><option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select>
   <button type="submit" disabled={busy||!isRequestStatus(selected)||selected===status} className={btn+' border-red-800 bg-red-800 text-white'}>{busy?'Saving…':'Save status'}</button>
  </form>
 </div>;
}
