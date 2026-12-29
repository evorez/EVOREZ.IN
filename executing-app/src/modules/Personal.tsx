import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BatteryMedium, BookOpen, Check, ChevronRight, Droplets, Flame, Moon, Pause, Play, Plus, RotateCcw, Save, Smile, Trash2 } from 'lucide-react';
import { useDemo } from '../store';
import { formatMinutes, formatTime, habitStreak, recentDates, shiftDate, todayKey, uid } from '../demo';
import type { Habit, Note, Tracker } from '../types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, ProgressBar, ProgressRing, SectionTitle, Toggle } from '../components/ui';

export function Habits() {
  const { state, update, notify } = useDemo();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Wellbeing');
  const [color, setColor] = useState('#e34b5d');
  const days = recentDates(7);
  const createHabit = (event: FormEvent) => {
    event.preventDefault(); if (!title.trim()) return;
    const habit: Habit = { id: uid('habit'), title: title.trim(), category: category.trim() || 'Personal', color, checkins: [] };
    update((current) => ({ ...current, habits: [...current.habits, habit] })); notify('Habit added to your workspace'); setOpen(false); setTitle('');
  };
  const toggleDate = (id: string, date: string) => update((current) => ({ ...current, habits: current.habits.map((habit) => habit.id === id ? { ...habit, checkins: habit.checkins.includes(date) ? habit.checkins.filter((day) => day !== date) : [...habit.checkins, date] } : habit) }));
  return <div className="module"><PageHeader eyebrow="Habit tracker" title="Keep the rhythm, not the pressure." description="Check in for any day, see your streak, and build consistency at your own pace." actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={16} />New habit</Button>} />
    <div className="habit-summary"><Card><span className="metric-icon"><Flame size={20} /></span><div><span className="stat-label">Best current streak</span><strong>{Math.max(0, ...state.habits.map(habitStreak))} days</strong></div></Card><Card><span className="metric-icon"><Check size={20} /></span><div><span className="stat-label">Checked in today</span><strong>{state.habits.filter((habit) => habit.checkins.includes(todayKey())).length} / {state.habits.length}</strong></div></Card><Card><span className="metric-icon"><BookOpen size={20} /></span><div><span className="stat-label">Active habits</span><strong>{state.habits.length}</strong></div></Card></div>
    {!state.habits.length && <EmptyState title="Start your first habit" description="Create a habit, then check in for any day." action={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={15} />New habit</Button>} />}
    <div className="habit-grid">{state.habits.map((habit) => <Card className="habit-card" key={habit.id}><div className="habit-card-heading"><span className="habit-color habit-color-large" style={{ background: habit.color }} /><div><h2>{habit.title}</h2><span>{habit.category}</span></div><button type="button" className="delete-button" aria-label={`Delete ${habit.title}`} onClick={() => update((current) => ({ ...current, habits: current.habits.filter((item) => item.id !== habit.id) }))}><Trash2 size={15} /></button></div><div className="habit-streak"><Flame size={17} /><strong>{habitStreak(habit)}</strong><span>day current streak</span></div><div className="habit-week">{days.map((date) => { const done = habit.checkins.includes(date); return <button type="button" key={date} className={done ? 'is-done' : ''} aria-label={`${done ? 'Undo' : 'Check in'} ${habit.title} on ${date}`} aria-pressed={done} onClick={() => toggleDate(habit.id, date)}><span>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'narrow' })}</span><span>{done ? <Check size={13} /> : new Date(`${date}T12:00:00`).getDate()}</span></button>; })}</div><Button variant={habit.checkins.includes(todayKey()) ? 'secondary' : 'primary'} className="full-width-button" onClick={() => toggleDate(habit.id, todayKey())}>{habit.checkins.includes(todayKey()) ? <><RotateCcw size={14} />Undo today</> : <><Plus size={14} />Check in today</>}</Button></Card>)}</div>
    <Modal open={open} onClose={() => setOpen(false)} title="Create a habit"><form className="form-stack" onSubmit={createHabit}><label className="field"><span>Habit name</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Read for ten minutes" /></label><label className="field"><span>Category</span><input value={category} onChange={(event) => setCategory(event.target.value)} /></label><label className="field"><span>Accent color</span><input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><div className="modal-actions"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" type="submit">Add habit</Button></div></form></Modal>
  </div>;
}

