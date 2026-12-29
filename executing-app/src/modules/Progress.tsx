import { useState } from 'react';
import { Award, BookOpen, Check, Flame, LockKeyhole, Medal, Shield, Sparkles, Target, TrendingUp, Trophy, Zap } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDemo } from '../store';
import { calculateDailyProgress, calculateScore, currentRank, formatMinutes, getActivityMap, getWeeklyData, habitStreak, ranks, recentDates, todayKey } from '../demo';
import type { ActivityDay, ModuleId } from '../types';
import { Badge, Button, Card, PageHeader, ProgressBar, ProgressRing, SectionTitle } from '../components/ui';
import { Heatmap } from '../components/Heatmap';

const chartTooltip = { background: 'var(--surface-raised)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)' };

export function Insights() {
  const { state } = useDemo();
  const [range, setRange] = useState<'week' | 'month'>('week');
  const week = getWeeklyData(state);
  const activity = getActivityMap(state, 28);
  const month = Array.from({ length: 4 }, (_, index) => {
    const chunk = activity.slice(index * 7, index * 7 + 7);
    return { day: `W${index + 1}`, value: Math.round(chunk.reduce((sum, day) => sum + day.count, 0) / Math.max(1, state.habits.length) * 10), focus: chunk.reduce((sum, day) => sum + day.count * 5, 0) };
  });
  const data = range === 'week' ? week : month;
  const focusMinutes = state.sessions.reduce((sum, session) => sum + session.minutes, 0);
  const completed = state.tasks.filter((task) => task.completed).length;
  const bestStreak = Math.max(0, ...state.habits.map(habitStreak));
  return <div className="module"><PageHeader eyebrow="Insights & statistics" title="See what is moving forward." description="A clear read on your workspace activity, with no fake benchmarks or user counts." actions={<div className="segmented-control">{(['week', 'month'] as const).map((item) => <button type="button" key={item} className={range === item ? 'is-active' : ''} onClick={() => setRange(item)}>{item === 'week' ? 'Week' : 'Month'}</button>)}</div>} />
    <div className="insight-stats"><Card><span className="stat-label">Focus time</span><strong>{formatMinutes(focusMinutes)}</strong><span className="stat-trend"><TrendingUp size={13} />All workspace sessions</span></Card><Card><span className="stat-label">Tasks completed</span><strong>{completed}</strong><span className="stat-trend">Across your plan</span></Card><Card><span className="stat-label">Best habit streak</span><strong>{bestStreak} days</strong><span className="stat-trend"><Flame size={13} />Current rhythm</span></Card><Card><span className="stat-label">Daily completion</span><strong>{calculateDailyProgress(state, todayKey()).percent}%</strong><span className="stat-trend">Tasks + habits</span></Card></div>
    <div className="insights-grid"><Card className="insights-chart"><SectionTitle title={range === 'week' ? 'Daily completion' : 'Four-week rhythm'} meta={range === 'week' ? 'Task + habit completion' : 'Activity intensity'} /><div className="chart-wrap chart-large"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}><defs><linearGradient id="insightFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} /><Tooltip contentStyle={chartTooltip} /><Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2.5} fill="url(#insightFill)" /></AreaChart></ResponsiveContainer></div></Card><Card><SectionTitle title="Focus distribution" meta="Minutes by session" /><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={state.sessions.slice(0, 6).map((session, index) => ({ day: `S${index + 1}`, minutes: session.minutes }))} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} /><Tooltip contentStyle={chartTooltip} /><Bar dataKey="minutes" fill="var(--accent-soft)" radius={[5, 5, 2, 2]} /></BarChart></ResponsiveContainer></div></Card></div>
    <Card className="section-spaced"><SectionTitle title="A useful read" meta="Derived from this workspace" /><div className="insight-narrative"><span className="metric-icon"><Sparkles size={20} /></span><div><h3>{bestStreak >= 5 ? 'Your consistency is doing the heavy lifting.' : 'Small check-ins are creating a pattern.'}</h3><p>{completed} tasks are complete and your workspace includes {formatMinutes(focusMinutes)} of focused time. Use the score weights or focus timer to explore how different actions change the picture.</p></div></div></Card>
  </div>;
}

