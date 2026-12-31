import { requireDagOwner } from '../../../lib/require-dag-owner';
import ManagementPage from '../ManagementPage';
import DagSiteAdminEditor from './DagSiteAdminEditor';

export default async function DagSiteAdminPage() {
  await requireDagOwner();
  return (
    <ManagementPage current="/management/owner" isOwner eyebrow="Organization HQ / Website" title="Website Administration"
      sub="Manage the home page content and choose which team achievements appear in the DAG Hall of Fame.">
      <DagSiteAdminEditor />
    </ManagementPage>
  );
}
