'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../lib/require-dag-owner';
import { createClient } from '../../../lib/supabase-server';
import { isRequestStatus, APPLICATION_KINDS } from '../../../lib/recruitmentInbox';
import { RESUME_BUCKET } from '../../../lib/applications';
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
function refresh(id:string){revalidatePath('/management/owner');revalidatePath('/management/owner/recruitment');revalidatePath('/management/owner/recruitment/'+id);}
export async function updateRequest(id:string,status:string){
 await requireDagOwner();
 if(!validId(id)||!isRequestStatus(status))return {ok:false as const,message:'Invalid application or status.'};
 const {data,error}=await (await createClient()).from('dag_portal_requests').update({status}).eq('id',id).in('kind',APPLICATION_KINDS).select('id').maybeSingle();
 if(error||!data)return {ok:false as const,message:'Unable to save application status.'};
 refresh(id);return {ok:true as const,message:'Application status updated.'};
}
export async function deleteRequest(id:string,confirmed:boolean){
 await requireDagOwner();
 if(!validId(id)||confirmed!==true)return {ok:false as const,message:'Confirm permanent deletion first.'};
 const db=await createClient();
 const {data,error}=await db.from('dag_portal_requests').delete().eq('id',id).in('kind',APPLICATION_KINDS).select('id,resume_path').maybeSingle();
 if(error||!data)return {ok:false as const,message:'Unable to delete application.'};
 if(data.resume_path)await db.storage.from(RESUME_BUCKET).remove([data.resume_path]);
 refresh(id);return {ok:true as const,message:'Application and its uploaded files deleted.'};
}