export function Journal() {
  const { state, update, notify } = useDemo();
  const [selectedId, setSelectedId] = useState(state.notes[0]?.id || '');
  const selected = state.notes.find((note) => note.id === selectedId) || state.notes[0];
  const [title, setTitle] = useState(selected?.title || '');
  const [body, setBody] = useState(selected?.body || '');
  const [saved, setSaved] = useState(true);
  useEffect(() => { if (selected) { setTitle(selected.title); setBody(selected.body); setSelectedId(selected.id); } }, [selectedId]);
  useEffect(() => {
    if (!selected || (title === selected.title && body === selected.body)) { setSaved(true); return; }
    setSaved(false);
    const timer = setTimeout(() => {
      update((current) => ({ ...current, notes: current.notes.map((note) => note.id === selected.id ? { ...note, title: title.trim() || 'Untitled note', body, updated: new Date().toISOString() } : note) }));
      setSaved(true);
    }, 650);
    return () => clearTimeout(timer);
  }, [title, body, selected, update]);
  const selectNote = (note: Note) => { setSelectedId(note.id); setTitle(note.title); setBody(note.body); setSaved(true); };
  const newNote = () => { const note: Note = { id: uid('note'), title: 'Untitled reflection', body: '', updated: new Date().toISOString() }; update((current) => ({ ...current, notes: [note, ...current.notes] })); setSelectedId(note.id); setTitle(note.title); setBody(note.body); notify('New notebook entry created'); };
  const deleteNote = () => { if (!selected) return; update((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== selected.id) })); const next = state.notes.find((note) => note.id !== selected.id); setSelectedId(next?.id || ''); setTitle(next?.title || ''); setBody(next?.body || ''); notify('Notebook entry deleted'); };
  return <div className="module"><PageHeader eyebrow="Journal & notebooks" title="A private place to think." description="Write freely. Your notebook autosaves to your cloud workspace as you type." actions={<Button variant="primary" onClick={newNote}><Plus size={16} />New entry</Button>} />
    <div className="journal-layout"><Card className="notebook-list"><SectionTitle title="Notebooks" meta={`${state.notes.length} entries`} />{state.notes.length ? state.notes.map((note) => <button type="button" key={note.id} className={selected?.id === note.id ? 'notebook-item is-active' : 'notebook-item'} onClick={() => selectNote(note)}><span className="notebook-icon"><BookOpen size={17} /></span><span><strong>{note.title}</strong><small>{new Date(note.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></span><ChevronRight size={14} /></button>) : <EmptyState title="No entries yet" description="Start a new reflection." action={<Button variant="ghost" size="small" onClick={newNote}>New entry</Button>} />}</Card><Card className="editor-card">{selected ? <><div className="editor-toolbar"><span className={saved ? 'save-status is-saved' : 'save-status'}>{saved ? <Check size={13} /> : <Save size={13} />}{saved ? 'Saved in workspace' : 'Saving…'}</span><Button variant="ghost" size="small" onClick={deleteNote} disabled={!selected}><Trash2 size={14} />Delete</Button></div><input className="note-title-input" aria-label="Note title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Note title" /><textarea className="note-body-input" aria-label="Note body" value={body} onChange={(event) => setBody(event.target.value)} placeholder="What is on your mind?" /><div className="editor-footer"><span>{body.trim() ? body.trim().split(/\s+/).length : 0} words</span><span>Cloud workspace notebook</span></div></> : <EmptyState title="Start your first reflection" description="Create a notebook entry and let your thoughts autosave." action={<Button variant="primary" onClick={newNote}><Plus size={15} />New entry</Button>} />}</Card></div>
  </div>;
}

const trackerIcons = { water: Droplets, sleep: Moon, mood: Smile, energy: BatteryMedium, custom: Plus };
export function Trackers() {
  const { state, update, notify } = useDemo();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [unit, setUnit] = useState('units');
  const addTracker = (event: FormEvent) => { event.preventDefault(); if (!title.trim()) return; const tracker: Tracker = { id: uid('tracker'), title: title.trim(), value: 0, unit: unit.trim() || 'units', max: 10, icon: 'custom' }; update((current) => ({ ...current, trackers: [...current.trackers, tracker] })); notify('Tracker added'); setOpen(false); setTitle(''); };
  const changeValue = (id: string, value: number) => update((current) => ({ ...current, trackers: current.trackers.map((tracker) => tracker.id === id ? { ...tracker, value: Math.max(0, Math.min(tracker.max, value)) } : tracker) }));
  return <div className="module"><PageHeader eyebrow="Personal trackers" title="Notice what your body needs." description="Log water, sleep, mood and energy without turning the day into a competition." actions={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={16} />Custom tracker</Button>} />
    {!state.trackers.length && <EmptyState title="Create your first tracker" description="Log water, sleep, mood, energy, or anything else that matters." action={<Button variant="primary" onClick={() => setOpen(true)}><Plus size={15} />Custom tracker</Button>} />}
    <div className="tracker-grid">{state.trackers.map((tracker) => { const Icon = trackerIcons[tracker.icon] || Plus; const percent = tracker.max ? tracker.value / tracker.max * 100 : 0; return <Card className="tracker-card" key={tracker.id}><div className="tracker-heading"><span className="metric-icon"><Icon size={20} /></span><Badge>{tracker.unit}</Badge></div><h2>{tracker.title}</h2><div className="tracker-value">{tracker.value}<span>{tracker.unit}</span></div><ProgressBar value={percent} label={`${tracker.title} target progress`} /><input type="range" min="0" max={tracker.max} value={tracker.value} aria-label={`${tracker.title} value`} onChange={(event) => changeValue(tracker.id, Number(event.target.value))} /><div className="tracker-controls"><Button variant="ghost" size="small" aria-label={`Decrease ${tracker.title}`} onClick={() => changeValue(tracker.id, tracker.value - 1)}>−</Button><span>Adjust your log</span><Button variant="ghost" size="small" aria-label={`Increase ${tracker.title}`} onClick={() => changeValue(tracker.id, tracker.value + 1)}>+</Button></div></Card>; })}</div>
    <Modal open={open} onClose={() => setOpen(false)} title="Create a personal tracker"><form className="form-stack" onSubmit={addTracker}><label className="field"><span>Tracker name</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Minutes outside" /></label><label className="field"><span>Unit</span><input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="e.g. minutes" /></label><div className="modal-actions"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" type="submit">Add tracker</Button></div></form></Modal>
  </div>;
}

type FocusMode = 'countdown' | 'stopwatch' | 'pomodoro';
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export function Focus() {
  const { state, update, notify } = useDemo();
  const [mode, setMode] = useState<FocusMode>('pomodoro');
  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [taskId, setTaskId] = useState(state.tasks.find((task) => !task.completed)?.id || '');
  const lastTick = useRef(Date.now());
  const completed = useRef(false);
  const addSession = (minutes: number, sessionMode: FocusMode) => update((current) => ({ ...current, sessions: [{ id: uid('session'), startedAt: new Date().toISOString(), minutes, mode: sessionMode }, ...current.sessions] }));
  useEffect(() => {
    if (!running) return;
    lastTick.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTick.current) / 1000);
      if (delta < 1) return;
      lastTick.current = now;
      if (mode === 'stopwatch') setElapsed((value) => value + delta);
      else setRemaining((value) => Math.max(0, value - delta));
    }, 250);
    return () => clearInterval(timer);
  }, [running, mode]);
  useEffect(() => {
    if (mode === 'stopwatch' || remaining !== 0 || completed.current) return;
    completed.current = true;
    setRunning(false);
    addSession(Math.max(1, Math.round(duration / 60)), mode);
    notify('Focus session complete — nice work');
  }, [remaining, mode, duration, update, notify]);
  const changeMode = (next: FocusMode) => { setMode(next); setRunning(false); setElapsed(0); completed.current = false; const seconds = next === 'pomodoro' ? 25 * 60 : next === 'countdown' ? duration : 0; if (next === 'pomodoro') setDuration(seconds); setRemaining(seconds); };
  const chooseDuration = (minutes: number) => { const seconds = minutes * 60; setDuration(seconds); setRemaining(seconds); setElapsed(0); setRunning(false); completed.current = false; if (mode === 'stopwatch') setMode('countdown'); };
  const reset = () => { setRunning(false); setElapsed(0); setRemaining(mode === 'stopwatch' ? 0 : duration); completed.current = false; };
  const toggle = () => { if (mode !== 'stopwatch' && remaining <= 0) { setRemaining(duration); completed.current = false; } setRunning((value) => !value); };
  const saveStopwatch = () => { if (!elapsed) return; addSession(Math.max(1, Math.round(elapsed / 60)), mode); notify('Stopwatch session saved'); reset(); };
  const display = mode === 'stopwatch' ? elapsed : remaining;
  const ringValue = mode === 'stopwatch' ? (elapsed % 1800) / 1800 * 100 : duration ? (1 - remaining / duration) * 100 : 0;
  return <div className="module"><PageHeader eyebrow="Focus timer" title="Give one thing your full attention." description="A wall-clock-based timer for countdowns, stopwatch sessions and Pomodoros." />
    <div className="focus-layout"><Card className="timer-card"><div className="segmented-control timer-modes">{(['countdown', 'pomodoro', 'stopwatch'] as FocusMode[]).map((item) => <button type="button" key={item} className={mode === item ? 'is-active' : ''} onClick={() => changeMode(item)}>{item === 'countdown' ? 'Countdown' : item === 'pomodoro' ? 'Pomodoro' : 'Stopwatch'}</button>)}</div><div className="timer-ring"><ProgressRing value={ringValue} size={236} label={clock(display)} caption={running ? 'in focus' : mode === 'stopwatch' ? 'stopwatch' : 'ready when you are'} /></div><div className="timer-duration">{[10, 25, 50].map((minutes) => <button type="button" key={minutes} className={duration === minutes * 60 && mode !== 'stopwatch' ? 'is-active' : ''} onClick={() => chooseDuration(minutes)}>{minutes} min</button>)}</div><label className="field timer-task"><span>Link a task <small>optional</small></span><select value={taskId} onChange={(event) => setTaskId(event.target.value)}><option value="">No linked task</option>{state.tasks.filter((task) => !task.completed).map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select></label><div className="timer-actions"><Button variant="ghost" size="large" onClick={reset}><RotateCcw size={17} />Reset</Button><Button variant="primary" size="large" onClick={toggle}>{running ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}{running ? 'Pause' : mode === 'stopwatch' ? 'Start stopwatch' : 'Start focus'}</Button>{mode === 'stopwatch' && <Button variant="secondary" size="large" onClick={saveStopwatch} disabled={!elapsed}><Save size={16} />Save session</Button>}</div></Card>
      <div className="focus-side"><Card><SectionTitle title="Today’s focus" meta="Workspace session history" /><div className="focus-stat"><strong>{state.sessions.filter((session) => todayKey(new Date(session.startedAt)) === todayKey()).reduce((sum, session) => sum + session.minutes, 0)}m</strong><span>focused today</span></div><div className="session-list">{state.sessions.slice(0, 5).map((session) => <div className="session-item" key={session.id}><span className="activity-icon"><Play size={13} /></span><div><strong>{formatMinutes(session.minutes)} · {session.mode}</strong><span>{formatTime(session.startedAt)}</span></div></div>)}{!state.sessions.length && <EmptyState title="No sessions yet" description="Your completed focus sessions will appear here." />}</div></Card><Card className="focus-tip"><span className="metric-icon"><span>✦</span></span><h3>One tab. One task.</h3><p>Put the next action in front of you and let everything else wait.</p></Card></div>
    </div>
  </div>;
}
