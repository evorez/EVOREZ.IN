import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, BarChart3, BookOpen, CalendarDays, CheckSquare2, ChevronLeft, ChevronRight, Clock3, Flame, LayoutDashboard, LayoutGrid, ListChecks, Menu, Moon, MoreHorizontal, Palette, Search, Settings2, ShieldCheck, Sparkles, Target, Timer, TrendingUp, Trophy, Upload, X, Zap, type LucideIcon } from 'lucide-react';
import { useDemo } from './store';
import { useAuth } from './auth';
import type { ModuleId } from './types';
import { Button, Logo, Modal } from './components/ui';
import { AccountControl } from './components/AccountDialog';
import { CloudRecoveryGate, SignInGate } from './components/AuthGate';
import { Dashboard } from './modules/Dashboard';
import { Calendar, Goals, Routines, Tasks, Today } from './modules/Planner';
import { Focus, Habits, Journal, Trackers } from './modules/Personal';
import { Achievements, Insights, Ranks, Score, Streaks } from './modules/Progress';
import { Backup, Privacy, Roadmap, Themes, Widgets } from './modules/System';
import { ProductShowcase } from './modules/Product';

const moduleIds: ModuleId[] = ['overview', 'today', 'tasks', 'habits', 'calendar', 'routines', 'goals', 'journal', 'trackers', 'focus', 'insights', 'score', 'ranks', 'streaks', 'achievements', 'widgets', 'themes', 'backup', 'privacy', 'roadmap', 'product'];

interface NavItem { id: ModuleId; label: string; icon: LucideIcon }
interface NavGroup { label: string; items: NavItem[] }

const navGroups: NavGroup[] = [
  { label: 'Workspace', items: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'today', label: 'Today', icon: CalendarDays }, { id: 'tasks', label: 'Tasks', icon: ListChecks }, { id: 'habits', label: 'Habits', icon: Flame }, { id: 'calendar', label: 'Calendar', icon: CalendarDays }, { id: 'routines', label: 'Routines', icon: Timer }, { id: 'goals', label: 'Goals', icon: Target }, { id: 'journal', label: 'Journal', icon: BookOpen }, { id: 'trackers', label: 'Trackers', icon: Zap }, { id: 'focus', label: 'Focus timer', icon: Clock3 },
  ] },
  { label: 'Progress', items: [
    { id: 'insights', label: 'Insights', icon: BarChart3 }, { id: 'score', label: 'Execution Score', icon: TrendingUp }, { id: 'ranks', label: 'Discipline ranks', icon: Trophy }, { id: 'streaks', label: 'Streaks & heatmaps', icon: Flame }, { id: 'achievements', label: 'Achievements', icon: Award },
  ] },
  { label: 'System', items: [
    { id: 'widgets', label: 'Widgets', icon: LayoutGrid }, { id: 'themes', label: 'Themes', icon: Palette }, { id: 'backup', label: 'Backup & restore', icon: Upload }, { id: 'privacy', label: 'Privacy', icon: ShieldCheck }, { id: 'roadmap', label: 'Roadmap', icon: Sparkles },
  ] },
  { label: 'Product', items: [{ id: 'product', label: 'Product overview', icon: Settings2 }] },
];
const allItems = navGroups.flatMap((group) => group.items);

function useWorkspaceStatus() {
  const { user } = useAuth();
  const { syncStatus } = useDemo();
  if (!user) return { label: 'Sign-in required', detail: 'Google account needed to open the workspace' };
  if (syncStatus === 'synced') return { label: 'Cloud workspace', detail: 'Supabase sync active' };
  if (syncStatus === 'error') return { label: 'Cloud sync issue', detail: 'Changes are not synced' };
  return { label: 'Cloud sync', detail: 'Supabase account workspace' };
}

function readRoute(): ModuleId {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] as ModuleId;
  return moduleIds.includes(raw) ? raw : 'overview';
}

function NavList({ collapsed = false, route, navigate, onNavigate }: { collapsed?: boolean; route: ModuleId; navigate: (id: ModuleId) => void; onNavigate?: () => void }) {
  return <nav className={collapsed ? 'sidebar-nav is-collapsed' : 'sidebar-nav'} aria-label="EXECUTING modules">{navGroups.map((group) => <div className="nav-group" key={group.label}><div className="nav-group-label">{collapsed ? '·' : group.label}</div>{group.items.map((item) => { const Icon = item.icon; return <a key={item.id} href={`#/${item.id}`} title={collapsed ? item.label : undefined} aria-current={route === item.id ? 'page' : undefined} className={route === item.id ? 'nav-item is-active' : 'nav-item'} onClick={(event) => { event.preventDefault(); navigate(item.id); onNavigate?.(); }}><Icon size={18} strokeWidth={route === item.id ? 2.2 : 1.7} /><span>{item.label}</span>{route === item.id && <i className="nav-active-dot" />}</a>; })}</div>)}</nav>;
}

