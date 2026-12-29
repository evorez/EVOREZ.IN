import { useState } from 'react';
import { AlertCircle, Cloud, Globe2, LogIn, LogOut, RefreshCw, UserRound } from 'lucide-react';
import { useAuth } from '../auth';
import { useDemo, type SyncStatus } from '../store';
import { Badge, Button, Modal } from './ui';

const syncLabels: Record<SyncStatus, string> = {
  signedOut: 'Sign-in required',
  loading: 'Loading cloud workspace…',
  syncing: 'Syncing workspace…',
  synced: 'Cloud synced',
  error: 'Cloud sync needs attention',
  unconfigured: 'Cloud sync not configured',
};

export function AccountControl() {
  const { user, configured, authError, signInWithGoogle, signOut } = useAuth();
  const { syncStatus, syncError, syncNow } = useDemo();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Account';
  const initial = displayName.charAt(0).toUpperCase();
  const error = localError || authError;

  const runGoogle = async () => {
    setBusy(true); setLocalError('');
    try { await signInWithGoogle(); } catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Google sign-in could not be started.'); }
    finally { setBusy(false); }
  };
  const runSync = async () => {
    setBusy(true); setLocalError('');
    const ok = await syncNow();
    if (!ok) setLocalError(syncError || 'Could not sync the cloud workspace.');
    setBusy(false);
  };
  const runSignOut = async () => {
    setBusy(true); setLocalError('');
    try { await signOut(); } catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Could not sign out.'); }
    finally { setBusy(false); }
  };

  return <>
    <button type="button" className={user ? 'account-trigger is-authenticated' : 'account-trigger'} aria-label={user ? `Open account for ${displayName}` : 'Sign in to EXECUTING'} aria-haspopup="dialog" title={user ? 'Account and cloud sync' : 'Sign in with Google'} onClick={() => { setOpen(true); setLocalError(''); }}>
      {user ? <><span className="account-avatar">{initial}</span><span className="account-trigger-text">{displayName}</span></> : <><LogIn size={15} /><span className="account-trigger-text">Sign in</span></>}
    </button>
    <Modal open={open} onClose={() => setOpen(false)} title={user ? 'Your EXECUTING account' : 'Sign in to EXECUTING'}>
      {user ? <div className="account-panel">
        <div className="account-identity"><span className="account-avatar account-avatar-large">{initial}</span><div><strong>{displayName}</strong><span>{user.email || 'Google account connected'}</span></div></div>
        <div className="account-sync-row"><span className="metric-icon"><Cloud size={19} /></span><div><strong>{syncLabels[syncStatus]}</strong><span>Tasks, habits, goals, journal entries, focus sessions and preferences sync through Supabase.</span></div><Badge tone={syncStatus === 'synced' ? 'success' : syncStatus === 'error' ? 'warning' : 'neutral'}>{syncStatus === 'synced' ? 'Active' : 'Sync'}</Badge></div>
        {(error || syncError) && <p className="form-message form-error" role="alert">{error || syncError}</p>}
        <p className="modal-copy">Row Level Security restricts this workspace to your account. You can still export a JSON backup before signing out.</p>
        <div className="modal-actions"><Button variant="ghost" onClick={runSignOut} disabled={busy}><LogOut size={15} />Sign out</Button><Button variant="primary" onClick={runSync} disabled={busy || syncStatus === 'loading' || syncStatus === 'syncing'}><RefreshCw size={15} />Sync now</Button></div>
      </div> : <div className="account-panel">
        <span className="metric-icon account-login-icon"><UserRound size={21} /></span>
        <h3>One workspace, wherever you sign in.</h3>
        <p className="modal-copy">Google sign-in is required to open your EXECUTING workspace. The signed-out local demo is disabled; your workspace is stored in your Supabase account.</p>
        {!configured && <div className="account-setup-note" role="status"><AlertCircle size={16} /><span>Google sign-in is not configured yet. Add the public Supabase URL and publishable key, then enable Google in Supabase Auth.</span></div>}
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        <Button variant="primary" className="full-width-button" onClick={runGoogle} disabled={!configured || busy}><Globe2 size={17} />{busy ? 'Opening Google…' : 'Continue with Google'}</Button>
        <small className="account-fine-print">Google handles your password. Supabase stores your synced workspace with row-level access controls.</small>
      </div>}
    </Modal>
  </>;
}
