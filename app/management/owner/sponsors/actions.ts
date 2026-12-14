'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
const val=(f:FormData,k:string)=>String(f.get(k)??'').trim();
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const validUrl=(s:string)=>{if(!s)return true;try{return s.length<=500 && new URL(s).protocol==='https:'}catch{return false}};
function refresh(){revalidatePath('/management/owner/sponsors');revalidatePath('/management/owner');revalidatePath('/partners');revalidatePath('/');}
export async function saveSponsor(f:FormData){
 await requireDagOwner();const id=val(f,'id'),name=val(f,'name'),category=val(f,'category'),description=val(f,'description'),website=val(f,'website'),logo_url=val(f,'logo_url');
 if((id&&!validId(id))||name.length<2||name.length>80||!['Sponsor','Partner'].includes(category)||description.length>300||!validUrl(website)||!validUrl(logo_url))throw new Error('Invalid sponsor details');
 const db=await createClient();const record={name,category,description,website,logo_url};
 const {error}=id?await db.from('dag_partners').update(record).eq('id',id):await db.from('dag_partners').insert(record);
 if(error)throw new Error('Unable to save sponsor');refresh();
}
export async function setSponsorVisibility(f:FormData){await requireDagOwner();const id=val(f,'id'),op=val(f,'operation');if(!validId(id)||!['publish','hide'].includes(op))throw new Error('Invalid operation');const {error}=await (await createClient()).from('dag_partners').update({published:op==='publish'}).eq('id',id);if(error)throw new Error('Unable to update sponsor');refresh();}
export async function deleteSponsor(f:FormData){await requireDagOwner();const id=val(f,'id');if(!validId(id)||val(f,'confirm')!=='yes')throw new Error('Confirm removal first');const {error}=await (await createClient()).from('dag_partners').delete().eq('id',id);if(error)throw new Error('Unable to remove sponsor');refresh();}
