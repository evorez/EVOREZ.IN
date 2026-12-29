import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, ChevronDown, Clock3, ExternalLink, Flame, Github, Globe2, Heart, LockKeyhole, Play, ShieldCheck, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import type { ModuleId } from '../types';
import { useDemo } from '../store';
import { useAuth } from '../auth';
import { calculateDailyProgress, getGreeting, todayKey } from '../demo';
import { Badge, Button, Card, Logo, PageHeader, ProgressRing } from '../components/ui';

const tour = [
  { id: 'today' as ModuleId, title: 'Plan the day', description: 'A daily planner that makes the next action visible.', icon: CalendarDays },
  { id: 'habits' as ModuleId, title: 'Build the rhythm', description: 'Check in, revisit history and see your streak.', icon: Flame },
  { id: 'focus' as ModuleId, title: 'Protect focus', description: 'A real countdown, stopwatch and Pomodoro timer.', icon: Clock3 },
  { id: 'journal' as ModuleId, title: 'Make space to reflect', description: 'A cloud-synced notebook with autosave.', icon: BookOpen },
  { id: 'insights' as ModuleId, title: 'See the progress', description: 'Live charts, score weights and activity heatmaps.', icon: Target },
  { id: 'themes' as ModuleId, title: 'Make it yours', description: 'Light, dark, accents and comfort settings.', icon: Sparkles },
];

const faqs = [
  { q: 'Is this the Android app itself?', a: 'No. This is an interactive React web workspace for the EXECUTING Android product. The native Android application is a separate product by EVOREZ LABS.' },
  { q: 'Does the web workspace require an account?', a: 'Yes. Google sign-in through Supabase Auth is required, and Row Level Security restricts cloud workspace rows to their owner.' },
  { q: 'Are the dashboard numbers real user statistics?', a: 'They are live calculations from your own workspace activity. There are no fabricated reviews, download counts or user totals.' },
  { q: 'Where can I install EXECUTING?', a: 'The public GitHub repository is the verified source and release location. No direct APK asset is currently linked; use its build instructions to create a local APK.' },
  { q: 'Which features are upcoming?', a: 'The roadmap labels verification-pending and owner-approval items separately from capabilities documented in the public Android source.' },
];

function PhonePreview({ navigate }: { navigate: (id: ModuleId) => void }) {
  const { state } = useDemo();
  const { user } = useAuth();
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'there';
  const initial = displayName.charAt(0).toUpperCase();
  const today = todayKey();
  const progress = calculateDailyProgress(state, today);
  const tasks = progress.tasks.slice(0, 2);
  const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return <div className="product-phone">
    <div className="phone-speaker" />
    <div className="phone-status"><span>{time}</span><span>● ●</span></div>
    <div className="phone-app-header"><Logo compact /><span className="phone-avatar">{initial}</span></div>
    <div className="phone-greeting"><small>{getGreeting()}, {displayName}</small><strong>Make today count.</strong></div>
    <div className="phone-ring-row"><ProgressRing value={progress.percent} size={94} label={`${progress.percent}%`} caption="daily" /><div><Badge tone={progress.total > 0 && progress.percent === 100 ? 'success' : 'neutral'}>{progress.total === 0 ? 'Ready when you are' : progress.percent === 100 ? 'Complete' : 'On track'}</Badge><strong>{progress.completed} of {progress.total} complete</strong><span>{progress.total === 0 ? 'Add your first task' : 'Keep the rhythm'}</span></div></div>
    {tasks.length ? tasks.map((task) => <div className="phone-task" key={task.id}><span className={task.completed ? 'phone-check is-done' : 'phone-check'}>{task.completed && <Check size={12} />}</span><div><strong>{task.title}</strong><small>{task.time || 'Anytime'} · {task.priority} priority</small></div></div>) : <div className="phone-task"><span className="phone-check" /><div><strong>Your plan is clear</strong><small>Add a task from the overview</small></div></div>}
    <button type="button" className="phone-focus-button" onClick={() => navigate('focus')}><Play size={13} fill="currentColor" />Start focus</button>
    <div className="phone-bottom-nav" aria-hidden="true"><span className="is-active">Home</span><span>Today</span><span>Focus</span><span>More</span></div>
  </div>;
}

