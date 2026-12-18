/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireApplicationReviewer } from '../../../../../lib/require-application-reviewer';
import { createClient } from '../../../../../lib/supabase-server';
import { validApplicationPhoto } from '../../../../../lib/recruitment';
import { APPLICATION_KINDS } from '../../../../../lib/recruitmentInbox';
export const dynamic = 'force-dynamic';

function Shot({ title, src }: { title: string; src: unknown }) {
  const ok = typeof src === 'string' && validApplicationPhoto(src);
  return <section className="mt-8"><h2 className="text-xl font-bold">{title}</h2>
    {ok ? <a href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={title} className="mt-3 max-h-[32rem] max-w-full rounded-2xl border border-white/10 object-contain" /></a> : <p className="mt-3 text-gray-400">Not provided.</p>}
  </section>;
}

export default async function ApplicationPhotos({ params }: { params: Promise<{ id: string }> }) {
  await requireApplicationReviewer();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await (await createClient()).from('dag_portal_requests')
    .select('kind,display_name,profile_photo,hero_photos,statistics_photo,staff_photos,mlbb_id,server_id,resume_path').eq('id', id).in('kind', APPLICATION_KINDS).maybeSingle();
  if (error || !data) notFound();
  const hero = Array.isArray(data.hero_photos) ? data.hero_photos[0] : '';
  const extra = (data.staff_photos ?? {}) as Record<string, unknown>;
  const coach = data.kind === 'coach', manager = data.kind === 'manager';
  return <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 text-white">
    <Link href="/management/owner/recruitment" className="inline-flex min-h-11 items-center text-red-300">← Application Inbox</Link>
    <h1 className="mt-6 text-3xl font-black">{data.display_name} — private {manager ? 'attachments' : 'screenshots'}</h1>
    {data.mlbb_id && <p className="mt-3 break-all text-sm text-gray-300">MLBB ID: {data.mlbb_id} · Server ID: {data.server_id || '—'}</p>}
    {data.resume_path && <a href={`/management/owner/recruitment/${id}/resume`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-orange-400/50 px-4 font-bold text-amber-200">Open resume (PDF) ↗</a>}
    {manager ? <>
      <Shot title="Achievement screenshot" src={extra.achievement} />
      <Shot title="Esports certificate" src={extra.certificate} />
    </> : <>
      <Shot title={coach ? 'MLBB profile' : 'Account profile'} src={data.profile_photo} />
      <Shot title={coach ? 'Hero win rates' : 'Favourite heroes'} src={hero} />
      <Shot title={coach ? 'Battlefield / statistics' : 'Statistics'} src={data.statistics_photo} />
    </>}
  </main>;
}
