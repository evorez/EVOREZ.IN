import { useState, type ChangeEvent } from 'react';
import { Archive, ArrowDownToLine, Check, ChevronRight, Cloud, Download, ExternalLink, FileJson, Heart, LockKeyhole, Monitor, Moon, Palette, ShieldCheck, SlidersHorizontal, Sun, Upload, RotateCcw, LayoutDashboard, Sparkles, CalendarDays, Target, Flame, Clock3, BarChart3, Award, Settings2 } from 'lucide-react';
import { useDemo } from '../store';
import type { Accent, FontPreference, ModuleId, ThemePreference } from '../types';
import { Badge, Button, Card, Modal, PageHeader, ProgressBar, SectionTitle, Toggle } from '../components/ui';

const widgetDefinitions = [
  { id: 'progress', title: 'Daily progress ring', description: 'Tasks and habit check-ins for today.', icon: Clock3 },
  { id: 'score', title: 'Execution Score', description: 'A live, customizable progress signal.', icon: Sparkles },
  { id: 'rank', title: 'Discipline rank', description: 'Your current place on the rank path.', icon: Award },
  { id: 'today', title: 'Today’s tasks', description: 'The next actions, without the noise.', icon: Check },
  { id: 'habits', title: 'Active habits', description: 'One-tap check-ins and current streaks.', icon: Flame },
  { id: 'weekly', title: 'Weekly performance', description: 'A dynamic completion chart.', icon: BarChart3 },
  { id: 'heatmap', title: 'Activity heatmap', description: 'A 12-week consistency landscape.', icon: CalendarDays },
  { id: 'goals', title: 'Upcoming goals', description: 'Milestones in motion.', icon: Target },
  { id: 'focus', title: 'Focus session', description: 'A shortcut into deep work.', icon: Clock3 },
  { id: 'activity', title: 'Recent activity', description: 'Your cloud workspace trail.', icon: Archive },
  { id: 'insight', title: 'Motivational insight', description: 'A useful nudge from your progress.', icon: Sparkles },
];

export function Widgets({ navigate }: { navigate: (id: ModuleId) => void }) {
  const { state, update, notify } = useDemo();
  const toggle = (id: string) => update((current) => ({ ...current, activeWidgets: current.activeWidgets.includes(id) ? current.activeWidgets.filter((item) => item !== id) : [...current.activeWidgets, id] }));
  return <div className="module"><PageHeader eyebrow="Widgets gallery" title="Make the dashboard yours." description="Choose which widgets appear on the Overview dashboard. Changes save automatically." actions={<Button variant="primary" onClick={() => navigate('overview')}><LayoutDashboard size={16} />View dashboard</Button>} />
    <div className="widget-gallery">{widgetDefinitions.map((widget) => { const Icon = widget.icon; const active = state.activeWidgets.includes(widget.id); return <Card className={active ? 'widget-card is-active' : 'widget-card'} key={widget.id}><div className="widget-card-heading"><span className="metric-icon"><Icon size={19} /></span><Toggle checked={active} onChange={() => toggle(widget.id)} label={`${active ? 'Remove' : 'Add'} ${widget.title}`} /></div><h2>{widget.title}</h2><p>{widget.description}</p><div className="widget-preview"><span /><span /><span /></div><Badge tone={active ? 'success' : 'neutral'}>{active ? 'On dashboard' : 'Hidden'}</Badge></Card>; })}</div>
    <div className="settings-actions"><Button variant="secondary" onClick={() => { update((current) => ({ ...current, activeWidgets: widgetDefinitions.map((widget) => widget.id) })); notify('Dashboard widgets restored'); }}><RotateCcw size={15} />Reset widget layout</Button><span>{state.activeWidgets.length} of {widgetDefinitions.length} widgets visible</span></div>
  </div>;
}

