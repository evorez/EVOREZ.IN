import type { ActivityDay, DemoState, Goal, Habit, Task, WeekPoint } from './types';

export const todayKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const shiftDate = (key: string, amount: number) => {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return todayKey(date);
};

export const recentDates = (count: number, end = todayKey()) =>
  Array.from({ length: count }, (_, index) => shiftDate(end, index - count + 1));

export const uid = (prefix: string) => {
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${id}`;
};

const emptyWidgets = ['progress', 'score', 'rank', 'today', 'habits', 'weekly', 'heatmap', 'goals', 'focus', 'activity', 'insight'];

// A new account starts with a blank planner. Guided routines, tasks, habits,
// goals, trackers, notes and sessions are all created by the user.
export function createEmptyWorkspace(): DemoState {
  return {
    version: 1,
    selectedDate: todayKey(),
    theme: 'dark',
    accent: 'crimson',
    font: 'inter',
    reducedMotion: false,
    sidebarCollapsed: false,
    activeWidgets: [...emptyWidgets],
    scoreWeights: { tasks: 50, habits: 30, focus: 20 },
    tasks: [],
    habits: [],
    goals: [],
    routines: [],
    trackers: [],
    notes: [],
    sessions: [],
  };
}

// Older previews used fixed ids for their sample records. Remove only those
// legacy ids when an old cloud row or backup is opened; user-created ids and
// their contents are left untouched.
const legacyIds = {
  tasks: new Set(['task-roadmap', 'task-design', 'task-read', 'task-plan', 'task-git', 'task-inbox']),
  habits: new Set(['habit-read', 'habit-move', 'habit-water', 'habit-journal']),
  goals: new Set(['goal-launch', 'goal-read', 'goal-run']),
  routines: new Set(['routine-morning', 'routine-evening']),
  trackers: new Set(['tracker-water', 'tracker-sleep', 'tracker-mood', 'tracker-energy']),
  notes: new Set(['note-today', 'note-ideas']),
  sessions: new Set(['session-1', 'session-2', 'session-3']),
};

export function withoutLegacyDemoData(state: DemoState): DemoState {
  return {
    ...state,
    tasks: state.tasks.filter((item) => !legacyIds.tasks.has(item.id)),
    habits: state.habits.filter((item) => !legacyIds.habits.has(item.id)),
    goals: state.goals.filter((item) => !legacyIds.goals.has(item.id)),
    routines: state.routines.filter((item) => !legacyIds.routines.has(item.id)),
    trackers: state.trackers.filter((item) => !legacyIds.trackers.has(item.id)),
    notes: state.notes.filter((item) => !legacyIds.notes.has(item.id)),
    sessions: state.sessions.filter((item) => !legacyIds.sessions.has(item.id)),
  };
}

export const tasksForDate = (tasks: Task[], date: string) => tasks.filter((task) => task.date === date);
export const habitsForDate = (habits: Habit[], date: string) => habits.map((habit) => ({ ...habit, done: habit.checkins.includes(date) }));

export function calculateDailyProgress(state: DemoState, date = state.selectedDate) {
  const tasks = tasksForDate(state.tasks, date);
  const completedTasks = tasks.filter((task) => task.completed).length;
  const completedHabits = state.habits.filter((habit) => habit.checkins.includes(date)).length;
  const total = tasks.length + state.habits.length;
  const completed = completedTasks + completedHabits;
  return { tasks, completedTasks, completedHabits, total, completed, percent: total ? Math.round((completed / total) * 100) : 0 };
}

export function calculateScore(state: DemoState): number {
  const progress = calculateDailyProgress(state, todayKey());
  const taskRate = progress.tasks.length ? progress.completedTasks / progress.tasks.length : 0;
  const habitRate = state.habits.length ? progress.completedHabits / state.habits.length : 0;
  const focusMinutes = state.sessions
    .filter((session) => todayKey(new Date(session.startedAt)) === todayKey())
    .reduce((sum, session) => sum + session.minutes, 0);
  const focusRate = Math.min(1, focusMinutes / 60);
  const weights = state.scoreWeights;
  const totalWeight = weights.tasks + weights.habits + weights.focus || 1;
  return Math.round(((taskRate * weights.tasks + habitRate * weights.habits + focusRate * weights.focus) / totalWeight) * 100);
}

export function goalProgress(goal: Goal) {
  return goal.milestones.length ? Math.round((goal.milestones.filter((milestone) => milestone.done).length / goal.milestones.length) * 100) : 0;
}

export function habitStreak(habit: Habit) {
  let streak = 0;
  let cursor = todayKey();
  if (!habit.checkins.includes(cursor)) cursor = shiftDate(cursor, -1);
  while (habit.checkins.includes(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function getWeeklyData(state: DemoState): WeekPoint[] {
  const end = todayKey();
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(end, index - 6);
    const dayTasks = tasksForDate(state.tasks, date);
    const taskRate = dayTasks.length ? dayTasks.filter((task) => task.completed).length / dayTasks.length : 0;
    const habitRate = state.habits.length ? state.habits.filter((habit) => habit.checkins.includes(date)).length / state.habits.length : 0;
    const focus = state.sessions.filter((session) => todayKey(new Date(session.startedAt)) === date).reduce((sum, session) => sum + session.minutes, 0);
    return {
      day: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
      date,
      tasks: Math.round(taskRate * 100),
      habits: Math.round(habitRate * 100),
      focus,
      value: Math.round(((taskRate + habitRate) / 2) * 100),
    };
  });
}

export function getActivityMap(state: DemoState, count = 84): ActivityDay[] {
  return recentDates(count).map((date) => {
    const taskCount = state.tasks.filter((task) => task.date === date && task.completed).length;
    const habitCount = state.habits.filter((habit) => habit.checkins.includes(date)).length;
    const focusCount = state.sessions.filter((session) => todayKey(new Date(session.startedAt)) === date).length;
    const count = taskCount + habitCount + focusCount;
    const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 9 ? 3 : 4;
    return { date, count, level: level as ActivityDay['level'] };
  });
}

export const ranks = [
  { name: 'Initiate', minimum: 0, description: 'Begin with a clear next step.' },
  { name: 'Disciplined', minimum: 30, description: 'Build a repeatable daily rhythm.' },
  { name: 'Vanguard', minimum: 50, description: 'Lead your own plan with focus.' },
  { name: 'Elite', minimum: 65, description: 'Turn consistent effort into momentum.' },
  { name: 'Ascendant', minimum: 78, description: 'Raise the standard for tomorrow.' },
  { name: 'Sovereign', minimum: 88, description: 'Own your time and attention.' },
  { name: 'Immortal', minimum: 95, description: 'Make discipline a way of life.' },
  { name: 'Executor', minimum: 100, description: 'Finish what matters, completely.' },
] as const;

export function currentRank(score: number) {
  return [...ranks].reverse().find((rank) => score >= rank.minimum) || ranks[0];
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function formatTime(value: string) {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function normalizeState(value: unknown): DemoState | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<DemoState>;
  if (candidate.version !== 1 || !Array.isArray(candidate.tasks) || !Array.isArray(candidate.habits) || !Array.isArray(candidate.notes)) return null;
  const defaults = createEmptyWorkspace();
  const normalized = {
    ...defaults,
    ...candidate,
    tasks: candidate.tasks,
    habits: candidate.habits,
    goals: Array.isArray(candidate.goals) ? candidate.goals : defaults.goals,
    routines: Array.isArray(candidate.routines) ? candidate.routines : defaults.routines,
    trackers: Array.isArray(candidate.trackers) ? candidate.trackers : defaults.trackers,
    notes: candidate.notes,
    sessions: Array.isArray(candidate.sessions) ? candidate.sessions : defaults.sessions,
    scoreWeights: { ...defaults.scoreWeights, ...candidate.scoreWeights },
    activeWidgets: Array.isArray(candidate.activeWidgets) ? candidate.activeWidgets : defaults.activeWidgets,
  } as DemoState;
  return withoutLegacyDemoData(normalized);
}
