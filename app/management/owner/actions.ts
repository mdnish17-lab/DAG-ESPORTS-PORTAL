'use server';
import { revalidatePath } from 'next/cache';
import { requireDagOwner } from '../../../lib/require-dag-owner';
import { requireApplicationReviewer } from '../../../lib/require-application-reviewer';
import { createClient } from '../../../lib/supabase-server';
import { isRequestStatus, APPLICATION_KINDS } from '../../../lib/recruitmentInbox';
import { RESUME_BUCKET, ROSTER_ROLES, ROSTER_TEAMS } from '../../../lib/applications';
const validId=(id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
function refresh(id:string){revalidatePath('/management/owner');revalidatePath('/management/owner/recruitment');revalidatePath('/management/owner/recruitment/'+id);}
export async function updateRequest(id:string,status:string){
 await requireApplicationReviewer();
 if(!validId(id)||!isRequestStatus(status))return {ok:false as const,message:'Invalid application or status.'};
 const {data,error}=await (await createClient()).from('dag_portal_requests').update({status}).eq('id',id).in('kind',APPLICATION_KINDS).select('id').maybeSingle();
 if(error||!data)return {ok:false as const,message:'Unable to save application status.'};
 refresh(id);revalidatePath('/management');return {ok:true as const,message:'Application status updated.'};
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
export async function addToRoster(id:string,d:{team:string;role:string;ign:string;full_name:string;date_of_birth:string;stay:string;mlbb_id:string;mlbb_server:string;main_hero:string;achievements:string}){
 const me=await requireApplicationReviewer();
 if(me==='coach')return {ok:false as const,message:'Only a manager or the owner can add people to a roster.'};
 const t=(v:unknown,max=5000)=>String(v??'').trim().slice(0,max);
 if(!validId(id))return {ok:false as const,message:'Invalid application.'};
 if(!(ROSTER_TEAMS as readonly string[]).includes(d.team))return {ok:false as const,message:'Choose the team.'};
 if(!(ROSTER_ROLES as readonly string[]).includes(d.role))return {ok:false as const,message:'Choose the roster role.'};
 if(!t(d.ign))return {ok:false as const,message:'IGN is required.'};
 const dob=t(d.date_of_birth,10);
 if(dob&&!/^\d{4}-\d{2}-\d{2}$/.test(dob))return {ok:false as const,message:'Check the date of birth.'};
 const mlbb=t(d.mlbb_id,20).replace(/\D/g,''),server=t(d.mlbb_server,10).replace(/\D/g,'');
 const {data,error}=await (await createClient()).rpc('add_application_to_roster',{p_request:id,p_team:d.team,p_role:d.role,p_ign:t(d.ign,60),p_full_name:t(d.full_name,120),p_dob:dob||null,p_stay:t(d.stay,200),p_mlbb_id:mlbb,p_server:server,p_main_hero:t(d.main_hero,60),p_achievements:t(d.achievements)});
 if(error){console.error('addToRoster',error.code,error.message);return {ok:false as const,message:error.code==='23505'?'This applicant is already on a roster.':error.code==='22023'?error.message:'Could not add to the roster. Refresh and try again.'};}
 refresh(id);revalidatePath('/');revalidatePath('/roster');
 return {ok:true as const,message:t(d.ign)+' added to '+d.team+'.',playerId:Number(data)};
}
