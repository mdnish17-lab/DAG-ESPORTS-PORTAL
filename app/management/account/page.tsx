import Image from 'next/image';
import { requireAdmin } from '../../../lib/require-admin';
import { createClient } from '../../../lib/supabase-server';
import AdminPasswordChange from '../../admin/AdminPasswordChange';
import ManagementSidebar from '../ManagementSidebar';
import '../portal.css';
import '../../admin/ops.css';

export default async function ManagementAccountSettings() {
  const user = await requireAdmin();
  const supabase = await createClient();
  const { data: role } = await supabase.rpc('my_management_role');
  const roleName = String(role || '');
  return (
    <main className="mg">
      <div className="mg-shell">
        <ManagementSidebar current="/management/account" isOwner={roleName === 'owner'} />
        <div className="min-w-0">
          <header className="mg-hero">
            <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={152} height={152} alt="" priority /></div>
            <div>
              <p className="mg-eyebrow">DAG / Management HQ</p>
              <h1>Account settings</h1>
              <p className="mg-sub">Manage your own login password and account access.</p>
            </div>
          </header>
          <section className="mg-strip ac-strip" aria-label="Your account">
            <div className="mg-st"><p>Signed in as</p><b className="r" style={{ textTransform: 'none', fontSize: 17, overflowWrap: 'anywhere' }}>{user.email}</b><span className="mg-live"><i aria-hidden="true" />Online</span></div>
            <div className="mg-st"><p>Access level</p><b className="r">{roleName}</b></div>
          </section>
          <AdminPasswordChange />
        </div>
      </div>
    </main>
  );
}