function Sidebar({ route, navigate, collapsed }: { route: ModuleId; navigate: (id: ModuleId) => void; collapsed: boolean }) {
  const status = useWorkspaceStatus();
  return <aside className={collapsed ? 'sidebar is-collapsed' : 'sidebar'}><a className="sidebar-brand" href="#/product" onClick={(event) => { event.preventDefault(); navigate('product'); }} aria-label="EXECUTING product overview"><Logo compact={collapsed} /></a><div className="workspace-label">{collapsed ? '•' : 'PERSONAL WORKSPACE'}</div><NavList collapsed={collapsed} route={route} navigate={navigate} /><div className="sidebar-footer"><span className="local-status"><i />{status.label}</span>{!collapsed && <small>{status.detail}</small>}</div></aside>;
}

function MobileDrawer({ open, onClose, route, navigate }: { open: boolean; onClose: () => void; route: ModuleId; navigate: (id: ModuleId) => void }) {
  const status = useWorkspaceStatus();
  return <AnimatePresence>{open && <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><motion.aside className="mobile-drawer" role="dialog" aria-modal="true" aria-label="All EXECUTING modules" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', stiffness: 350, damping: 34 }}><div className="drawer-heading"><Logo /><Button variant="ghost" size="small" className="icon-button" onClick={onClose} aria-label="Close navigation"><X size={19} /></Button></div><NavList route={route} navigate={navigate} onNavigate={onClose} /><div className="drawer-footer"><span className="local-status"><i />{status.label}</span></div></motion.aside></motion.div>}</AnimatePresence>;
}

function CommandPalette({ open, onClose, navigate }: { open: boolean; onClose: () => void; navigate: (id: ModuleId) => void }) {
  const [query, setQuery] = useState('');
  useEffect(() => { if (open) setQuery(''); }, [open]);
  const filtered = allItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  return <Modal open={open} onClose={onClose} title="Jump to a module" wide><div className="command-search"><Search size={17} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && filtered[0]) { navigate(filtered[0].id); onClose(); } }} placeholder="Search tasks, habits, focus, settings…" aria-label="Search modules" /></div><div className="command-results">{filtered.map((item) => { const Icon = item.icon; return <button type="button" key={item.id} onClick={() => { navigate(item.id); onClose(); }}><span><Icon size={17} />{item.label}</span><ChevronRight size={15} /></button>; })}{!filtered.length && <div className="list-empty">No module matches “{query}”.</div>}</div><div className="command-hint"><kbd>↵</kbd> Open module <span>·</span> <kbd>esc</kbd> Close</div></Modal>;
}

function MobileBottomNav({ route, navigate, onMore }: { route: ModuleId; navigate: (id: ModuleId) => void; onMore: () => void }) {
  const items: Array<{ id: ModuleId; label: string; icon: LucideIcon }> = [{ id: 'overview', label: 'Home', icon: LayoutDashboard }, { id: 'today', label: 'Today', icon: CalendarDays }, { id: 'focus', label: 'Focus', icon: Timer }, { id: 'insights', label: 'Insights', icon: BarChart3 }];
  return <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{items.map((item) => { const Icon = item.icon; return <a href={`#/${item.id}`} key={item.id} className={route === item.id ? 'is-active' : ''} aria-current={route === item.id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); navigate(item.id); }}><Icon size={19} /><span>{item.label}</span></a>; })}<button type="button" className={route === 'product' || !items.some((item) => item.id === route) ? 'is-active' : ''} onClick={onMore}><MoreHorizontal size={20} /><span>More</span></button></nav>;
}