const themes: Array<{ id: ThemePreference; label: string; description: string; icon: typeof Sun }> = [
  { id: 'dark', label: 'Obsidian', description: 'Deep black and charcoal.', icon: Moon },
  { id: 'light', label: 'Porcelain', description: 'A bright, calm workspace.', icon: Sun },
  { id: 'system', label: 'System', description: 'Follow your device preference.', icon: Monitor },
];
const accents: Array<{ id: Accent; label: string; color: string }> = [
  { id: 'crimson', label: 'Crimson', color: '#e34b5d' }, { id: 'maroon', label: 'Maroon', color: '#a83b50' }, { id: 'sapphire', label: 'Sapphire', color: '#5b8def' }, { id: 'emerald', label: 'Emerald', color: '#35a77a' }, { id: 'golden', label: 'Golden', color: '#d3a34e' },
];

export function Themes() {
  const { state, update, notify } = useDemo();
  const chooseTheme = (theme: ThemePreference) => { update((current) => ({ ...current, theme })); notify(`${theme === 'system' ? 'System' : theme === 'dark' ? 'Obsidian' : 'Porcelain'} appearance applied`); };
  return <div className="module"><PageHeader eyebrow="Themes & customization" title="A workspace that feels like yours." description="Switch appearances, accents and motion preferences. Your choices sync with your cloud workspace." />
    <div className="settings-grid"><Card className="settings-section"><SectionTitle title="Appearance" meta="Light, dark, or system" /><div className="theme-options">{themes.map((theme) => { const Icon = theme.icon; return <button type="button" key={theme.id} className={state.theme === theme.id ? 'is-active' : ''} onClick={() => chooseTheme(theme.id)}><span className="theme-preview"><Icon size={22} /></span><span><strong>{theme.label}</strong><small>{theme.description}</small></span>{state.theme === theme.id && <Check size={16} />}</button>; })}</div></Card>
      <Card className="settings-section"><SectionTitle title="Signature accents" meta="Original brand palette" /><div className="accent-options">{accents.map((accent) => <button type="button" key={accent.id} className={state.accent === accent.id ? 'is-active' : ''} onClick={() => { update((current) => ({ ...current, accent: accent.id })); notify(`${accent.label} accent applied`); }} aria-label={`${accent.label} accent`}><span style={{ background: accent.color }} />{state.accent === accent.id && <Check size={14} />}</button>)}</div><div className="accent-caption"><Palette size={15} /><span>{accents.find((accent) => accent.id === state.accent)?.label} accent</span></div></Card>
      <Card className="settings-section"><SectionTitle title="Typography" meta="A quieter reading experience" /><div className="font-options">{([{ id: 'inter', label: 'Inter', description: 'Clean and compact' }, { id: 'system', label: 'System', description: 'Native device type' }, { id: 'serif', label: 'Serif', description: 'A more editorial feel' }] as Array<{ id: FontPreference; label: string; description: string }>).map((font) => <button type="button" key={font.id} className={state.font === font.id ? 'is-active' : ''} onClick={() => update((current) => ({ ...current, font: font.id }))}><strong>{font.label}</strong><small>{font.description}</small></button>)}</div></Card>
      <Card className="settings-section"><SectionTitle title="Comfort & layout" meta="Make the demo easier to use" /><div className="setting-row"><div><strong>Reduced motion</strong><span>Minimize transitions and ambient movement.</span></div><Toggle checked={state.reducedMotion} onChange={(value) => update((current) => ({ ...current, reducedMotion: value }))} label="Reduced motion" /></div><div className="setting-row"><div><strong>Collapsed sidebar</strong><span>Give the workspace more room on desktop.</span></div><Toggle checked={state.sidebarCollapsed} onChange={(value) => update((current) => ({ ...current, sidebarCollapsed: value }))} label="Collapsed sidebar" /></div></Card></div>
  </div>;
}

