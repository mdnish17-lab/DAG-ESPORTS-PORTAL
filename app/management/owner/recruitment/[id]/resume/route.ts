import { NextResponse } from 'next/server';
import { requireApplicationReviewer } from '../../../../../../lib/require-application-reviewer';
import { createClient } from '../../../../../../lib/supabase-server';
import { RESUME_BUCKET, RESUME_PATH } from '../../../../../../lib/applications';

export const dynamic = 'force-dynamic';

/** Opens an applicant's private resume with a short-lived link (owner, managers and coaches). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireApplicationReviewer();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('Not found', { status: 404 });
  const db = await createClient();
  const { data } = await db.from('dag_portal_requests').select('resume_path').eq('id', id).maybeSingle();
  if (!data?.resume_path || !RESUME_PATH.test(data.resume_path)) return new NextResponse('No resume attached.', { status: 404 });
  const { data: signed, error } = await db.storage.from(RESUME_BUCKET).createSignedUrl(data.resume_path, 120);
  if (error || !signed) return new NextResponse('Unable to open the resume. Try again.', { status: 502 });
  return NextResponse.redirect(signed.signedUrl, { headers: { 'Cache-Control': 'no-store' } });
}