export default function App() {
  const { state, ready, update, syncStatus, syncError, cloudReady, reloadWorkspace } = useDemo();
  const { user, ready: authReady, configured: authConfigured } = useAuth();
  const [route, setRoute] = useState<ModuleId>(readRoute);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const navigate = useCallback((id: ModuleId) => {
    setRoute(id);
    if (window.location.hash !== `#/${id}`) window.location.hash = `#/${id}`;
    setMobileOpen(false);
    setCommandOpen(false);
  }, []);

  useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', '#/overview');
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandOpen((value) => !value); }
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)) { event.preventDefault(); setCommandOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }, [route, reduceMotion]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyPreferences = () => {
      const resolvedTheme = state.theme === 'system' ? (media.matches ? 'dark' : 'light') : state.theme;
      root.dataset.theme = resolvedTheme;
      root.dataset.accent = state.accent;
      root.dataset.font = state.font;
      root.dataset.reducedMotion = String(state.reducedMotion);
      if (state.theme === 'light' || state.theme === 'dark') {
        try { localStorage.setItem('executing-web-theme', state.theme); } catch { /* Storage can be unavailable in private contexts. */ }
      }
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolvedTheme === 'dark' ? '#0b0b0d' : '#f5f3f6');
    };
    applyPreferences();
    if (state.theme === 'system') media.addEventListener('change', applyPreferences);
    return () => { if (state.theme === 'system') media.removeEventListener('change', applyPreferences); };
  }, [state.theme, state.accent, state.font, state.reducedMotion]);

  useEffect(() => {
    if (ready && import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/executing/sw.js').catch(() => {});
  }, [ready]);

  const currentItem = allItems.find((item) => item.id === route) || allItems[0];
  const isDark = state.theme === 'dark' || (state.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const toggleTheme = () => update((current) => ({ ...current, theme: isDark ? 'light' : 'dark' }));

  const renderModule = () => {
    switch (route) {
      case 'overview': return <Dashboard navigate={navigate} />;
      case 'today': return <Today navigate={navigate} />;
      case 'tasks': return <Tasks />;
      case 'habits': return <Habits />;
      case 'calendar': return <Calendar />;
      case 'routines': return <Routines />;
      case 'goals': return <Goals />;
      case 'journal': return <Journal />;
      case 'trackers': return <Trackers />;
      case 'focus': return <Focus />;
      case 'insights': return <Insights />;
      case 'score': return <Score />;
      case 'ranks': return <Ranks />;
      case 'streaks': return <Streaks navigate={navigate} />;
      case 'achievements': return <Achievements />;
      case 'widgets': return <Widgets navigate={navigate} />;
      case 'themes': return <Themes />;
      case 'backup': return <Backup />;
      case 'privacy': return <Privacy />;
      case 'roadmap': return <Roadmap />;
      case 'product': return <ProductShowcase navigate={navigate} />;
      default: return <Dashboard navigate={navigate} />;
    }
  };

  if (!authReady || !ready) return <div className="app-loading"><Logo /><span className="loading-line" /><p>{user ? 'Loading your cloud workspace…' : 'Checking your session…'}</p></div>;
  if (!user) return <SignInGate />;
  if (!cloudReady) return <CloudRecoveryGate message={syncError} configured={authConfigured} onRetry={reloadWorkspace} />;

  return <div className={state.sidebarCollapsed ? 'app-shell sidebar-is-collapsed' : 'app-shell'}>
    <Sidebar route={route} navigate={navigate} collapsed={state.sidebarCollapsed} />
    <div className="app-content"><header className="topbar"><div className="topbar-left"><Button variant="ghost" size="small" className="desktop-collapse icon-button" aria-label={state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => update((current) => ({ ...current, sidebarCollapsed: !current.sidebarCollapsed }))}>{state.sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</Button><Button variant="ghost" size="small" className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={19} /></Button><div className="breadcrumb"><span>EXECUTING</span><ChevronRight size={13} /><strong>{currentItem.label}</strong></div></div><div className="topbar-actions"><button type="button" className="command-trigger" aria-label="Search modules" onClick={() => setCommandOpen(true)}><Search size={15} /><span>Search modules</span><kbd>⌘ K</kbd></button><AccountControl /><Button variant="ghost" size="small" className="icon-button theme-toggle" aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>{isDark ? <Moon size={17} /> : <Sparkles size={17} />}</Button><button type="button" className="profile-avatar" aria-label="Open theme preferences" title="Theme preferences" onClick={() => navigate('themes')}><Settings2 size={15} /></button></div></header>
      <main className="app-main"><AnimatePresence mode="wait"><motion.div key={route} data-route={route} className="route-frame" initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}>{renderModule()}</motion.div></AnimatePresence><footer className="app-footer"><span>EXECUTING · Interactive web workspace</span><span>{syncStatus === 'synced' ? 'Cloud workspace synced' : syncStatus === 'error' ? 'Cloud sync needs attention · changes not saved' : syncStatus === 'unconfigured' ? 'Cloud sync not configured' : 'Cloud workspace'} <i /> EVOREZ LABS</span></footer></main>
    </div>
    <MobileBottomNav route={route} navigate={navigate} onMore={() => setMobileOpen(true)} />
    <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} route={route} navigate={navigate} />
    <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} navigate={navigate} />
  </div>;
}
