'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
const val=(f:FormData,k:string)=>String(f.get(k)??'').trim();
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const validUrl=(s:string)=>{if(!s)return true;try{return s.length<=500 && new URL(s).protocol==='https:' && !/\s/.test(s)}catch{return false}};
const columns='id,name,category,description,website,logo_url,published';
function refresh(){revalidatePath('/management/owner/sponsors');revalidatePath('/management/owner');revalidatePath('/partners');revalidatePath('/');}
export async function saveSponsor(f:FormData){
 await requireDagOwner();const id=val(f,'id'),name=val(f,'name'),category=val(f,'category'),description=val(f,'description'),website=val(f,'website'),logo_url=val(f,'logo_url');
 if((id&&!validId(id))||name.length<2||name.length>80||!['Sponsor','Partner'].includes(category)||description.length>300||!validUrl(website)||!validUrl(logo_url))return {ok:false as const,message:'Check the name and HTTPS links.'};
 const db=await createClient();const record={name,category,description,website,logo_url};
 if(!id){
   const {data:existing,error:lookupError}=await db.from('dag_partners').select(columns).eq('name',name).order('created_at',{ascending:true}).limit(1).maybeSingle();
   if(lookupError){console.error('Sponsor lookup failed',lookupError.code);return {ok:false as const,message:'Unable to check existing sponsors.'};}
   if(existing){const {data:list,error:listError}=await db.from('dag_partners').select(columns).order('name');return {ok:true as const,sponsor:existing,list:listError?null:list,message:'This sponsor already exists. Edit its details below rather than adding another copy.'};}
 }
 const {data,error}=id?await db.from('dag_partners').update(record).eq('id',id).select(columns).single():await db.from('dag_partners').insert(record).select(columns).single();
 if(error||!data){console.error('Sponsor save failed',error?.code);return {ok:false as const,message:'Unable to save sponsor. Please check your details and try again.'};}
 refresh();return {ok:true as const,sponsor:data,list:null,message:id?'Sponsor changes saved.':'Sponsor draft saved. Publish it below when ready.'};
}
export async function setSponsorVisibility(f:FormData){await requireDagOwner();const id=val(f,'id'),op=val(f,'operation');if(!validId(id)||!['publish','hide'].includes(op))return {ok:false as const,message:'Invalid operation.'};const {data,error}=await (await createClient()).from('dag_partners').update({published:op==='publish'}).eq('id',id).select(columns).single();if(error||!data)return {ok:false as const,message:'Unable to update sponsor.'};refresh();return {ok:true as const,sponsor:data,message:op==='publish'?'Sponsor published to homepage.':'Sponsor hidden from homepage.'};}
export async function deleteSponsor(f:FormData){await requireDagOwner();const id=val(f,'id');if(!validId(id)||val(f,'confirm')!=='yes')return {ok:false as const,message:'Confirm removal first.'};const {data,error}=await (await createClient()).from('dag_partners').delete().eq('id',id).select('id').single();if(error||!data)return {ok:false as const,message:'Unable to remove sponsor.'};refresh();return {ok:true as const,id:data.id,message:'Sponsor removed.'};}
