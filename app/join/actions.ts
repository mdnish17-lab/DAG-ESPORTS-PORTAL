'use server';
import { redirect } from 'next/navigation';
import { createPublicClient } from '../../lib/supabase-public';
import { TEAMS } from '../../lib/teamTheme';

export async function submitRequest(form: FormData) {
  const field = (key: string) => String(form.get(key) ?? '').trim();
  const kind = field('kind');
  const dest = kind === 'partnership' ? '/partners' : '/join';
  const fail = () => redirect(dest + '?result=invalid');
  const name=field('display_name'), email=field('email'), details=field('details');
  const team=field('team'), role=field('player_role'), rank=field('player_rank');
  if (field('website_confirm') || !['recruitment','partnership'].includes(kind) || name.length<2 || name.length>80 || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || details.length<10 || details.length>1200 || field('consent')!=='yes') fail();
  if(kind==='recruitment' && (![...TEAMS,'Any team'].includes(team) || !['Jungler','Midlaner','Roamer','Goldlaner','Explaner','Flex'].includes(role) || rank.length<2 || rank.length>60)) fail();
  const {error}=await createPublicClient().from('dag_portal_requests').insert({kind,display_name:name,email,details,consent:true,team:kind==='recruitment'?team:null,player_role:kind==='recruitment'?role:null,player_rank:kind==='recruitment'?rank:null});
  redirect(dest+'?result='+(error?'error':'sent'));
}