export function Backup() {
  const { state, reset, importState, notify, syncStatus } = useDemo();
  const [resetOpen, setResetOpen] = useState(false);
  const [message, setMessage] = useState('');
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `executing-workspace-${new Date().toISOString().slice(0, 10)}.json`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); notify('Workspace backup downloaded');
  };
  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return;
    try { const value = JSON.parse(await file.text()); const result = importState(value); setMessage(result.message); if (!result.ok) notify(result.message); } catch { setMessage('Choose a valid JSON backup file.'); notify('Could not read that backup'); }
    event.target.value = '';
  };
  const size = new Blob([JSON.stringify(state)]).size;
  return <div className="module"><PageHeader eyebrow="Backup & restore" title="Your workspace data, in your hands." description="Export a JSON snapshot, restore a previous workspace, or reset this workspace and its cloud copy." actions={<Badge tone={syncStatus === 'synced' ? 'success' : 'warning'}><Cloud size={13} />{syncStatus === 'synced' ? 'Supabase synced' : 'Supabase sync'}</Badge>} />
    <div className="backup-grid"><Card className="backup-card"><span className="metric-icon"><Download size={21} /></span><Badge tone="success">Ready to export</Badge><h2>Download a snapshot</h2><p>Save tasks, habits, goals, notes, sessions and preferences as a readable JSON file.</p><Button variant="primary" onClick={exportBackup}><ArrowDownToLine size={16} />Export workspace data</Button><small>{size.toLocaleString()} bytes in this workspace</small></Card><Card className="backup-card"><span className="metric-icon"><Upload size={21} /></span><Badge>Restore workspace</Badge><h2>Bring a backup back</h2><p>Choose an EXECUTING web workspace JSON file. The import is validated before it replaces this workspace and syncs the result.</p><label className="file-button"><FileJson size={16} />Choose JSON file<input type="file" accept=".json,application/json" onChange={importBackup} /></label>{message && <p className="form-message" role="status">{message}</p>}</Card><Card className="backup-card backup-danger"><span className="metric-icon"><RotateCcw size={21} /></span><Badge tone="warning">Start fresh</Badge><h2>Reset the workspace</h2><p>Replace the current workspace with the original realistic sample data and sync that snapshot to Supabase.</p><Button variant="danger" onClick={() => setResetOpen(true)}><RotateCcw size={16} />Reset workspace</Button></Card></div>
    <Card className="section-spaced"><SectionTitle title="What this web workspace stores" meta="Supabase cloud" /><div className="storage-list"><span><Cloud size={16} />Supabase cloud workspace</span><span><LockKeyhole size={16} />Row Level Security</span><span><ShieldCheck size={16} />No signed-out local fallback</span></div><p className="muted-copy">Android’s own backup and restore capabilities are separate from this web workspace. See the product overview for the verified Android feature scope.</p></Card>
    <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset workspace?"><p className="modal-copy">This restores the original realistic sample data in this workspace and its Supabase cloud copy. Export a JSON snapshot first if you want to keep your changes.</p><div className="modal-actions"><Button variant="ghost" onClick={() => setResetOpen(false)}>Keep my data</Button><Button variant="danger" onClick={() => { reset(); setResetOpen(false); }}>Reset workspace</Button></div></Modal>
  </div>;
}

export function Privacy() {
  return <PrivacyContent />;
}

