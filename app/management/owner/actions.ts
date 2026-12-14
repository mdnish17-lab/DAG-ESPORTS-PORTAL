'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../lib/require-dag-owner';
import { createClient } from '../../../lib/supabase-server';
const val=(f:FormData,k:string)=>String(f.get(k)??'').trim();
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export async function updateRequest(f:FormData){await requireDagOwner();const id=val(f,'id'),status=val(f,'status');if(!validId(id)||!['pending','reviewing','accepted','declined','archived'].includes(status))throw new Error('Invalid request');const {error}=await (await createClient()).from('dag_portal_requests').update({status}).eq('id',id);if(error)throw new Error('Unable to save status');revalidatePath('/management/owner');}
export async function addPartner(f:FormData){await requireDagOwner();const name=val(f,'name'),category=val(f,'category'),description=val(f,'description'),website=val(f,'website');if(name.length<2||name.length>80||!['Sponsor','Partner'].includes(category)||description.length>300||website.length>500||(website&&!website.startsWith('https://')))throw new Error('Invalid partner');const {error}=await (await createClient()).from('dag_partners').insert({name,category,description,website});if(error)throw new Error('Unable to add partner');revalidatePath('/management/owner');}
export async function changePartner(f:FormData){await requireDagOwner();const id=val(f,'id'),op=val(f,'operation');if(!validId(id)||!['publish','hide'].includes(op))throw new Error('Invalid partner operation');const {error}=await (await createClient()).from('dag_partners').update({published:op==='publish'}).eq('id',id);if(error)throw new Error('Unable to update partner');revalidatePath('/management/owner');revalidatePath('/partners');}