export function Score() {
  const { state, update } = useDemo();
  const score = calculateScore(state);
  const progress = calculateDailyProgress(state, todayKey());
  const focusMinutes = state.sessions.filter((session) => todayKey(new Date(session.startedAt)) === todayKey()).reduce((sum, session) => sum + session.minutes, 0);
  const totalWeight = state.scoreWeights.tasks + state.scoreWeights.habits + state.scoreWeights.focus || 1;
  const setWeight = (key: keyof typeof state.scoreWeights, value: number) => update((current) => ({ ...current, scoreWeights: { ...current.scoreWeights, [key]: value } }));
  const rows = [
    { key: 'tasks' as const, label: 'Tasks', value: progress.tasks.length ? progress.completedTasks / progress.tasks.length * 100 : 0, detail: `${progress.completedTasks}/${progress.tasks.length} complete`, weight: state.scoreWeights.tasks },
    { key: 'habits' as const, label: 'Habits', value: state.habits.length ? progress.completedHabits / state.habits.length * 100 : 0, detail: `${progress.completedHabits}/${state.habits.length} checked in`, weight: state.scoreWeights.habits },
    { key: 'focus' as const, label: 'Focus', value: Math.min(100, focusMinutes / 60 * 100), detail: `${focusMinutes} / 60 minutes`, weight: state.scoreWeights.focus },
  ];
  return <div className="module"><PageHeader eyebrow="Execution Score" title="A transparent way to see progress." description="Adjust the weights and watch the live score respond. This calculation uses only your workspace data, not a measure of worth." actions={<Badge tone="accent"><Zap size={13} />Live calculation</Badge>} />
    <div className="score-layout"><Card className="score-hero"><ProgressRing value={score} size={190} label={String(score)} caption="Execution Score" /><h2>{score >= 70 ? 'Strong momentum' : score >= 40 ? 'Finding your rhythm' : 'A fresh start'}</h2><p>The score combines today’s tasks, habit check-ins and focus time using your chosen weights.</p></Card><Card className="score-controls"><SectionTitle title="Score weights" meta={`${totalWeight} total points`} /><div className="weight-presets"><Button variant="secondary" size="small" onClick={() => update((current) => ({ ...current, scoreWeights: { tasks: 50, habits: 30, focus: 20 } }))}>Balanced 50 / 30 / 20</Button><Button variant="ghost" size="small" onClick={() => update((current) => ({ ...current, scoreWeights: { tasks: 40, habits: 40, focus: 20 } }))}>Equal-ish</Button></div>{rows.map((row) => <div className="weight-row" key={row.key}><div><strong>{row.label}</strong><span>{row.detail}</span></div><input type="range" min="0" max="100" value={row.weight} aria-label={`${row.label} score weight`} onChange={(event) => setWeight(row.key, Number(event.target.value))} /><output>{row.weight}</output><ProgressBar value={row.value} label={`${row.label} weighted score contribution`} /></div>)}</Card></div>
    <Card className="section-spaced"><SectionTitle title="How the score is calculated" meta="Normalized to 100" /><div className="score-formula"><span>Tasks <strong>{Math.round(state.scoreWeights.tasks / totalWeight * 100)}%</strong></span><i>+</i><span>Habits <strong>{Math.round(state.scoreWeights.habits / totalWeight * 100)}%</strong></span><i>+</i><span>Focus <strong>{Math.round(state.scoreWeights.focus / totalWeight * 100)}%</strong></span></div><p>Each component is capped at 100%, then combined using the normalized weights. Calculations use only your workspace data; no external analytics are involved.</p></Card>
  </div>;
}

export function Ranks() {
  const { state } = useDemo();
  const score = calculateScore(state);
  const rank = currentRank(score);
  const next = ranks.find((item) => item.minimum > score);
  const previousMinimum = rank.minimum;
  const nextMinimum = next?.minimum ?? 100;
  const progress = next ? (score - previousMinimum) / (nextMinimum - previousMinimum) * 100 : 100;
  return <div className="module"><PageHeader eyebrow="Discipline ranks" title="A path, not a label." description="Explore the rank ladder from the Android product and see how this workspace score maps to it." actions={<Badge tone="warning"><Shield size={13} />{rank.name}</Badge>} />
    <Card className="rank-hero"><div className="rank-seal"><Trophy size={34} /></div><div><Badge tone="warning">Current workspace rank</Badge><h2>{rank.name}</h2><p>{rank.description}</p><ProgressBar value={progress} label={`${rank.name} rank progress`} /><span>{next ? `${Math.max(0, next.minimum - score)} points to ${next.name}` : 'Top of the rank path'}</span></div><div className="rank-score"><strong>{score}</strong><span>score</span></div></Card>
    <div className="rank-path">{ranks.map((item, index) => { const active = item.name === rank.name; const reached = score >= item.minimum; return <Card className={`${active ? 'is-current' : ''} ${reached ? 'is-reached' : ''}`} key={item.name}><div className="rank-step"><span>{reached ? <Check size={15} /> : index + 1}</span>{index < ranks.length - 1 && <i />}</div><div><Badge tone={active ? 'warning' : 'neutral'}>{active ? 'Current' : reached ? 'Reached' : 'Ahead'}</Badge><h3>{item.name}</h3><p>{item.description}</p><small>{item.minimum}+ score</small></div></Card>; })}</div>
  </div>;
}

