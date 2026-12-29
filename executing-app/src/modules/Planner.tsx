import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flag, Play, Plus, RotateCcw, SkipForward, Target, Trash2 } from 'lucide-react';
import { useDemo } from '../store';
import { calculateDailyProgress, shiftDate, todayKey, uid } from '../demo';
import type { Goal, ModuleId, Routine } from '../types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, ProgressBar, ProgressRing, SectionTitle } from '../components/ui';
import { TaskList } from '../components/TaskList';
import { TaskForm } from '../components/TaskForm';

function useTaskActions() {
  const { update, notify } = useDemo();
  return {
    toggle: (id: string) => update((current) => ({ ...current, tasks: current.tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task) })),
    remove: (id: string) => { update((current) => ({ ...current, tasks: current.tasks.filter((task) => task.id !== id) })); notify('Task removed from your workspace'); },
    toggleSubtask: (taskId: string, subtaskId: string) => update((current) => ({ ...current, tasks: current.tasks.map((task) => task.id === taskId ? { ...task, subtasks: task.subtasks.map((subtask) => subtask.id === subtaskId ? { ...subtask, done: !subtask.done } : subtask) } : task) })),
  };
}

export function Today({ navigate }: { navigate: (id: ModuleId) => void }) {
  const { state, update } = useDemo();
  const actions = useTaskActions();
  const [formOpen, setFormOpen] = useState(false);
  const date = state.selectedDate || todayKey();
  const progress = calculateDailyProgress(state, date);
  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const changeDate = (next: string) => update((current) => ({ ...current, selectedDate: next }));
  const toggleHabit = (id: string) => update((current) => ({ ...current, habits: current.habits.map((habit) => habit.id === id ? { ...habit, checkins: habit.checkins.includes(date) ? habit.checkins.filter((day) => day !== date) : [...habit.checkins, date] } : habit) }));
  return <div className="module">
    <PageHeader eyebrow="Daily planner" title="Make today feel intentional." description="Plan the day, check in with habits, and keep the next action visible." actions={<><input className="date-input" type="date" aria-label="Planner date" value={date} onChange={(event) => changeDate(event.target.value)} /><Button variant="primary" onClick={() => setFormOpen(true)}><Plus size={16} />Add task</Button></>} />
    <div className="planner-toolbar"><Button variant="ghost" size="small" onClick={() => changeDate(shiftDate(date, -1))}><ChevronLeft size={15} />Previous day</Button><span>{dateLabel}</span><Button variant="ghost" size="small" onClick={() => changeDate(shiftDate(date, 1))}>Next day<ChevronRight size={15} /></Button><Button variant="ghost" size="small" onClick={() => changeDate(todayKey())}>Today</Button></div>
    <div className="planner-summary"><Card className="planner-ring"><ProgressRing value={progress.percent} label={`${progress.percent}%`} caption="daily progress" /><div><Badge tone="success">Daily plan</Badge><h2>{progress.completed} of {progress.total} complete</h2><p>{progress.total === 0 ? 'Add a task or habit to shape your day.' : progress.total - progress.completed ? 'A small step is enough to move forward.' : 'Your plan is complete. Take a moment to reflect.'}</p></div></Card><Card className="planner-quote"><span className="metric-icon"><Clock3 size={20} /></span><Badge>Today’s intention</Badge><h3>Do the important thing before the urgent noise.</h3><Button variant="secondary" onClick={() => navigate('focus')}><Play size={14} fill="currentColor" />Start a focus block</Button></Card></div>
    <div className="two-column-layout"><Card><SectionTitle title="Timeline" meta={`${progress.tasks.length} scheduled tasks`} /><div className="timeline-list">{progress.tasks.length ? [...progress.tasks].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')).map((task) => <div className="timeline-item" key={task.id}><span className="timeline-time">{task.time || 'Anytime'}</span><span className={task.completed ? 'timeline-marker is-done' : 'timeline-marker'}>{task.completed && <Check size={12} />}</span><div><strong>{task.title}</strong><span>{task.priority} priority</span></div></div>) : <EmptyState title="An open day" description="Add a task or enjoy the space." />}</div></Card><Card><SectionTitle title="Habit check-ins" meta={`${progress.completedHabits}/${state.habits.length}`} /><div className="habit-mini-list">{state.habits.map((habit) => { const done = habit.checkins.includes(date); return <div className="habit-mini" key={habit.id}><span className="habit-color" style={{ background: habit.color }} /><div><strong>{habit.title}</strong><span>{habit.category}</span></div><button type="button" className={done ? 'habit-check is-done' : 'habit-check'} aria-label={`${done ? 'Undo' : 'Check in'} ${habit.title}`} onClick={() => toggleHabit(habit.id)}>{done ? <Check size={15} /> : <Plus size={15} />}</button></div>; })}</div></Card></div>
    <Card className="section-spaced"><SectionTitle title="Tasks for this day" meta={`${progress.tasks.length} tasks`} /><TaskList tasks={progress.tasks} onToggle={actions.toggle} onDelete={actions.remove} onToggleSubtask={actions.toggleSubtask} /></Card>
    <TaskForm open={formOpen} onClose={() => setFormOpen(false)} defaultDate={date} />
  </div>;
}

export function Tasks() {
  const { state } = useDemo();
  const actions = useTaskActions();
  const [filter, setFilter] = useState<'all' | 'today' | 'completed'>('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const today = todayKey();
  const filtered = state.tasks.filter((task) => {
    if (filter === 'today' && task.date !== today) return false;
    if (filter === 'completed' && !task.completed) return false;
    return task.title.toLowerCase().includes(query.toLowerCase());
  });
  const completed = state.tasks.filter((task) => task.completed).length;
  return <div className="module"><PageHeader eyebrow="Tasks & subtasks" title="Turn plans into progress." description="Capture the next action, break it down, and check it off." actions={<Button variant="primary" onClick={() => setFormOpen(true)}><Plus size={16} />New task</Button>} />
    <div className="toolbar-card"><div className="segmented-control">{(["all", "today", "completed"] as const).map((item) => <button type="button" key={item} className={filter === item ? 'is-active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All tasks' : item === 'today' ? 'Today' : 'Completed'}</button>)}</div><label className="search-field"><span className="sr-only">Search tasks</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks…" /></label></div>
    <div className="mini-stat-row"><Card><span className="stat-label">Total tasks</span><strong>{state.tasks.length}</strong></Card><Card><span className="stat-label">Completed</span><strong>{completed}</strong></Card><Card><span className="stat-label">Open subtasks</span><strong>{state.tasks.flatMap((task) => task.subtasks).filter((subtask) => !subtask.done).length}</strong></Card></div>
    <Card><SectionTitle title={filter === 'today' ? 'Today’s task list' : filter === 'completed' ? 'Completed tasks' : 'All tasks'} meta={`${filtered.length} shown`} /><TaskList tasks={filtered} onToggle={actions.toggle} onDelete={actions.remove} onToggleSubtask={actions.toggleSubtask} /></Card>
    <TaskForm open={formOpen} onClose={() => setFormOpen(false)} />
  </div>;
}

export function Calendar() {
  const { state, update } = useDemo();
  const actions = useTaskActions();
  const [formOpen, setFormOpen] = useState(false);
  const selected = state.selectedDate || todayKey();
  const [cursor, setCursor] = useState(() => new Date(`${selected}T12:00:00`));
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const start = shiftDate(todayKey(first), -offset);
  const days = Array.from({ length: 42 }, (_, index) => shiftDate(start, index));
  const selectedTasks = state.tasks.filter((task) => task.date === selected);
  const selectDate = (date: string) => { update((current) => ({ ...current, selectedDate: date })); const next = new Date(`${date}T12:00:00`); if (next.getMonth() !== cursor.getMonth()) setCursor(next); };
  const moveMonth = (amount: number) => setCursor((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
  return <div className="module"><PageHeader eyebrow="Calendar & scheduling" title="See the shape of your week." description="Move between days, spot what is planned, and make room for focus." actions={<Button variant="primary" onClick={() => setFormOpen(true)}><Plus size={16} />Schedule task</Button>} />
    <div className="calendar-layout"><Card className="calendar-card"><div className="calendar-toolbar"><Button variant="ghost" size="small" className="icon-button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></Button><h2>{monthLabel}</h2><Button variant="ghost" size="small" className="icon-button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={17} /></Button><Button variant="ghost" size="small" onClick={() => { const now = new Date(); setCursor(now); selectDate(todayKey(now)); }}>Today</Button></div><div className="calendar-weekdays">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid">{days.map((date) => { const dayTasks = state.tasks.filter((task) => task.date === date); const dayHabits = state.habits.filter((habit) => habit.checkins.includes(date)).length; const isSelected = date === selected; const isToday = date === todayKey(); return <button type="button" key={date} className={`${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''} ${new Date(`${date}T12:00:00`).getMonth() !== cursor.getMonth() ? 'is-outside' : ''}`} onClick={() => selectDate(date)}><span>{new Date(`${date}T12:00:00`).getDate()}</span>{dayTasks.length > 0 && <small>{dayTasks.length} task{dayTasks.length > 1 ? 's' : ''}</small>}{dayHabits > 0 && <i style={{ opacity: Math.min(1, dayHabits / 4) }} />}</button>; })}</div></Card>
      <div className="calendar-side"><Card><SectionTitle title={new Date(`${selected}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} meta={`${selectedTasks.length} planned`} /><TaskList tasks={selectedTasks} compact onToggle={actions.toggle} onDelete={actions.remove} onToggleSubtask={actions.toggleSubtask} /><Button variant="secondary" className="full-width-button" onClick={() => setFormOpen(true)}><Plus size={14} />Add to this day</Button></Card><Card className="calendar-note"><CalendarDays size={20} /><h3>Make space for what matters.</h3><p>Select any day to inspect its plan. New tasks appear here immediately.</p></Card></div>
    </div><TaskForm open={formOpen} onClose={() => setFormOpen(false)} defaultDate={selected} />
  </div>;
}

export function Routines() {
  const { state, update, notify } = useDemo();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineDescription, setRoutineDescription] = useState('');
  const [routineSteps, setRoutineSteps] = useState('');
  const active = state.routines.find((routine) => routine.id === activeId) || null;
  const activeIndex = active?.steps.findIndex((step) => !step.done) ?? -1;
  const currentStep = activeIndex >= 0 ? activeIndex : Math.max(0, (active?.steps.length || 1) - 1);
  const setSteps = (routineId: string, steps: Routine['steps']) => update((current) => ({ ...current, routines: current.routines.map((routine) => routine.id === routineId ? { ...routine, steps } : routine) }));
  const toggleStep = (routine: Routine, stepId: string) => setSteps(routine.id, routine.steps.map((step) => step.id === stepId ? { ...step, done: !step.done } : step));
  const nextStep = (routine: Routine) => {
    const next = routine.steps.map((step, index) => index === currentStep ? { ...step, done: true } : step);
    setSteps(routine.id, next);
    if (currentStep >= routine.steps.length - 1) { notify(`${routine.title} complete`); setActiveId(null); }
  };
  const createRoutine = (event: FormEvent) => {
    event.preventDefault();
    const titles = routineSteps.split(',').map((item) => item.trim()).filter(Boolean);
    if (!routineTitle.trim() || !titles.length) return;
    const routine: Routine = {
      id: uid('routine'),
      title: routineTitle.trim(),
      description: routineDescription.trim() || 'A personal routine for your day.',
      steps: titles.map((title) => ({ id: uid('routine-step'), title, minutes: 5, done: false })),
    };
    update((current) => ({ ...current, routines: [...current.routines, routine] }));
    notify('Routine added to your workspace');
    setCreateOpen(false);
    setRoutineTitle('');
    setRoutineDescription('');
    setRoutineSteps('');
  };
  return <div className="module">
    <PageHeader eyebrow="Guided routines" title="Small steps, repeated well." description="Create a routine, walk through it one step at a time, and keep your progress in your cloud workspace." actions={active ? <Button variant="secondary" onClick={() => setActiveId(null)}><RotateCcw size={15} />Exit routine</Button> : <Button variant="primary" onClick={() => setCreateOpen(true)}><Plus size={16} />New routine</Button>} />
    {active ? <Card className="routine-runner">
      <div className="routine-runner-heading"><span className="metric-icon"><Play size={20} /></span><div><Badge tone="accent">In progress</Badge><h2>{active.title}</h2><p>{active.description}</p></div><span className="routine-count">{active.steps.filter((step) => step.done).length}/{active.steps.length}</span></div>
      <ProgressBar value={active.steps.length ? active.steps.filter((step) => step.done).length / active.steps.length * 100 : 0} label={`${active.title} routine progress`} />
      <div className="routine-steps">{active.steps.map((step, index) => <div className={`${index === currentStep ? 'is-current' : ''} ${step.done ? 'is-done' : ''}`} key={step.id}><button type="button" className="check-button" aria-label={`${step.done ? 'Reopen' : 'Complete'} ${step.title}`} onClick={() => toggleStep(active, step.id)}>{step.done && <Check size={14} />}</button><div><strong>{step.title}</strong><span>{step.minutes} min · Step {index + 1}</span></div>{index === currentStep && <Badge tone="accent">Up next</Badge>}</div>)}</div>
      <div className="modal-actions"><Button variant="ghost" onClick={() => setSteps(active.id, active.steps.map((step) => ({ ...step, done: false })))}>Reset routine</Button><Button variant="primary" onClick={() => nextStep(active)}><SkipForward size={15} />{currentStep === active.steps.length - 1 ? 'Finish routine' : 'Complete & next'}</Button></div>
    </Card> : <>
      {!state.routines.length && <EmptyState icon={<Play size={22} />} title="Create your first routine" description="Add a few steps and EXECUTING will guide you through them." action={<Button variant="primary" onClick={() => setCreateOpen(true)}><Plus size={15} />New routine</Button>} />}
      <div className="routine-grid">{state.routines.map((routine) => <Card className="routine-card" key={routine.id}><div className="routine-card-top"><span className="metric-icon"><Play size={19} /></span><Badge>{routine.steps.length} steps</Badge></div><h2>{routine.title}</h2><p>{routine.description}</p><div className="routine-step-preview">{routine.steps.map((step) => <span key={step.id} className={step.done ? 'is-done' : ''}>{step.done && <Check size={11} />}{step.title}</span>)}</div><Button variant="primary" onClick={() => setActiveId(routine.id)}><Play size={14} fill="currentColor" />Start routine</Button></Card>)}</div>
    </>}
    <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a routine">
      <form className="form-stack" onSubmit={createRoutine}>
        <label className="field"><span>Routine name</span><input autoFocus required value={routineTitle} onChange={(event) => setRoutineTitle(event.target.value)} placeholder="e.g. Morning reset" /></label>
        <label className="field"><span>Description</span><input value={routineDescription} onChange={(event) => setRoutineDescription(event.target.value)} placeholder="What is this routine for?" /></label>
        <label className="field"><span>Steps <small>comma separated · 5 minutes each</small></span><input required value={routineSteps} onChange={(event) => setRoutineSteps(event.target.value)} placeholder="Make the bed, Stretch, Plan the day" /></label>
        <div className="modal-actions"><Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button><Button variant="primary" type="submit">Create routine</Button></div>
      </form>
    </Modal>
  </div>;
}

export function Goals() {
  const { state, update, notify } = useDemo();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState(shiftDate(todayKey(), 30));
  const [milestones, setMilestones] = useState('');
  const createGoal = (event: FormEvent) => {
    event.preventDefault(); if (!title.trim()) return;
    const goal: Goal = { id: uid('goal'), title: title.trim(), target: target.trim() || 'Make progress', deadline, milestones: milestones.split(',').map((item) => item.trim()).filter(Boolean).map((item) => ({ id: uid('milestone'), title: item, done: false })) };
    update((current) => ({ ...current, goals: [...current.goals, goal] })); notify('Goal added to your workspace'); setOpen(false); setTitle(''); setTarget(''); setMilestones('');
  };
  const toggleMilestone = (goalId: string, milestoneId: string) => update((current) => ({ ...current, goals: current.goals.map((goal) => goal.id === goalId ? { ...goal, milestones: goal.milestones.map((milestone) => milestone.id === milestoneId ? { ...milestone, done: !milestone.done } : milestone) } : goal) }));
  return <div className="module"><PageHeader eyebrow="Goals & milestones" title="Give your effort a destination." description="Break a meaningful goal into visible milestones and move them forward." actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={16} />New goal</Button>} />
    {!state.goals.length && <EmptyState icon={<Target size={22} />} title="Give your effort a destination" description="Create a goal and break it into small, visible milestones." action={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={15} />New goal</Button>} />}
    <div className="goal-grid">{state.goals.map((goal) => { const done = goal.milestones.filter((milestone) => milestone.done).length; const percent = goal.milestones.length ? Math.round(done / goal.milestones.length * 100) : 0; return <Card className="goal-card" key={goal.id}><div className="goal-card-heading"><span className="goal-icon"><Target size={20} /></span><Badge tone={percent === 100 ? 'success' : 'neutral'}>{percent === 100 ? 'Complete' : 'In motion'}</Badge></div><h2>{goal.title}</h2><p>{goal.target}</p><div className="goal-progress-label"><span>{done} of {goal.milestones.length} milestones</span><strong>{percent}%</strong></div><ProgressBar value={percent} label={`${goal.title} milestone progress`} /><div className="milestone-list">{goal.milestones.map((milestone) => <button type="button" key={milestone.id} className={milestone.done ? 'is-done' : ''} onClick={() => toggleMilestone(goal.id, milestone.id)}><span>{milestone.done && <Check size={12} />}</span>{milestone.title}</button>)}</div><div className="goal-deadline"><Flag size={13} />Target {new Date(`${goal.deadline}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div></Card>; })}</div>
    <Modal open={open} onClose={() => setOpen(false)} title="Create a goal"><form className="form-stack" onSubmit={createGoal}><label className="field"><span>Goal</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What do you want to move forward?" /></label><div className="form-grid"><label className="field"><span>Target</span><input value={target} onChange={(event) => setTarget(event.target.value)} placeholder="e.g. 4 sessions / week" /></label><label className="field"><span>Deadline</span><input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} /></label></div><label className="field"><span>Milestones <small>comma separated</small></span><input value={milestones} onChange={(event) => setMilestones(event.target.value)} placeholder="First draft, review, publish" /></label><div className="modal-actions"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" type="submit">Create goal</Button></div></form></Modal>
  </div>;
}
