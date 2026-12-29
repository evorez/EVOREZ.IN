import { useState } from 'react';
import { ArrowUpRight, Cloud, Check, ChevronRight, Clock3, Flame, ListChecks, Play, Plus, Sparkles, Target, TrendingUp, Trophy, Zap } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDemo } from '../store';
import { useAuth } from '../auth';
import { calculateDailyProgress, calculateScore, currentRank, formatMinutes, formatTime, getGreeting, getWeeklyData, habitStreak, todayKey } from '../demo';
import type { ModuleId } from '../types';
import { Badge, Button, Card, EmptyState, PageHeader, ProgressBar, ProgressRing, SectionTitle } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { Heatmap } from '../components/Heatmap';
import { TaskForm } from '../components/TaskForm';

export function Dashboard({ navigate }: { navigate: (id: ModuleId) => void }) {
  const { state, update, syncStatus } = useDemo();
  const { user } = useAuth();
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'there';
  const workspaceDescription = syncStatus === 'synced'
    ? 'A calm place for the day ahead. Your tasks and progress are synced to your account.'
    : syncStatus === 'error'
      ? 'A calm place for the day ahead. Your latest changes are waiting to sync.'
      : 'A calm place for the day ahead. Add your first task to begin your plan.';
  const [formOpen, setFormOpen] = useState(false);
  const today = todayKey();
  const progress = calculateDailyProgress(state, today);
  const score = calculateScore(state);
  const rank = currentRank(score);
  const week = getWeeklyData(state);
  const todayTasks = progress.tasks.slice(0, 5);
  const show = (widget: string) => state.activeWidgets.includes(widget);
  const toggleTask = (id: string) => update((current) => ({ ...current, tasks: current.tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task) }));
  const deleteTask = (id: string) => update((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== id) }));
  const toggleHabit = (id: string) => {
    update((current) => ({ ...current, habits: current.habits.map((habit) => {
      if (habit.id !== id) return habit;
      const done = habit.checkins.includes(today);
      return { ...habit, checkins: done ? habit.checkins.filter((date) => date !== today) : [...habit.checkins, today] };
    }) }));
  };
  const recentSessions = [...state.sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 3);

  return <div className="module dashboard-module">
    <PageHeader eyebrow={`${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · Personal workspace`} title={<>{getGreeting()}, <span className="accent-text">{displayName}</span></>} description={workspaceDescription} actions={<><Button variant="secondary" onClick={() => setFormOpen(true)}><Plus size={16} />Add task</Button><Button variant="primary" onClick={() => navigate('focus')}><Play size={15} fill="currentColor" />Start focus</Button></>} />

    <div className="metric-grid">
      {show('progress') && <Card className="metric-card progress-metric"><div><Badge tone="success"><span className="live-dot" />Today's progress</Badge><h2>{progress.completed} <span>of {progress.total}</span></h2><p>{progress.total === 0 ? 'Add your first task to begin your plan.' : progress.total - progress.completed ? `${progress.total - progress.completed} small steps left` : 'Everything is complete. Nice work.'}</p></div><ProgressRing value={progress.percent} label={`${progress.percent}%`} caption="complete" size={124} /></Card>}
      {show('score') && <Card className="metric-card score-metric"><div className="metric-icon"><Zap size={20} /></div><Badge>Execution Score</Badge><div className="big-number">{score}<span>/100</span></div><p>{score >= 70 ? 'Strong momentum. Keep the rhythm.' : 'A little progress goes a long way.'}</p><div className="metric-footer"><TrendingUp size={15} /><span>Live from your workspace</span><button type="button" onClick={() => navigate('score')}>Customize <ChevronRight size={13} /></button></div></Card>}
      {show('rank') && <Card className="metric-card rank-metric"><div className="metric-icon rank-icon"><Trophy size={21} /></div><Badge tone="warning">Discipline rank</Badge><h2>{rank.name}</h2><p>{rank.description}</p><button type="button" className="text-link" onClick={() => navigate('ranks')}>View rank path <ArrowUpRight size={14} /></button></Card>}
    </div>

    <div className="dashboard-grid">
      {show('today') && <Card className="dashboard-card today-card"><SectionTitle title="Today's tasks" meta={`${progress.completedTasks}/${progress.tasks.length} done`} action={<Button variant="ghost" size="small" onClick={() => navigate('tasks')}>View all <ChevronRight size={14} /></Button>} /><TaskList tasks={todayTasks} compact onToggle={toggleTask} onDelete={deleteTask} onToggleSubtask={() => undefined} /><Button variant="ghost" size="small" className="full-width-button" onClick={() => setFormOpen(true)}><Plus size={14} />Quick capture</Button></Card>}
      {show('habits') && <Card className="dashboard-card habits-card"><SectionTitle title="Active habits" meta={`${progress.completedHabits}/${state.habits.length} checked in`} action={<Button variant="ghost" size="small" onClick={() => navigate('habits')}>Manage <ChevronRight size={14} /></Button>} /><div className="habit-mini-list">{!state.habits.length && <EmptyState title="Start your first habit" description="Create a habit and check in as you go." action={<Button variant="ghost" size="small" onClick={() => navigate('habits')}>Create a habit</Button>} />}{state.habits.slice(0, 4).map((habit) => { const done = habit.checkins.includes(today); return <div className="habit-mini" key={habit.id}><span className="habit-color" style={{ background: habit.color }} /><div><strong>{habit.title}</strong><span><Flame size={12} />{habitStreak(habit)} day streak</span></div><button type="button" className={done ? 'habit-check is-done' : 'habit-check'} aria-label={`${done ? 'Undo' : 'Check in'} ${habit.title}`} aria-pressed={done} onClick={() => toggleHabit(habit.id)}>{done ? <Check size={15} /> : <Plus size={15} />}</button></div>; })}</div></Card>}
      {show('weekly') && <Card className="dashboard-card chart-card"><SectionTitle title="Weekly performance" meta="Task + habit completion" action={<Badge tone="success"><TrendingUp size={12} />Live</Badge>} /><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={week} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} domain={[0, 100]} /><Tooltip cursor={{ fill: 'var(--hover)' }} contentStyle={{ background: 'var(--surface-raised)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)' }} /><Bar dataKey="value" fill="var(--accent)" radius={[5, 5, 2, 2]} maxBarSize={28} /></BarChart></ResponsiveContainer></div></Card>}
      {show('heatmap') && <Card className="dashboard-card heatmap-card"><SectionTitle title="Activity heatmap" meta="Last 12 weeks" action={<Button variant="ghost" size="small" onClick={() => navigate('streaks')}>Explore <ChevronRight size={14} /></Button>} /><Heatmap state={state} compact /><div className="heatmap-caption"><span><span className="caption-dot" />Consistency, not perfection</span><strong>{state.habits.reduce((sum, habit) => sum + habitStreak(habit), 0)} total streak days</strong></div></Card>}
      {show('goals') && <Card className="dashboard-card goals-card"><SectionTitle title="Upcoming goals" meta={`${state.goals.length} in motion`} action={<Button variant="ghost" size="small" onClick={() => navigate('goals')}>View goals <ChevronRight size={14} /></Button>} /><div className="goal-mini-list">{!state.goals.length && <EmptyState title="Give your effort a destination" description="Create a goal and break it into milestones." action={<Button variant="ghost" size="small" onClick={() => navigate('goals')}>Create a goal</Button>} />}{state.goals.slice(0, 3).map((goal) => { const done = goal.milestones.filter((milestone) => milestone.done).length; const percent = goal.milestones.length ? Math.round(done / goal.milestones.length * 100) : 0; return <button type="button" className="goal-mini" key={goal.id} onClick={() => navigate('goals')}><span className="goal-icon"><Target size={17} /></span><span><strong>{goal.title}</strong><small>{done}/{goal.milestones.length} milestones</small><ProgressBar value={percent} label={`${goal.title} milestone progress`} /></span><ChevronRight size={15} /></button>; })}</div></Card>}
      {show('focus') && <Card className="dashboard-card focus-card"><div className="focus-card-glow" /><SectionTitle title="Focus session" meta="Protect your attention" /><div className="focus-mini-content"><div className="focus-mini-icon"><Clock3 size={24} /></div><div><strong>Make room for deep work</strong><p>Start a countdown or Pomodoro session linked to your next task.</p></div><Button variant="primary" onClick={() => navigate('focus')}><Play size={14} fill="currentColor" />Begin</Button></div><div className="focus-presets"><span>10 min</span><span>25 min</span><span>50 min</span></div></Card>}
      {show('activity') && <Card className="dashboard-card activity-card"><SectionTitle title="Recent activity" meta="Your workspace trail" /><div className="activity-list">{!recentSessions.length && !state.tasks.some((task) => task.completed) && <EmptyState title="No activity yet" description="Complete a task or focus session to see it here." />}{recentSessions.map((session) => <div className="activity-item" key={session.id}><span className="activity-icon"><Zap size={15} /></span><div><strong>Focus session · {formatMinutes(session.minutes)}</strong><span>{formatTime(session.startedAt)}</span></div><Badge>{session.mode}</Badge></div>)}{state.tasks.filter((task) => task.completed).slice(0, 2).map((task) => <div className="activity-item" key={task.id}><span className="activity-icon activity-check"><Check size={14} /></span><div><strong>{task.title}</strong><span>Completed · {task.date}</span></div></div>)}</div></Card>}
      {show('insight') && <Card className="dashboard-card insight-card"><div className="insight-icon"><Sparkles size={20} /></div><Badge tone="accent">A useful nudge</Badge><h3>{progress.percent >= 70 ? 'You are building real momentum.' : 'One thing at a time.'}</h3><p>{progress.percent >= 70 ? 'Your next focus block can carry the rest of the day forward.' : 'Pick the task that would make today feel lighter, then give it your full attention.'}</p><button type="button" className="text-link" onClick={() => navigate('insights')}>See your insights <ArrowUpRight size={14} /></button></Card>}
    </div>
    <div className="workspace-footnote"><Cloud size={14} /><span>Your tasks, habits and progress are saved to your account-scoped cloud workspace.</span><button type="button" onClick={() => navigate('product')}>Explore product <ChevronRight size={13} /></button></div>
    <TaskForm open={formOpen} onClose={() => setFormOpen(false)} />
  </div>;
}
