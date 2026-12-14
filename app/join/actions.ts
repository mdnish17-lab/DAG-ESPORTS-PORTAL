'use server';
import { createPublicClient } from '../../lib/supabase-public';
import { TEAMS } from '../../lib/teamTheme';
import { MLBB_RANKS, PLAYER_ROLES, ageFromBirthDate, HERO_PHOTO_LIMIT, validApplicationPhoto } from '../../lib/recruitment';

export async function submitRequest(form: FormData) {
 const field=(key:string)=>String(form.get(key)??'').trim();
 const invalid=(message:string)=>({ok:false as const,message});
 const display_name=field('display_name'), real_name=field('real_name'), phone=field('phone'), birth_date=field('birth_date'), details=field('details'), team=field('team'), player_role=field('player_role'), player_rank=field('player_rank'), highest_stars=field('highest_stars'), favourite_heroes=field('favourite_heroes'), profile_photo=field('profile_photo');
 const mlbb_id=field('mlbb_id'), server_id=field('server_id');
 const age=ageFromBirthDate(birth_date);
 const hero_photos=form.getAll('hero_photo').map(v=>String(v)).filter(Boolean);
 const statistics_photo=field('statistics_photo');
 if(field('website_confirm')||field('consent')!=='yes'||!display_name||!real_name||!phone||age===null)return invalid('Please complete your name, IGN, phone number, birth date and consent.');
 if(!/^[+\d\s().-]+$/.test(phone)||!/[0-9]/.test(phone))return invalid('Please enter a valid contact phone number.');
 if(age<18 && field('guardian_consent')!=='yes')return invalid('Parent or guardian permission is required for applicants under 18.');
 if(![...TEAMS,'Any team'].includes(team)||!PLAYER_ROLES.includes(player_role)||!MLBB_RANKS.includes(player_rank))return invalid('Please select your team, role and current rank.');
 if(!/^\d+$/.test(mlbb_id)||!/^\d+$/.test(server_id))return invalid('Enter your MLBB ID and Server ID using digits only.');
 if(highest_stars&&!/^\d+$/.test(highest_stars))return invalid('Highest rank stars must be a whole number.');
 if((profile_photo&&!validApplicationPhoto(profile_photo))||(statistics_photo&&!validApplicationPhoto(statistics_photo))||hero_photos.length>HERO_PHOTO_LIMIT||hero_photos.some(p=>!validApplicationPhoto(p)))return invalid('Please choose supported images and allow them to finish processing.');
 const {error}=await createPublicClient().from('dag_portal_requests').insert({kind:'recruitment',display_name,real_name,phone,birth_date,details,consent:true,guardian_consent:age<18,team,player_role,player_rank,highest_stars,favourite_heroes,profile_photo,hero_photos,statistics_photo,mlbb_id,server_id});
 if(error){console.error('Recruitment submission failed',error.code);return invalid('Unable to submit the application. Please try again.');}
 return {ok:true as const,message:'Application received. DAG management may contact you by phone or WhatsApp.'};
}
