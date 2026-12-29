import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createEmptyWorkspace, normalizeState } from './demo';
import type { DemoState } from './types';
import { useAuth } from './auth';
import { readCloudWorkspace, writeCloudWorkspace } from './cloud';

// The web workspace is account-scoped. IndexedDB is not used as a signed-out
// fallback: a workspace is rendered only after its cloud row has loaded.
export type SyncStatus = 'signedOut' | 'loading' | 'syncing' | 'synced' | 'error' | 'unconfigured';

interface DemoContextValue {
  state: DemoState;
  ready: boolean;
  cloudReady: boolean;
  update: (recipe: (current: DemoState) => DemoState) => void;
  reset: () => Promise<void>;
  importState: (value: unknown) => { ok: boolean; message: string };
  notify: (message: string) => void;
  syncStatus: SyncStatus;
  syncError: string;
  syncNow: () => Promise<boolean>;
  reloadWorkspace: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export function DemoProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady, configured: authConfigured } = useAuth();
  const [state, setState] = useState<DemoState>(() => createEmptyWorkspace());
  const [ready, setReady] = useState(false);
  const [readyUserId, setReadyUserId] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('signedOut');
  const [syncError, setSyncError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  const revisionRef = useRef(0);
  const cloudUserRef = useRef<string | null>(null);
  const cloudReadyRef = useRef(false);
  const lastPushedRef = useRef('');
  const pushSequenceRef = useRef(0);
  const loadGenerationRef = useRef(0);
  const cloudWriteChainRef = useRef<Promise<void>>(Promise.resolve());

  // Serialize cloud writes so a slower, older request cannot overwrite a newer
  // snapshot. A failed write does not block later manual or automatic retries.
  const queueCloudWrite = useCallback((userId: string, snapshot: DemoState) => {
    const write = cloudWriteChainRef.current.then(() => writeCloudWorkspace(userId, snapshot));
    cloudWriteChainRef.current = write.catch(() => {});
    return write;
  }, []);

  useEffect(() => { stateRef.current = state; }, [state]);

  // Initialize only from Supabase. In particular, do not read or write the old
  // IndexedDB workspace while signed out, and never use another account's cache.
  useEffect(() => {
    const generation = ++loadGenerationRef.current;
    let active = true;
    cloudReadyRef.current = false;
    cloudUserRef.current = null;
    lastPushedRef.current = '';
    pushSequenceRef.current += 1;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    setReady(false);
    setReadyUserId(null);
    setCloudReady(false);
    setCloudUserId(null);

    if (!authReady) {
      setSyncStatus('loading');
      setSyncError('');
      return () => { active = false; };
    }

    const fresh = createEmptyWorkspace();
    stateRef.current = fresh;
    setState(fresh);
    revisionRef.current += 1;

    if (!user) {
      setReady(true);
      setReadyUserId(null);
      setSyncStatus('signedOut');
      setSyncError('');
      return () => { active = false; };
    }

    const userId = user.id;
    if (!authConfigured) {
      setReady(true);
      setReadyUserId(userId);
      setSyncStatus('unconfigured');
      setSyncError('Supabase is not configured. Add the public Supabase URL and publishable key.');
      return () => { active = false; };
    }

    const startingRevision = revisionRef.current;
    setSyncStatus('loading');
    setSyncError('');

    const initialize = async () => {
      const remote = await readCloudWorkspace(userId);
      if (!active || generation !== loadGenerationRef.current) return;
      if (revisionRef.current !== startingRevision) {
        throw new Error('Your workspace changed while cloud sync was loading. Retry the cloud load.');
      }

      if (remote) {
        stateRef.current = remote.state;
        setState(remote.state);
        // Persist the legacy sample cleanup without blocking the loaded workspace.
        lastPushedRef.current = remote.migrated ? '' : JSON.stringify(remote.state);
      } else {
        // A new account gets a real cloud row; this is not a local sign-in mock.
        const snapshot = stateRef.current;
        await queueCloudWrite(userId, snapshot);
        if (!active || generation !== loadGenerationRef.current) return;
        lastPushedRef.current = JSON.stringify(snapshot);
      }

      if (!active || generation !== loadGenerationRef.current) return;
      cloudUserRef.current = userId;
      cloudReadyRef.current = true;
      setCloudUserId(userId);
      setCloudReady(true);
      setReadyUserId(userId);
      setReady(true);
      setSyncStatus('synced');
      setSyncError('');
    };

    initialize().catch((error) => {
      if (!active || generation !== loadGenerationRef.current) return;
      cloudReadyRef.current = false;
      cloudUserRef.current = null;
      setCloudReady(false);
      setCloudUserId(null);
      setReadyUserId(userId);
      setReady(true);
      setSyncStatus('error');
      setSyncError(errorMessage(error, 'Could not load the cloud workspace.'));
    });

    return () => { active = false; };
  }, [authReady, authConfigured, user?.id, reloadToken, queueCloudWrite]);

  // Debounce automatic cloud writes. There is deliberately no local IndexedDB
  // save fallback; a failed write is shown as an error instead of hidden.
  useEffect(() => {
    if (!ready || !user || readyUserId !== user.id || !cloudReady || cloudUserId !== user.id || !cloudReadyRef.current || cloudUserRef.current !== user.id) return;
    const serialized = JSON.stringify(state);
    if (serialized === lastPushedRef.current) return;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    const userId = user.id;
    const sequence = ++pushSequenceRef.current;
    setSyncStatus('syncing');
    pushTimer.current = setTimeout(() => {
      const snapshot = stateRef.current;
      const snapshotJson = JSON.stringify(snapshot);
      queueCloudWrite(userId, snapshot)
        .then(() => {
          if (sequence !== pushSequenceRef.current || cloudUserRef.current !== userId) return;
          lastPushedRef.current = snapshotJson;
          setSyncStatus('synced');
          setSyncError('');
        })
        .catch((error) => {
          if (sequence !== pushSequenceRef.current || cloudUserRef.current !== userId) return;
          setSyncStatus('error');
          setSyncError(errorMessage(error, 'Could not sync the cloud workspace.'));
        });
    }, 700);
    return () => { if (pushTimer.current) clearTimeout(pushTimer.current); };
  }, [state, ready, readyUserId, user?.id, cloudReady, cloudUserId, queueCloudWrite]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (pushTimer.current) clearTimeout(pushTimer.current);
  }, []);

  const update = useCallback((recipe: (current: DemoState) => DemoState) => {
    revisionRef.current += 1;
    setState((current) => recipe(current));
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }, []);

  const reset = useCallback(async () => {
    revisionRef.current += 1;
    const fresh = createEmptyWorkspace();
    stateRef.current = fresh;
    setState(fresh);
    notify('Workspace reset to an empty plan');
  }, [notify]);

  const importState = useCallback((value: unknown) => {
    const normalized = normalizeState(value);
    if (!normalized) return { ok: false, message: 'This is not a valid EXECUTING workspace backup.' };
    revisionRef.current += 1;
    stateRef.current = normalized;
    setState(normalized);
    notify('Workspace backup restored');
    return { ok: true, message: 'Backup restored' };
  }, [notify]);

  const syncNow = useCallback(async () => {
    if (!user) return false;
    if (!authConfigured) {
      setSyncStatus('unconfigured');
      setSyncError('Supabase is not configured.');
      return false;
    }
    if (!cloudReadyRef.current || cloudUserRef.current !== user.id) {
      setSyncError('The cloud workspace is not ready. Retry loading it first.');
      return false;
    }
    if (pushTimer.current) clearTimeout(pushTimer.current);
    const sequence = ++pushSequenceRef.current;
    const userId = user.id;
    const snapshot = stateRef.current;
    setSyncStatus('syncing');
    setSyncError('');
    try {
      await queueCloudWrite(userId, snapshot);
      if (sequence !== pushSequenceRef.current || cloudUserRef.current !== userId) return false;
      lastPushedRef.current = JSON.stringify(snapshot);
      setSyncStatus('synced');
      setSyncError('');
      notify('Cloud workspace synced');
      return true;
    } catch (error) {
      if (sequence === pushSequenceRef.current && cloudUserRef.current === userId) {
        setSyncStatus('error');
        setSyncError(errorMessage(error, 'Could not sync the cloud workspace.'));
      }
      return false;
    }
  }, [user, authConfigured, notify, queueCloudWrite]);

  const reloadWorkspace = useCallback(() => setReloadToken((value) => value + 1), []);

  // Compare the owner ids during render as well as in effects. This prevents a
  // previous account's workspace from flashing while a new session is loading.
  const contextReady = ready && (!user || readyUserId === user.id);
  const contextCloudReady = Boolean(user && cloudReady && cloudUserId === user.id);
  const value = useMemo(() => ({
    state,
    ready: contextReady,
    cloudReady: contextCloudReady,
    update,
    reset,
    importState,
    notify,
    syncStatus,
    syncError,
    syncNow,
    reloadWorkspace,
  }), [state, contextReady, contextCloudReady, update, reset, importState, notify, syncStatus, syncError, syncNow, reloadWorkspace]);

  return (
    <DemoContext.Provider value={value}>
      {children}
      {toast && <div className="toast" role="status"><span className="toast-dot" />{toast}</div>}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('useDemo must be used inside DemoProvider');
  return context;
}
