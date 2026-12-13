import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function AdminPage() {
  const { user, supabase } = useAuth();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    if (!supabase || !user) {
      setStatus('denied');
      return () => { active = false; };
    }
    supabase.rpc('is_silvatix_admin').then(({ data, error }) => {
      if (active) setStatus(error ? 'error' : data ? 'allowed' : 'denied');
    });
    return () => { active = false; };
  }, [supabase, user]);

  return <main className="admin-shell">
    <Link className="back-home" to="/account"><ArrowLeft size={15} />Your account</Link>
    <section className="admin-panel">
      <span className="admin-icon"><ShieldCheck size={24} /></span>
      <p className="eyebrow"><span className="eyebrow-line" />SILVATIX ADMIN</p>
      {status === 'checking' && <><h1>Checking access…</h1><p>Verifying your admin role securely with Supabase.</p></>}
      {status === 'allowed' && <><h1>Admin access confirmed<span>.</span></h1><p>Signed in as {user.email}. Your account has the SILVATIX admin role.</p><div className="admin-notice"><strong>Admin tools are being built.</strong><br />Event approvals, customer management, payments, and payouts will be added in the admin dashboard phase.</div></>}
      {status === 'denied' && <><h1>Admin access required<span>.</span></h1><p>This account does not have the SILVATIX admin role.</p></>}
      {status === 'error' && <><h1>Couldn’t verify access<span>.</span></h1><p>Supabase could not confirm your admin role. Check the connection and try again.</p></>}
    </section>
  </main>;
}
