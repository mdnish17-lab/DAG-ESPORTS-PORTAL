'use client';
import { useRef, useState, type FormEvent } from 'react';
import { ImageUploadField } from '../../../../lib/ImageUploadField';
import SponsorLogo from '../../../../lib/SponsorLogo';
import { saveSponsor, setSponsorVisibility, deleteSponsor } from './actions';
type Sponsor = {id:string;name:string;category:string;description:string;website:string;logo_url:string;published:boolean};
const field='mt-1.5 block w-full min-w-0 p-3 text-sm';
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
 return <form onSubmit={submit} className="sp-card grid gap-4"><input type="hidden" name="id" value={sponsor?.id??''}/><input type="hidden" name="logo_url" value={logo}/><h3>{sponsor?'Edit '+sponsor.name:'Add official sponsor'}</h3><fieldset disabled={busy} className="grid min-w-0 gap-4"><ImageUploadField label="Sponsor logo — upload or paste link" value={logo} onChange={setLogo} onBusyChange={setUploading} kind="screenshot" folder="site/sponsors"/><label>Name<input name="name" required minLength={2} maxLength={80} defaultValue={sponsor?.name} className={field}/></label><label>Category<select name="category" defaultValue={sponsor?.category??'Sponsor'} className={field}><option>Title sponsor</option><option>Sponsor</option><option>Partner</option></select><small className="sp-hint">Title sponsor gets the big card on the home page.</small></label><label>Description<textarea name="description" maxLength={300} defaultValue={sponsor?.description} className={field}/></label><label>Official website (HTTPS, optional)<input name="website" type="url" maxLength={500} defaultValue={sponsor?.website} className={field}/></label><button disabled={busy||uploading} className="min-h-12 bg-accent p-3 font-bold uppercase disabled:opacity-50">{uploading?'Uploading logo…':busy?'Saving…':sponsor?'Save changes':'Add as draft'}</button></fieldset>{message&&<p role="status" className={failed?'text-sm text-red-300':'text-sm text-green-300'}>{message}</p>}</form>;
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
 return <div className="sp-grid"><Editor onSaved={saved}/><div className="sp-card"><h3>Sponsors & partners ({rows.length})</h3><p className="sp-hint">Drafts are private. Publish to show a sponsor on the home page.</p>{message&&<p role="status" className={failed?'mt-3 text-sm text-red-300':'mt-3 text-sm text-green-300'}>{message}</p>}{!rows.length&&<p className="mt-3 text-gray-400">No official sponsors added yet.</p>}{rows.map(s=><article key={s.id} className="sp-row"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><SponsorLogo name={s.name} src={s.logo_url} small/><span className="min-w-0"><b className="block break-all">{s.name}</b><small className="sp-hint">{s.category||'Sponsor'} · <span className={s.published?'sp-live':''}>{s.published?'Published':'Draft'}</span></small></span></div><form onSubmit={e=>mutate(e,'visibility',s.id)}><input type="hidden" name="id" value={s.id}/><input type="hidden" name="operation" value={s.published?'hide':'publish'}/><button disabled={busy!==null} className={(s.published?'sp-btn':'sp-btn p')+' disabled:opacity-50'}>{busy===s.id?'Updating…':s.published?'Unpublish':'Publish to homepage'}</button></form></div><details className="mt-3"><summary className="sp-sum">Edit details or logo</summary><Editor sponsor={s} onSaved={saved}/></details><form onSubmit={e=>mutate(e,'delete',s.id)} className="mt-4 flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={s.id}/><label className="flex items-center gap-2 text-xs text-gray-400"><input type="checkbox" name="confirm" value="yes" required/>Confirm permanent listing removal</label><button disabled={busy!==null} className="sp-btn danger disabled:opacity-50">Remove sponsor</button></form></article>)}</div></div>;
}
