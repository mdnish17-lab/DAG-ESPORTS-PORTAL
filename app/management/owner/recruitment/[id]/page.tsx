import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireDagOwner } from '../../../../../lib/require-dag-owner';
import { createClient } from '../../../../../lib/supabase-server';
import { validApplicationPhoto } from '../../../../../lib/recruitment';
export const dynamic='force-dynamic';
export default async function ApplicationPhotos({params}:{params:Promise<{id:string}>}){
 await requireDagOwner();const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const {data,error}=await (await createClient()).from('dag_portal_requests').select('display_name,profile_photo,hero_photos,statistics_photo,mlbb_id,server_id').eq('id',id).eq('kind','recruitment').maybeSingle();
 if(error||!data)notFound();
 const heroes=Array.isArray(data.hero_photos)?data.hero_photos.filter((p:unknown):p is string=>typeof p==='string'&&validApplicationPhoto(p)):[];
 return <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 text-white"><Link href="/management/owner/recruitment" className="text-red-300">← Recruitment Inbox</Link><h1 className="mt-8 text-3xl font-black">{data.display_name} — private MLBB screenshots</h1><p className="mt-3 break-all text-sm text-gray-300">MLBB ID: {data.mlbb_id||'—'} · Server ID: {data.server_id||'—'}</p><h2 className="mt-6 text-xl font-bold">MLBB Account Profile Screenshot</h2>{data.profile_photo&&validApplicationPhoto(data.profile_photo)?<img src={data.profile_photo} alt="MLBB account profile screenshot" className="mt-3 max-h-96 max-w-full rounded-2xl object-contain"/>:<p className="mt-3 text-gray-400">No account profile screenshot provided.</p>}<h2 className="mt-8 text-xl font-bold">Favourite Hero Screenshot from MLBB Account</h2>{heroes.length?<div className="mt-3 grid gap-4 sm:grid-cols-2">{heroes.map((h:string,i:number)=><img key={i} src={h} alt={'Favourite hero screenshot '+(i+1)} className="w-full rounded-xl object-contain"/>)}</div>:<p className="mt-3 text-gray-400">No hero screenshot provided.</p>}<h2 className="mt-8 text-xl font-bold">MLBB Account Statistics Screenshot</h2>{data.statistics_photo&&validApplicationPhoto(data.statistics_photo)?<img src={data.statistics_photo} alt="MLBB account statistics screenshot" className="mt-3 max-h-96 max-w-full rounded-2xl object-contain"/>:<p className="mt-3 text-gray-400">No statistics screenshot provided.</p>}</main>;
}
