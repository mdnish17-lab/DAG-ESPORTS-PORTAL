'use client';
import { useRef, useState, type FormEvent } from 'react';
import { ImageUploadField } from '../../../../lib/ImageUploadField';
import SponsorLogo from '../../../../lib/SponsorLogo';
import { saveSponsor, setSponsorVisibility, deleteSponsor } from './actions';
type Sponsor = {id:string;name:string;category:string;description:string;website:string;logo_url:string;published:boolean};
const field='mt-1 block min-h-12 min-w-0 max-w-full w-full rounded-lg border border-white/20 bg-black p-3 text-sm';
function Editor({sponsor,onSaved}:{sponsor?:Sponsor;onSaved:(s:Sponsor,list:Sponsor[]|null)=>void}){
 const [logo,setLogo]=useState(sponsor?.logo_url??'');
 const [uploading,setUploading]=useState(false);
 const [busy,setBusy]=useState(false);
 const lock=useRef(false);
 const [message,setMessage]=useState('');
 const [failed,setFailed]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current||uploading)return;
  const form=e.currentTarget, data=new FormData(form);
  lock.current=true;setBusy(true);setMessage('');
  try{const result=await saveSponsor(data);setFailed(!result.ok);setMessage(result.message);if(result.ok){onSaved(result.sponsor,result.list);if(!sponsor){form.reset();setLogo('');}}}
  catch{setFailed(true);setMessage('Save failed. Refresh the page to check existing drafts before retrying.');}
  finally{lock.current=false;setBusy(false);}
 }
 return <form onSubmit={submit} className="dag-dashboard-panel mt-4 grid gap-4"><input type="hidden" name="id" value={sponsor?.id??''}/><input type="hidden" name="logo_url" value={logo}/><h2 className="text-xl font-bold">{sponsor?'Edit '+sponsor.name:'Add official sponsor'}</h2><fieldset disabled={busy} className="grid min-w-0 gap-4"><ImageUploadField label="Sponsor logo — upload or paste link" value={logo} onChange={setLogo} onBusyChange={setUploading} kind="screenshot" folder="site/sponsors"/><label>Name<input name="name" required minLength={2} maxLength={80} defaultValue={sponsor?.name} className={field}/></label><label>Category<select name="category" defaultValue={sponsor?.category??'Sponsor'} className={field}><option>Sponsor</option><option>Partner</option></select></label><label>Description<textarea name="description" maxLength={300} defaultValue={sponsor?.description} className={field}/></label><label>Official website (HTTPS, optional)<input name="website" type="url" maxLength={500} defaultValue={sponsor?.website} className={field}/></label><button disabled={busy||uploading} className="rounded-lg bg-red-800 p-3 font-bold disabled:opacity-50">{uploading?'Uploading logo…':busy?'Saving…':sponsor?'Save changes':'Add as draft'}</button></fieldset>{message&&<p role="status" className={failed?'text-sm text-red-300':'text-sm text-green-300'}>{message}</p>}</form>;
}
export default function SponsorEditor({sponsors}:{sponsors:Sponsor[]}){
 const [rows,setRows]=useState(sponsors);
 const [busy,setBusy]=useState<string|null>(null);
 const lock=useRef(false);
 const [message,setMessage]=useState('');
 const [failed,setFailed]=useState(false);
 function saved(s:Sponsor,list:Sponsor[]|null=null){setRows(old=>list??[...old.filter(x=>x.id!==s.id),s].sort((a,b)=>a.name.localeCompare(b.name)));}
 async function mutate(e:FormEvent<HTMLFormElement>,operation:'visibility'|'delete',id:string){
  e.preventDefault();if(lock.current)return;const data=new FormData(e.currentTarget);
  lock.current=true;setBusy(id);setMessage('');
  try{if(operation==='visibility'){const r=await setSponsorVisibility(data);setFailed(!r.ok);setMessage(r.message);if(r.ok)saved(r.sponsor);}else{const r=await deleteSponsor(data);setFailed(!r.ok);setMessage(r.message);if(r.ok)setRows(old=>old.filter(x=>x.id!==r.id));}}
  catch{setFailed(true);setMessage('Unable to complete this action. Refresh before retrying.');}
  finally{lock.current=false;setBusy(null);}
 }
 return <><Editor onSaved={saved}/><div className="mt-8"><h2 className="text-2xl font-black">Existing sponsors & partners ({rows.length})</h2><p className="mt-2 text-sm text-gray-400">Drafts are saved privately. Publish a listing to show it on the homepage.</p>{message&&<p role="status" className={failed?'mt-3 text-sm text-red-300':'mt-3 text-sm text-green-300'}>{message}</p>}{!rows.length&&<p className="mt-3 text-gray-400">No official sponsors added yet.</p>}{rows.map(s=><article key={s.id} className="mt-4 rounded-2xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><SponsorLogo name={s.name} src={s.logo_url} small/><span className="min-w-0 break-all font-bold">{s.name} · {s.published?'Published':'Draft'}</span></div><form onSubmit={e=>mutate(e,'visibility',s.id)}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="operation" value={s.published?'hide':'publish'}/><button disabled={busy!==null} className="min-h-11 rounded-lg border border-amber-400/40 px-4 py-2 text-amber-200 disabled:opacity-50">{busy===s.id?'Updating…':s.published?'Unpublish':'Publish to homepage'}</button></form></div><details className="mt-3"><summary className="min-h-11 cursor-pointer py-3 text-sm text-red-300">Edit sponsor details or logo</summary><Editor sponsor={s} onSaved={saved}/></details><form onSubmit={e=>mutate(e,'delete',s.id)} className="mt-4 flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={s.id}/><label className="flex items-center gap-2 text-xs text-gray-400"><input type="checkbox" name="confirm" value="yes" required/>Confirm permanent listing removal</label><button disabled={busy!==null} className="min-h-11 rounded-lg border border-red-500/40 px-3 py-2 text-xs text-red-300 disabled:opacity-50">Remove sponsor</button></form></article>)}</div></>;
}
