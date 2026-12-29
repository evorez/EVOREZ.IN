import { useState } from 'react';
import { AlertCircle, Cloud, Globe2, LockKeyhole, LogOut, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../auth';
import { Button, Logo } from './ui';

export function SignInGate() {
  const { configured, authError, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const error = localError || authError;

  const runGoogle = async () => {
    setBusy(true);
    setLocalError('');
    try {
      await signInWithGoogle();
    } catch (cause) {
      setLocalError(cause instanceof Error ? cause.message : 'Google sign-in could not be started.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-gate">
      <section className="auth-gate-intro" aria-label="EXECUTING introduction">
        <Logo />
        <div className="auth-gate-copy">
          <span className="eyebrow">Your personal workspace</span>
          <h1>Make today count.<br /><em>Keep it private.</em></h1>
          <p>Sign in to open your EXECUTING tasks, habits, journal, focus sessions and progress in one account-scoped workspace.</p>
        </div>
        <div className="auth-gate-points">
          <span><ShieldCheck size={17} />Google handles authentication</span>
          <span><Cloud size={17} />Supabase stores your workspace</span>
          <span><LockKeyhole size={17} />Row Level Security protects your data</span>
        </div>
        <small className="auth-gate-android-note">This is the web workspace. The native Android app is a separate EVOREZ LABS product.</small>
      </section>
      <section className="auth-gate-card" aria-labelledby="sign-in-title">
        <span className="metric-icon account-login-icon"><UserRound size={22} /></span>
        <span className="eyebrow">Account required</span>
        <h2 id="sign-in-title">Sign in to open EXECUTING.</h2>
        <p>The signed-out local demo is disabled. Use Google to load your cloud workspace and keep it in sync across your devices.</p>
        {!configured && <div className="account-setup-note" role="status"><AlertCircle size={16} /><span>Google sign-in is not configured yet. Add the public Supabase URL and publishable key, then enable Google in Supabase Auth.</span></div>}
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        <Button variant="primary" size="large" className="full-width-button auth-google-button" onClick={runGoogle} disabled={!configured || busy}><Globe2 size={18} />{busy ? 'Opening Google…' : 'Continue with Google'}</Button>
        <small className="account-fine-print">Google handles your password. Supabase protects each workspace row with row-level access controls.</small>
        <div className="auth-gate-legal"><a href="/executing/privacy/">Privacy policy</a><span>·</span><a href="/executing/terms/">Terms of service</a></div>
      </section>
    </main>
  );
}

export function CloudRecoveryGate({ message, configured, onRetry }: { message: string; configured: boolean; onRetry: () => void }) {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');

  const runSignOut = async () => {
    setBusy(true);
    setLocalError('');
    try { await signOut(); } catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Could not sign out.'); }
    finally { setBusy(false); }
  };

  return (
    <main className="auth-gate cloud-recovery-gate">
      <section className="auth-gate-card" aria-labelledby="cloud-recovery-title">
        <Logo />
        <span className="metric-icon account-login-icon"><Cloud size={22} /></span>
        <span className="eyebrow">Cloud workspace</span>
        <h2 id="cloud-recovery-title">We could not open your workspace.</h2>
        <p>Your local demo fallback is disabled, so no browser-only workspace is being shown. Retry the cloud load, or sign out and try Google again.</p>
        <p className="form-message form-error" role="alert">{message || 'The cloud workspace could not be loaded.'}</p>
        {localError && <p className="form-message form-error" role="alert">{localError}</p>}
        <div className="modal-actions">
          <Button variant="primary" onClick={onRetry} disabled={!configured}><RefreshCw size={16} />Retry cloud load</Button>
          <Button variant="ghost" onClick={runSignOut} disabled={busy}><LogOut size={15} />Sign out</Button>
        </div>
        {!configured && <div className="account-setup-note" role="status"><AlertCircle size={16} /><span>Supabase is not configured. Add the public browser configuration before retrying.</span></div>}
      </section>
    </main>
  );
}
