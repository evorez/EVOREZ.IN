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

const checkins = (pattern: number[], count = 21) =>
  recentDates(count).filter((_, index) => pattern[index % pattern.length] === 1);

export function makeSeed(): DemoState {
  const today = todayKey();
  const now = Date.now();
  return {
    version: 1,
    selectedDate: today,
    theme: 'dark',
    accent: 'crimson',
    font: 'inter',
    reducedMotion: false,
    sidebarCollapsed: false,
    activeWidgets: ['progress', 'score', 'rank', 'today', 'habits', 'weekly', 'heatmap', 'goals', 'focus', 'activity', 'insight'],
    scoreWeights: { tasks: 50, habits: 30, focus: 20 },
    tasks: [
      { id: 'task-roadmap', title: 'Review product roadmap', date: today, time: '09:30', completed: true, priority: 'high', subtasks: [
        { id: 'sub-1', title: 'Check release notes', done: true },
        { id: 'sub-2', title: 'Confirm next milestone', done: false },
      ] },
      { id: 'task-design', title: 'Refine dashboard layout', date: today, time: '11:00', completed: false, priority: 'high', subtasks: [
        { id: 'sub-3', title: 'Tighten spacing', done: true },
        { id: 'sub-4', title: 'Test mobile navigation', done: false },
      ] },
      { id: 'task-read', title: 'Read 20 pages', date: today, time: '20:00', completed: false, priority: 'low', subtasks: [] },
      { id: 'task-plan', title: 'Plan tomorrow’s priorities', date: shiftDate(today, 1), time: '18:00', completed: false, priority: 'medium', subtasks: [] },
      { id: 'task-git', title: 'Ship web overview', date: shiftDate(today, -1), time: '16:00', completed: true, priority: 'medium', subtasks: [] },
      { id: 'task-inbox', title: 'Clear quick inbox', date: today, time: '14:00', completed: false, priority: 'medium', subtasks: [] },
    ],
    habits: [
      { id: 'habit-read', title: 'Read with intention', category: 'Learning', color: '#e34b5d', checkins: checkins([1, 1, 0, 1, 1, 1, 0]) },
      { id: 'habit-move', title: 'Move your body', category: 'Health', color: '#e58a4b', checkins: checkins([1, 0, 1, 1, 0, 1, 1]) },
      { id: 'habit-water', title: 'Hydrate through the day', category: 'Wellbeing', color: '#5b9bd5', checkins: checkins([1, 1, 1, 0, 1, 1, 1]) },
      { id: 'habit-journal', title: 'Evening reflection', category: 'Mind', color: '#9b7ede', checkins: checkins([0, 1, 1, 1, 0, 1, 0]) },
    ],
    goals: [
      { id: 'goal-launch', title: 'Ship a calmer product', target: 'Launch with confidence', deadline: shiftDate(today, 24), milestones: [
        { id: 'goal-1', title: 'Map the core workflow', done: true },
        { id: 'goal-2', title: 'Polish responsive demo', done: true },
        { id: 'goal-3', title: 'Publish release notes', done: false },
      ] },
      { id: 'goal-read', title: 'Read 12 books this year', target: '12 books', deadline: shiftDate(today, 180), milestones: [
        { id: 'goal-4', title: 'Finish first book', done: true },
        { id: 'goal-5', title: 'Finish second book', done: false },
      ] },
      { id: 'goal-run', title: 'Build a consistent running rhythm', target: '4 runs / week', deadline: shiftDate(today, 60), milestones: [
        { id: 'goal-6', title: 'Complete two weeks', done: true },
        { id: 'goal-7', title: 'Complete four weeks', done: false },
      ] },
    ],
    routines: [
      { id: 'routine-morning', title: 'Morning reset', description: 'A quiet start before the day gets loud.', steps: [
        { id: 'step-1', title: 'Make the bed', minutes: 2, done: true },
        { id: 'step-2', title: 'Water & stretch', minutes: 5, done: false },
        { id: 'step-3', title: 'Choose top three', minutes: 3, done: false },
      ] },
      { id: 'routine-evening', title: 'Evening shutdown', description: 'Close the day with a clear mind.', steps: [
        { id: 'step-4', title: 'Review the day', minutes: 5, done: false },
        { id: 'step-5', title: 'Write one reflection', minutes: 5, done: false },
        { id: 'step-6', title: 'Set up for tomorrow', minutes: 2, done: false },
      ] },
    ],
    trackers: [
      { id: 'tracker-water', title: 'Water', value: 5, unit: 'glasses', max: 8, icon: 'water' },
      { id: 'tracker-sleep', title: 'Sleep', value: 7, unit: 'hours', max: 10, icon: 'sleep' },
      { id: 'tracker-mood', title: 'Mood', value: 4, unit: '/ 5', max: 5, icon: 'mood' },
      { id: 'tracker-energy', title: 'Energy', value: 72, unit: '%', max: 100, icon: 'energy' },
    ],
    notes: [
      { id: 'note-today', title: 'A quieter kind of progress', body: 'The best days are not the busiest ones. They are the ones where the important thing gets my full attention.\n\nToday: protect the first focus block and leave a little room for reflection.', updated: new Date(now - 1000 * 60 * 42).toISOString() },
      { id: 'note-ideas', title: 'Product notes', body: 'Keep the interface calm. Make the next action obvious. Let the user see progress without turning it into a scoreboard.', updated: new Date(now - 1000 * 60 * 60 * 26).toISOString() },
    ],
    sessions: [
      { id: 'session-1', startedAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(), minutes: 25, mode: 'pomodoro' },
      { id: 'session-2', startedAt: new Date(now - 1000 * 60 * 60 * 26).toISOString(), minutes: 50, mode: 'countdown' },
      { id: 'session-3', startedAt: new Date(now - 1000 * 60 * 60 * 50).toISOString(), minutes: 25, mode: 'pomodoro' },
    ],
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
  const seed = makeSeed();
  return {
    ...seed,
    ...candidate,
    scoreWeights: { ...seed.scoreWeights, ...candidate.scoreWeights },
    activeWidgets: Array.isArray(candidate.activeWidgets) ? candidate.activeWidgets : seed.activeWidgets,
  } as DemoState;
}
