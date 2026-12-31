import Image from 'next/image';
import Link from 'next/link';
import '../../management/portal.css';

export default function AdminUnauthorizedPage() {
  return (
    <main className="mg mg-login">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div className="mg-box">
          <div className="mg-hl"><Image src="/team-logos/dag-esports.webp" width={128} height={128} alt="DAG Esports logo" priority /></div>
          <span className="mg-eyebrow">De Ant Gaming</span>
          <h1>Access denied</h1>
          <p className="mg-sub">Your account is signed in but does not have Management access. Only owner, manager and coach accounts can open the Management portal.</p>
          <div className="mg-form"><Link href="/admin/login" className="mg-btn" style={{ display: 'grid', placeItems: 'center' }}>Return to login</Link></div>
        </div>
        <Link href="/" className="mg-backhome">← Back to DAG Home</Link>
      </div>
    </main>
  );
}
