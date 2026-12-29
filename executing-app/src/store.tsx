import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clearDemoState, loadDemoState, saveDemoState } from './db';
import { makeSeed, normalizeState } from './demo';
import type { DemoState } from './types';

interface DemoContextValue {
  state: DemoState;
  ready: boolean;
  update: (recipe: (current: DemoState) => DemoState) => void;
  reset: () => Promise<void>;
  importState: (value: unknown) => { ok: boolean; message: string };
  notify: (message: string) => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() => makeSeed());
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    loadDemoState()
      .then((saved) => {
        if (!active) return;
        const normalized = saved ? normalizeState(saved) : null;
        if (normalized) setState(normalized);
      })
      .catch(() => {
        // The in-memory demo remains usable when storage is blocked.
      })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveDemoState(state).catch(() => {
      // A blocked storage API should not interrupt the interactive demo.
    });
  }, [state, ready]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = state.theme === 'system' ? (media.matches ? 'dark' : 'light') : state.theme;
      root.dataset.theme = resolved;
      root.dataset.themePreference = state.theme;
      root.dataset.accent = state.accent;
      root.dataset.font = state.font;
      root.dataset.reducedMotion = String(state.reducedMotion);
      root.style.colorScheme = resolved;
      try { localStorage.setItem('executing-web-theme', state.theme); } catch {}
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [state.theme, state.accent, state.font, state.reducedMotion]);

  const update = useCallback((recipe: (current: DemoState) => DemoState) => {
    setState((current) => recipe(current));
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  }, []);

  const reset = useCallback(async () => {
    try { await clearDemoState(); } catch {}
    setState(makeSeed());
    notify('Demo workspace reset to sample data');
  }, [notify]);

  const importState = useCallback((value: unknown) => {
    const normalized = normalizeState(value);
    if (!normalized) return { ok: false, message: 'This is not a valid EXECUTING demo backup.' };
    setState(normalized);
    notify('Demo backup restored locally');
    return { ok: true, message: 'Backup restored' };
  }, [notify]);

  const value = useMemo(() => ({ state, ready, update, reset, importState, notify }), [state, ready, update, reset, importState, notify]);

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