export function ProductShowcase({ navigate }: { navigate: (id: ModuleId) => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  return <div className="module product-module">
    <section className="product-hero"><div className="product-hero-copy"><Badge tone="accent"><span className="live-dot" />EVOREZ LABS · ANDROID PRODUCT</Badge><h1>Less intention.<br /><em>More execution.</em></h1><p>EXECUTING brings tasks, habits, planning, focus, reflection and progress into one calm productivity ecosystem.</p><div className="product-ctas"><a className="button button-primary button-large" href="https://github.com/evorez/Executing" target="_blank" rel="noreferrer"><Github size={16} />View Android source<ExternalLink size={14} /></a><Button variant="secondary" size="large" onClick={() => navigate('overview')}>Explore EXECUTING<ArrowRight size={16} /></Button></div><div className="product-proof"><span><ShieldCheck size={14} />Android offline-first</span><span><LockKeyhole size={14} />Private by design</span><span><Globe2 size={14} />Android 8.0+</span></div><a className="text-link" href="https://github.com/evorez/Executing/releases" target="_blank" rel="noreferrer">Verified source & release history <ArrowUpRight size={14} /></a></div><div className="product-hero-visual"><div className="visual-orbit visual-orbit-one" /><div className="visual-orbit visual-orbit-two" /><PhonePreview navigate={navigate} /><div className="preview-label"><span className="live-dot" />Interactive web preview</div></div></section>
    <section className="product-section"><PageHeader eyebrow="A complete daily loop" title="From intention to reflection." description="Explore the web workspace modules below. Each one is a working workspace backed by your account-scoped cloud sync." /><div className="tour-grid">{tour.map((item) => { const Icon = item.icon; return <button type="button" className="tour-card" key={item.id} onClick={() => navigate(item.id)}><span className="metric-icon"><Icon size={20} /></span><div><h2>{item.title}</h2><p>{item.description}</p></div><ArrowUpRight size={17} /></button>; })}</div></section>
    <section className="product-section product-release"><div className="release-copy"><Badge tone="accent">PRODUCT SHOWCASE</Badge><h2>Built for the work<br />behind the work.</h2><p>The public Android source documents a native Kotlin + Jetpack Compose app with a focused feature set: planning, habits, routines, goals, focus, journal, analytics, widgets, themes and validated local backups.</p><div className="release-actions"><a className="button button-secondary button-medium" href="https://github.com/evorez/Executing" target="_blank" rel="noreferrer">Open source repository <ExternalLink size={14} /></a><a className="button button-ghost button-medium" href="#/roadmap" onClick={(event) => { event.preventDefault(); navigate('roadmap'); }}>Read roadmap <ArrowRight size={14} /></a></div></div><Card className="release-card"><div className="release-card-top"><span className="metric-icon"><Trophy size={20} /></span><Badge tone="success">Public changelog</Badge></div><h3>v1.0.0 · Initial native release</h3><p>Native foundation, habits and Daily Grid, planner and goals, Focus Mode, notebook journal, insights, widgets, themes and backup capabilities.</p><a className="text-link" href="https://github.com/evorez/Executing/blob/main/CHANGELOG.md" target="_blank" rel="noreferrer">Read release notes <ArrowUpRight size={14} /></a></Card></section>
    <section className="product-section faq-section"><PageHeader eyebrow="FAQ" title="A few clear answers." description="What this workspace is, what it stores, and where to find the Android app." /><div className="faq-list">{faqs.map((faq, index) => <div className={openFaq === index ? 'faq-item is-open' : 'faq-item'} key={faq.q}><button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{faq.q}</span><ChevronDown size={17} /></button>{openFaq === index && <p>{faq.a}</p>}</div>)}</div></section>
    <section className="product-legal"><div><Logo /><p>Thoughtful tools for a more intentional day.</p></div><div className="product-legal-links"><a href="/executing/privacy/">Privacy policy</a><a href="/executing/terms/">Terms of service</a><a href="/" >EVOREZ LABS home <ArrowUpRight size={13} /></a></div><span>© {new Date().getFullYear()} EVOREZ LABS · Web workspace</span></section>
  </div>;
}
