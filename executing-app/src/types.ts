export type ModuleId =
  | 'overview'
  | 'today'
  | 'tasks'
  | 'habits'
  | 'calendar'
  | 'routines'
  | 'goals'
  | 'journal'
  | 'trackers'
  | 'focus'
  | 'insights'
  | 'score'
  | 'ranks'
  | 'streaks'
  | 'achievements'
  | 'widgets'
  | 'themes'
  | 'backup'
  | 'privacy'
  | 'roadmap'
  | 'product';

export type Priority = 'high' | 'medium' | 'low';
export type ThemePreference = 'dark' | 'light' | 'system';
export type Accent = 'crimson' | 'maroon' | 'sapphire' | 'emerald' | 'golden';
export type FontPreference = 'inter' | 'system' | 'serif';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  date: string;
  time?: string;
  completed: boolean;
  priority: Priority;
  subtasks: Subtask[];
}

export interface Habit {
  id: string;
  title: string;
  category: string;
  color: string;
  checkins: string[];
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  target: string;
  deadline: string;
  milestones: Milestone[];
}

export interface RoutineStep {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface Routine {
  id: string;
  title: string;
  description: string;
  steps: RoutineStep[];
}

export interface Tracker {
  id: string;
  title: string;
  value: number;
  unit: string;
  max: number;
  icon: 'water' | 'sleep' | 'mood' | 'energy' | 'custom';
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updated: string;
}

export interface FocusSession {
  id: string;
  startedAt: string;
  minutes: number;
  mode: 'countdown' | 'stopwatch' | 'pomodoro';
}

export interface ScoreWeights {
  tasks: number;
  habits: number;
  focus: number;
}

export interface DemoState {
  version: 1;
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  routines: Routine[];
  trackers: Tracker[];
  notes: Note[];
  sessions: FocusSession[];
  selectedDate: string;
  theme: ThemePreference;
  accent: Accent;
  font: FontPreference;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  activeWidgets: string[];
  scoreWeights: ScoreWeights;
}

export interface ActivityDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeekPoint {
  day: string;
  date: string;
  tasks: number;
  habits: number;
  focus: number;
  value: number;
}