export function Streaks({ navigate }: { navigate: (id: ModuleId) => void }) {
  const { state, update } = useDemo();
  const [habitId, setHabitId] = useState(state.habits[0]?.id || '');
  const [selectedDay, setSelectedDay] = useState<ActivityDay | null>(null);
  const habit = state.habits.find((item) => item.id === habitId) || state.habits[0];
  const days = getActivityMap(state, 84);
  return <div className="module"><PageHeader eyebrow="Streaks & heatmaps" title="Consistency you can see." description="Select a day in the heatmap to inspect the activity behind it." actions={state.habits.length ? <select className="select-compact" aria-label="Filter habit streak" value={habit?.id || ''} onChange={(event) => setHabitId(event.target.value)}>{state.habits.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select> : <Badge>No habits yet</Badge>} />
    <Card className="heatmap-full-card"><SectionTitle title="Your activity landscape" meta="Last 12 weeks · your activity" /><Heatmap state={state} onSelect={setSelectedDay} />{selectedDay && <div className="heatmap-selection"><Badge tone="accent">Selected day</Badge><strong>{selectedDay.date}</strong><span>{selectedDay.count} recorded activities</span><Button variant="ghost" size="small" onClick={() => { update((current) => ({ ...current, selectedDate: selectedDay.date })); navigate('today'); }}>Open in planner</Button></div>}</Card>
    <div className="streak-grid">{state.habits.map((item) => <Card className="streak-card" key={item.id}><span className="habit-color" style={{ background: item.color }} /><div><h3>{item.title}</h3><p>{habitStreak(item)} day current streak</p></div><Flame size={20} /></Card>)}</div>
    {habit && <Card className="section-spaced"><SectionTitle title={`${habit.title} · recent check-ins`} meta={`${habit.checkins.length} total`} /><div className="checkin-history">{recentDates(14).reverse().map((date) => <span key={date} className={habit.checkins.includes(date) ? 'is-done' : ''}>{habit.checkins.includes(date) ? <Check size={13} /> : null}<small>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></span>)}</div></Card>}
  </div>;
}

export function Achievements() {
  const { state } = useDemo();
  const score = calculateScore(state);
  const completed = state.tasks.filter((task) => task.completed).length;
  const bestStreak = Math.max(0, ...state.habits.map(habitStreak));
  const badges = [
    { title: 'First step', description: 'Complete your first task.', icon: Target, earned: completed >= 1, progress: Math.min(100, completed * 100) },
    { title: 'On a roll', description: 'Reach a five-day habit streak.', icon: Flame, earned: bestStreak >= 5, progress: Math.min(100, bestStreak / 5 * 100) },
    { title: 'Deep work', description: 'Log a 25-minute focus session.', icon: Zap, earned: state.sessions.some((session) => session.minutes >= 25), progress: state.sessions.some((session) => session.minutes >= 25) ? 100 : 0 },
    { title: 'Big picture', description: 'Reach a 70 Execution Score.', icon: TrendingUp, earned: score >= 70, progress: Math.min(100, score / 70 * 100) },
    { title: 'Reflective mind', description: 'Write a notebook entry.', icon: BookOpen, earned: state.notes.some((note) => note.body.trim().length > 0), progress: state.notes.some((note) => note.body.trim().length > 0) ? 100 : 0 },
    { title: 'Finisher', description: 'Complete every task in your workspace.', icon: Trophy, earned: state.tasks.length > 0 && state.tasks.every((task) => task.completed), progress: state.tasks.length ? completed / state.tasks.length * 100 : 0 },
  ];
  return <div className="module"><PageHeader eyebrow="Achievements" title="Celebrate the evidence." description="Badges are earned from your own cloud workspace activity." actions={<Badge tone="success"><Award size={13} />{badges.filter((badge) => badge.earned).length} earned</Badge>} />
    <div className="achievement-grid">{badges.map((badge) => { const Icon = badge.earned ? badge.icon : LockKeyhole; return <Card className={badge.earned ? 'achievement-card is-earned' : 'achievement-card'} key={badge.title}><div className="achievement-icon"><Icon size={25} /></div><Badge tone={badge.earned ? 'success' : 'neutral'}>{badge.earned ? 'Earned' : 'In progress'}</Badge><h2>{badge.title}</h2><p>{badge.description}</p><ProgressBar value={badge.progress} label={`${badge.title} achievement progress`} /><small>{Math.round(badge.progress)}% of the way there</small></Card>; })}</div>
  </div>;
}
