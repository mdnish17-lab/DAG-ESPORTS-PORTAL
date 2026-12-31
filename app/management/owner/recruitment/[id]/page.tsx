/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireApplicationReviewer } from '../../../../../lib/require-application-reviewer';
import { createClient } from '../../../../../lib/supabase-server';
import { validApplicationPhoto } from '../../../../../lib/recruitment';
import { APPLICATION_KINDS } from '../../../../../lib/recruitmentInbox';
import ManagementPage from '../../../ManagementPage';
export const dynamic = 'force-dynamic';

function Shot({ title, src }: { title: string; src: unknown }) {
  const ok = typeof src === 'string' && validApplicationPhoto(src);
  return <section className="sp-card"><h3>{title}</h3>
    {ok ? <a href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={title} className="mt-3 max-h-[32rem] max-w-full rounded-xl object-contain" style={{ border: '1px solid var(--line)' }} /></a> : <p className="sp-hint">Not provided.</p>}
  </section>;
}

export default async function ApplicationPhotos({ params }: { params: Promise<{ id: string }> }) {
  const role = await requireApplicationReviewer();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data, error } = await (await createClient()).from('dag_portal_requests')
    .select('kind,display_name,profile_photo,hero_photos,statistics_photo,staff_photos,mlbb_id,server_id,resume_path').eq('id', id).in('kind', APPLICATION_KINDS).maybeSingle();
  if (error || !data) notFound();
  const hero = Array.isArray(data.hero_photos) ? data.hero_photos[0] : '';
  const extra = (data.staff_photos ?? {}) as Record<string, unknown>;
  const coach = data.kind === 'coach', manager = data.kind === 'manager';
  return <ManagementPage current="/management/owner/recruitment" isOwner={role === 'owner'} eyebrow="Application Inbox / Private files"
    title={data.display_name || 'Applicant'} sub={(manager ? 'Private attachments' : 'Private screenshots') + (data.mlbb_id ? ` · MLBB ID ${data.mlbb_id} · Server ${data.server_id || '—'}` : '')}>
    <div className="flex flex-wrap gap-2"><Link href="/management/owner/recruitment" className="sp-btn inline-flex items-center">← Back to inbox</Link>
    {data.resume_path && <a href={`/management/owner/recruitment/${id}/resume`} target="_blank" rel="noopener noreferrer" className="sp-btn p inline-flex items-center">Open resume (PDF) ↗</a>}
    </div>
    <div className="sp-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
    {manager ? <>
      <Shot title="Achievement screenshot" src={extra.achievement} />
      <Shot title="Esports certificate" src={extra.certificate} />
    </> : <>
      <Shot title={coach ? 'MLBB profile' : 'Account profile'} src={data.profile_photo} />
      <Shot title={coach ? 'Hero win rates' : 'Favourite heroes'} src={hero} />
      <Shot title={coach ? 'Battlefield / statistics' : 'Statistics'} src={data.statistics_photo} />
    </>}
    </div>
  </ManagementPage>;
}
