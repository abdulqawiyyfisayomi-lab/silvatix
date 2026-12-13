import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, Mail } from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const titles = {
  login: ['Welcome back.', 'Sign in to see your saved shows and ticket account.'],
  signup: ['Find your people.', 'Create an account to save artists and events.'],
  forgot: ['Reset your password.', 'We’ll send a secure reset link to your email.'],
  reset: ['Choose a new password.', 'Use at least 10 characters for your new password.'],
};

function safeReturnTo(value) {
  return value?.startsWith('/') && !value.startsWith('//') ? value : '/account';
}

export default function AuthPage({ mode = 'login' }) {
  const { user, loading, authReady, supabase } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);

  if (loading) return <main className="auth-shell"><div className="auth-card"><p className="eyebrow">SILVATIX account</p><h1>Checking your session…</h1></div></main>;
  if (user && mode !== 'reset') return <Navigate to="/account" replace />;
  const [title, description] = titles[mode] || titles.login;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(''); setMessage(''); setSaving(true);
    try {
      if (!authReady || !supabase) throw new Error('Account service is not configured yet.');
      if (mode === 'signup') {
        if (password !== confirmPassword) throw new Error('Your passwords do not match.');
        const { data, error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin } });
        if (authError) throw authError;
        if (data.session) navigate(safeReturnTo(params.get('returnTo')), { replace: true });
        else { setComplete(true); setMessage('Check your inbox to verify your email before signing in.'); }
      } else if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        navigate(safeReturnTo(params.get('returnTo')), { replace: true });
      } else if (mode === 'forgot') {
        const redirectTo = `${window.location.origin}/auth/reset-password`;
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (authError) throw authError;
        setComplete(true); setMessage('If an account exists for that email, a reset link is on its way.');
      } else if (mode === 'reset') {
        if (password !== confirmPassword) throw new Error('Your passwords do not match.');
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setComplete(true); setMessage('Your password is updated. You can sign in now.');
      }
    } catch (caught) {
      setError(caught?.message || 'That didn’t work. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return <main className="auth-shell"><Link className="back-home" to="/"><ArrowLeft size={15} />SILVATIX home</Link><section className="auth-card"><Link className="wordmark" to="/">SILVA<span>TIX</span><b>.</b></Link><p className="eyebrow"><span className="eyebrow-line" />Your SILVATIX account</p><h1>{title}</h1><p className="auth-description">{description}</p>
    {!authReady && <div className="auth-alert error" role="alert">Supabase account access is not configured. Check the local environment variables and reload the app.</div>}
    {message && <div className="auth-alert success" role="status"><CheckCircle2 size={18} />{message}</div>}
    {error && <div className="auth-alert error" role="alert">{error}</div>}
    {mode === 'reset' && !user && <div className="auth-alert error" role="status">Open the secure password reset link from your email in this browser to continue. <Link to="/forgot-password">Request another link</Link>.</div>}
    {!complete && (mode !== 'reset' || user) && <form className="auth-form" onSubmit={handleSubmit}>
      {mode === 'signup' && <label>Full name<input autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>}
      {(mode === 'login' || mode === 'signup' || mode === 'forgot') && <label>Email address<span className="input-wrap"><Mail size={16} /><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></span></label>}
      {(mode === 'login' || mode === 'signup' || mode === 'reset') && <label>{mode === 'reset' ? 'New password' : 'Password'}<span className="input-wrap"><LockKeyhole size={16} /><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={10} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 10 characters" /></span></label>}
      {(mode === 'signup' || mode === 'reset') && <label>Confirm password<input type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter it again" /></label>}
      <button className="auth-submit" type="submit" disabled={saving || !authReady}>{saving ? 'One moment…' : mode === 'signup' ? 'Create account' : mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Send reset link' : 'Update password'} <ArrowRight size={16} /></button>
    </form>}
    <div className="auth-links">{mode === 'login' && <><Link to="/forgot-password">Forgot password?</Link><span>New here? <Link to="/signup">Create an account</Link></span></>}{mode === 'signup' && <span>Already have an account? <Link to="/login">Sign in</Link></span>}{mode === 'forgot' && <span>Remembered it? <Link to="/login">Back to sign in</Link></span>}{mode === 'reset' && (complete ? <Link to="/login">Continue to sign in</Link> : <span>Open the secure reset link from your email to continue.</span>)}</div>
  </section></main>;
}
