import { describe, expect, it } from 'vitest';
import { calculateDailyProgress, calculateScore, createEmptyWorkspace, getActivityMap, getWeeklyData, goalProgress, habitStreak, normalizeState, recentDates, shiftDate, todayKey, withoutLegacyDemoData } from './demo';

const today = todayKey();

describe('EXECUTING workspace calculations', () => {
  it('creates a blank workspace for a new account', () => {
    const state = createEmptyWorkspace();
    expect(state.version).toBe(1);
    expect(state.tasks).toEqual([]);
    expect(state.habits).toEqual([]);
    expect(state.goals).toEqual([]);
    expect(state.routines).toEqual([]);
    expect(state.trackers).toEqual([]);
    expect(state.notes).toEqual([]);
    expect(state.sessions).toEqual([]);
    expect(state.activeWidgets.length).toBeGreaterThan(5);
  });

  it('derives daily completion from tasks and habit check-ins', () => {
    const state = createEmptyWorkspace();
    state.tasks = [
      { id: 'done', title: 'Done', date: today, completed: true, priority: 'high', subtasks: [] },
      { id: 'open', title: 'Open', date: today, completed: false, priority: 'low', subtasks: [] },
    ];
    state.habits = [
      { id: 'yes', title: 'Yes', category: 'Test', color: '#fff', checkins: [today] },
      { id: 'no', title: 'No', category: 'Test', color: '#fff', checkins: [] },
    ];
    const progress = calculateDailyProgress(state, today);
    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(4);
    expect(progress.percent).toBe(50);
  });

  it('calculates a transparent weighted score and responds to weights', () => {
    const state = createEmptyWorkspace();
    state.tasks = [
      { id: 'done', title: 'Done', date: today, completed: true, priority: 'high', subtasks: [] },
      { id: 'open', title: 'Open', date: today, completed: false, priority: 'low', subtasks: [] },
    ];
    state.habits = [
      { id: 'yes', title: 'Yes', category: 'Test', color: '#fff', checkins: [today] },
      { id: 'no', title: 'No', category: 'Test', color: '#fff', checkins: [] },
    ];
    state.sessions = [{ id: 'focus', startedAt: new Date().toISOString(), minutes: 60, mode: 'countdown' }];
    state.scoreWeights = { tasks: 50, habits: 30, focus: 20 };
    expect(calculateScore(state)).toBe(60);
    state.scoreWeights = { tasks: 100, habits: 0, focus: 0 };
    expect(calculateScore(state)).toBe(50);
  });

  it('calculates streaks without requiring a check-in today', () => {
    const state = createEmptyWorkspace();
    state.habits = [{ id: 'habit', title: 'Read', category: 'Learning', color: '#fff', checkins: [] }];
    const habit = state.habits[0];
    habit.checkins = [today, shiftDate(today, -1), shiftDate(today, -2)];
    expect(habitStreak(habit)).toBe(3);
    habit.checkins = [shiftDate(today, -1), shiftDate(today, -2)];
    expect(habitStreak(habit)).toBe(2);
    habit.checkins = [];
    expect(habitStreak(habit)).toBe(0);
  });

  it('derives goal, weekly and heatmap views from the same state', () => {
    const state = createEmptyWorkspace();
    state.goals = [{ id: 'goal', title: 'Goal', target: 'Finish', deadline: today, milestones: [
      { id: 'one', title: 'One', done: true },
      { id: 'two', title: 'Two', done: true },
      { id: 'three', title: 'Three', done: false },
    ] }];
    expect(goalProgress(state.goals[0])).toBe(67);
    expect(getWeeklyData(state)).toHaveLength(7);
    expect(getActivityMap(state, 84)).toHaveLength(84);
    expect(recentDates(3)).toEqual([shiftDate(today, -2), shiftDate(today, -1), today]);
  });

  it('removes legacy sample ids while preserving user-created records', () => {
    const state = createEmptyWorkspace();
    state.tasks = [
      { id: 'task-read', title: 'Legacy sample', date: today, completed: false, priority: 'low', subtasks: [] },
      { id: 'user-task', title: 'My task', date: today, completed: false, priority: 'low', subtasks: [] },
    ];
    state.habits = [
      { id: 'habit-read', title: 'Legacy sample', category: 'Test', color: '#fff', checkins: [] },
      { id: 'user-habit', title: 'My habit', category: 'Test', color: '#fff', checkins: [] },
    ];
    const cleaned = withoutLegacyDemoData(state);
    expect(cleaned.tasks.map((item) => item.id)).toEqual(['user-task']);
    expect(cleaned.habits.map((item) => item.id)).toEqual(['user-habit']);
  });

  it('rejects malformed imports and preserves valid workspace data', () => {
    expect(normalizeState(null)).toBeNull();
    expect(normalizeState({ version: 1, tasks: [] })).toBeNull();
    const valid = createEmptyWorkspace();
    valid.tasks.push({ id: 'user-task', title: 'My task', date: today, completed: false, priority: 'medium', subtasks: [] });
    const normalized = normalizeState(valid);
    expect(normalized?.version).toBe(1);
    expect(normalized?.tasks.map((item) => item.id)).toEqual(['user-task']);
  });
});
