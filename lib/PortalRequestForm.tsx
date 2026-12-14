'use client';
import { useRef,useState,type FormEvent } from 'react';
import { submitRequest } from '../app/join/actions';
import { TEAM_DIVISIONS } from './teamTheme';
import { RANK_GROUPS, PLAYER_ROLES, malaysiaToday, ageFromBirthDate, HERO_PHOTO_LIMIT, PHOTO_CHAR_LIMIT } from './recruitment';
const input='mt-2 w-full rounded-xl border border-white/15 bg-black/40 p-3 text-white';
async function preparePhoto(file:File):Promise<string>{
 if(!file.type.startsWith('image/'))throw new Error('Choose an image file.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight)throw new Error('Unable to read image.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Image processing unavailable.');
  for(const max of [720,540,400,280]){
   const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const quality of [.82,.65,.48]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=PHOTO_CHAR_LIMIT)return data;}
  }
  throw new Error('Image too large after compression.');
 }finally{URL.revokeObjectURL(url);}
}
export default function PortalRequestForm({kind:_,result:_result}:{kind:'recruitment';result?:string}){
 const [dob,setDob]=useState(''),[profile,setProfile]=useState(''),[heroes,setHeroes]=useState<string[]>([]),[busy,setBusy]=useState(false),[processing,setProcessing]=useState(false),[message,setMessage]=useState(''),[success,setSuccess]=useState(false);
 const locked=useRef(false),photoLock=useRef(false);
 const age=ageFromBirthDate(dob);
 async function images(files:FileList|null,which:'profile'|'heroes'){
  if(!files?.length||photoLock.current||locked.current)return;
  photoLock.current=true;setProcessing(true);setMessage('');
  try{if(which==='profile')setProfile(await preparePhoto(files[0]));else{const available=HERO_PHOTO_LIMIT-heroes.length;if(files.length>available)throw new Error('Choose up to '+available+' more hero photos.');const next=await Promise.all(Array.from(files).map(preparePhoto));setHeroes(old=>[...old,...next].slice(0,HERO_PHOTO_LIMIT));}}
  catch(e){setMessage(e instanceof Error?e.message:'Unable to process images.');}
  finally{photoLock.current=false;setProcessing(false);}
 }
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(locked.current||photoLock.current)return;
  const form=e.currentTarget,data=new FormData(form);data.set('profile_photo',profile);heroes.forEach(h=>data.append('hero_photo',h));
  locked.current=true;setBusy(true);setMessage('');
  try{const r=await submitRequest(data);setSuccess(r.ok);setMessage(r.message);if(r.ok){form.reset();setDob('');setProfile('');setHeroes([]);}}
  catch{setMessage('Application could not be sent. Please try again.');}
  finally{locked.current=false;setBusy(false);}
 }
 if(success)return <div role="status" className="mt-6 rounded-3xl border border-green-500/40 bg-green-950/30 p-6"><h2 className="text-2xl font-black">Application received</h2><p className="mt-3 text-green-200">{message}</p><button type="button" onClick={()=>{setSuccess(false);setMessage('');}} className="mt-5 rounded-lg border border-white/20 p-3">Submit another application</button></div>;
 return <form onSubmit={submit} className="mt-6 rounded-3xl border border-white/10 bg-[#191414] p-5 sm:p-8"><fieldset disabled={busy} className="grid min-w-0 gap-5">
  <input type="hidden" name="kind" value="recruitment"/>
  <label className="hidden" aria-hidden="true">Leave blank<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label>
  <h2 className="text-xl font-black">Personal information</h2>
  <label>Real name<input className={input} name="real_name" autoComplete="name" required/></label>
  <label>In-game name (IGN)<input className={input} name="display_name" required/></label>
  <label>Phone number / WhatsApp<input className={input} name="phone" type="tel" autoComplete="tel" placeholder="+60..." required/></label>
  <div className="grid gap-4 sm:grid-cols-2"><label>Date of birth<input className={input} name="birth_date" type="date" value={dob} onChange={e=>setDob(e.target.value)} max={malaysiaToday()} required/></label><label>Age (calculated automatically)<output className={input+' block'}>{age===null?'—':age+' years'}</output></label></div>
  <h2 className="border-t border-white/10 pt-5 text-xl font-black">MLBB player information</h2>
  <div className="grid gap-4 sm:grid-cols-2">
   <label>MLBB ID<input className={input} name="mlbb_id" inputMode="numeric" pattern="[0-9]+" placeholder="e.g. 123456789" required/></label>
   <label>Server ID<input className={input} name="server_id" inputMode="numeric" pattern="[0-9]+" placeholder="e.g. 1234" required/></label>
  </div>
  <p className="text-xs text-gray-400">Find your ID and server on your MLBB profile, e.g. 123456789 (1234).</p>
  <div><label className="block">MLBB Account Profile Screenshot (optional)<input type="file" accept="image/*" disabled={processing} className={input} onChange={e=>{void images(e.target.files,'profile');e.target.value='';}}/></label><p className="mt-1 text-xs text-gray-400">Upload a screenshot of your in-game account profile showing your IGN, ID and server. Do not upload a selfie or login credentials.</p>{profile&&<div className="mt-3 flex items-center gap-3"><img src={profile} alt="MLBB account profile screenshot preview" className="max-h-64 w-full max-w-sm rounded-xl border border-white/20 object-contain"/><button type="button" onClick={()=>setProfile('')} className="text-sm text-red-300">Remove screenshot</button></div>}</div>

  <div className="grid gap-4 sm:grid-cols-2">
   <label>Preferred team<select name="team" className={input} required><option value="Any team">Any team</option>{Object.entries(TEAM_DIVISIONS).map(([division,teams])=><optgroup key={division} label={division}>{teams.map(t=><option key={t}>{t}</option>)}</optgroup>)}</select></label>
   <label>Main role<select name="player_role" className={input} required><option value="">Select role</option>{PLAYER_ROLES.map(r=><option key={r}>{r}</option>)}</select></label>
   <label>Current rank<select name="player_rank" className={input} required><option value="">Select current rank</option>{RANK_GROUPS.map(g=><optgroup key={g.label} label={g.label}>{g.ranks.map(r=><option key={r}>{r}</option>)}</optgroup>)}</select></label>
   <label>Highest rank (stars)<input className={input} name="highest_stars" inputMode="numeric" pattern="[0-9]*" placeholder="e.g. 150"/></label>
  </div>
  <label>Favourite heroes (type hero names)<textarea className={input} name="favourite_heroes" rows={3} placeholder="e.g. Fanny, Chou, Mathilda"/></label>
  <div><label className="block">Favourite Hero Screenshots from MLBB Account (optional)<input type="file" accept="image/*" multiple disabled={processing||heroes.length>=HERO_PHOTO_LIMIT} className={input} onChange={e=>{void images(e.target.files,'heroes');e.target.value='';}}/></label><p className="mt-1 text-xs text-gray-400">{heroes.length} / {HERO_PHOTO_LIMIT} screenshots. Upload your in-game favourite heroes or hero statistics page. Images are compressed and kept private.</p><div className="mt-3 grid grid-cols-3 gap-2">{heroes.map((h,i)=><div key={i}><img src={h} alt={'MLBB hero screenshot '+(i+1)} className="h-24 w-full rounded-lg object-contain"/><button type="button" onClick={()=>setHeroes(old=>old.filter((_,j)=>j!==i))} className="text-xs text-red-300">Remove</button></div>)}</div></div>
  <label>Experience and availability<textarea className={input} name="details" rows={5}/></label>
  <label className="flex items-start gap-3 text-sm leading-6 text-gray-300"><input name="consent" value="yes" type="checkbox" required className="mt-1 size-5 shrink-0"/>I agree that DAG may store my contact details, birth date and MLBB account details and screenshots privately to review my application and contact me. Do not upload identity documents, passwords or other sensitive information.</label>
  {age!==null&&age<18&&<label className="flex items-start gap-3 text-sm text-gray-300"><input type="checkbox" name="guardian_consent" value="yes" required className="mt-1 size-5 shrink-0"/>My parent or legal guardian has given permission for this application and the use of these details.</label>}
  {message&&<p role="alert" className="rounded-lg border border-red-500/30 p-3 text-sm text-red-200">{message}</p>}
  <button disabled={busy||processing} className="min-h-12 rounded-xl bg-red-700 px-5 py-3 font-bold hover:bg-red-600 disabled:opacity-50">{processing?'Preparing screenshots…':busy?'Submitting…':'Submit application'}</button>
 </fieldset></form>;
}
