import { requireDagOwner } from '../../../../lib/require-dag-owner';
import { createClient } from '../../../../lib/supabase-server';
import ManagementPage from '../../ManagementPage';
import SponsorEditor from './SponsorEditor';

export const dynamic = 'force-dynamic';

export default async function SponsorManagement() {
  await requireDagOwner();
  const { data, error } = await (await createClient()).from('dag_partners')
    .select('id,name,category,description,website,logo_url,published').order('name');
  return (
    <ManagementPage current="/management/owner" isOwner eyebrow="Organization HQ / Public showcase" title="Sponsor Management"
      sub="Published sponsors appear in the home page sponsor section. Drafts stay hidden.">
      {error ? <p role="alert" className="mg-warn">Unable to load sponsor records. Check database setup.</p> : <SponsorEditor sponsors={data ?? []} />}
    </ManagementPage>
  );
}