function PrivacyContent() {
  return <div className="module"><PageHeader eyebrow="Privacy & security" title="Your data. Clear choices." description="Google sign-in is required for the web workspace. Your data is synced to Supabase with row-level access controls." />
    <div className="privacy-grid"><Card className="privacy-card"><span className="metric-icon"><ShieldCheck size={22} /></span><h2>Account required</h2><p>The signed-out local demo is disabled. Opening the workspace requires a Google account through Supabase Auth; no browser-only workspace is offered as a fallback.</p><Badge tone="success">Google sign-in</Badge></Card><Card className="privacy-card"><span className="metric-icon"><Cloud size={22} /></span><h2>Google + Supabase</h2><p>Tasks, habits, goals, journal entries, focus sessions and preferences sync to Supabase. Row Level Security restricts each workspace row to its owner; Google handles authentication.</p><Badge>Account cloud sync</Badge></Card><Card className="privacy-card"><span className="metric-icon"><LockKeyhole size={22} /></span><h2>You control the data</h2><p>Export a JSON snapshot, restore a file, reset the workspace, or sign out. Cloud workspace changes are synced only for the signed-in account.</p><Badge>Your choice</Badge></Card></div>
    <Card className="section-spaced"><SectionTitle title="Official documents" meta="EVOREZ LABS" /><div className="legal-links"><a href="/executing/privacy/"><ShieldCheck size={18} /><span><strong>Privacy Policy</strong><small>Android app data and account information</small></span><ChevronRight size={16} /></a><a href="/executing/terms/"><FileJson size={18} /><span><strong>Terms of Service</strong><small>Using the EXECUTING Android application</small></span><ChevronRight size={16} /></a></div></Card>
    <Card className="privacy-note"><Heart size={18} /><p>This page describes the web demo, not a replacement for legal advice or the official Android policies. Google and Supabase provider processing is also governed by their respective terms.</p></Card>
  </div>;
}

const currentCapabilities = ['Tasks, subtasks and daily planning', 'Habit schedules and interactive check-ins', 'Calendar, routines and goals', 'Focus timer and private journal', 'Insights, execution score and streaks', 'Widgets, themes and local backups'];
const upcoming = [
  { title: 'Automatic cloud backup verification', status: 'Verification pending', description: 'The public Android roadmap lists scheduled backup work and runtime verification as pending or in progress.' },
  { title: 'Free / Premium entitlement matrix', status: 'Owner approval pending', description: 'The roadmap says the final free and premium matrix will be frozen after owner approval. No monetization is introduced here.' },
  { title: 'Physical-device UI verification', status: 'On-device QA', description: 'Some recently implemented Android UI behavior still requires physical-device verification according to the public source audit.' },
];

export function Roadmap() {
  return <div className="module"><PageHeader eyebrow="Roadmap & release notes" title="Building in the open." description="A research snapshot from the public EXECUTING repository. Status labels are intentionally explicit." actions={<a className="button button-secondary button-medium" href="https://github.com/evorez/Executing" target="_blank" rel="noreferrer">View source <ExternalLink size={14} /></a>} />
    <div className="roadmap-grid"><Card><SectionTitle title="Current Android capabilities" meta="Verified in public source" /><div className="roadmap-list">{currentCapabilities.map((item) => <div key={item}><Check size={15} /><span>{item}</span><Badge tone="success">Source verified</Badge></div>)}</div></Card><Card><SectionTitle title="Upcoming / verification pending" meta="Not promised as released" /><div className="roadmap-list">{upcoming.map((item) => <div key={item.title}><Clock3 size={15} /><span><strong>{item.title}</strong><small>{item.description}</small></span><Badge tone="warning">{item.status}</Badge></div>)}</div></Card></div>
    <Card className="section-spaced"><SectionTitle title="Release notes" meta="Public repository changelog" /><div className="release-note"><Badge tone="accent">v1.0.0</Badge><div><h3>Initial native Android release implementation</h3><p>The public changelog documents the native Kotlin + Jetpack Compose foundation, habits, planner, focus, journal, insights, widgets, themes and validated backups.</p><a className="text-link" href="https://github.com/evorez/Executing/blob/main/CHANGELOG.md" target="_blank" rel="noreferrer">Read the full changelog <ExternalLink size={13} /></a></div></div></Card>
    <div className="roadmap-links"><a href="https://github.com/evorez/Executing/blob/main/docs/roadmap-v4-owner.md" target="_blank" rel="noreferrer">Owner roadmap <ExternalLink size={13} /></a><a href="https://github.com/evorez/Executing/releases" target="_blank" rel="noreferrer">Verified source releases <ExternalLink size={13} /></a></div>
  </div>;
}
