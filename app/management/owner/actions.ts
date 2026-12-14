'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../lib/require-dag-owner';
import { createClient } from '../../../lib/supabase-server';
const val=(f:FormData,k:string)=>String(f.get(k)??'').trim();
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export async function updateRequest(f:FormData){await requireDagOwner();const id=val(f,'id'),status=val(f,'status');if(!validId(id)||!['pending','reviewing','accepted','declined','archived'].includes(status))throw new Error('Invalid request');const {error}=await (await createClient()).from('dag_portal_requests').update({status}).eq('id',id);if(error)throw new Error('Unable to save status');revalidatePath('/management/owner');revalidatePath('/management/owner/recruitment');}
