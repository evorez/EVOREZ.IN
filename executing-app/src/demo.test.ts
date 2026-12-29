import { describe, expect, it } from 'vitest';
import { calculateDailyProgress, calculateScore, getActivityMap, getWeeklyData, goalProgress, habitStreak, makeSeed, normalizeState, recentDates, shiftDate, todayKey } from './demo';

const today = todayKey();

describe('EXECUTING demo calculations', () => {
  it('creates a complete, realistic sample workspace', () => {
    const state = makeSeed();
    expect(state.version).toBe(1);
    expect(state.tasks.length).toBeGreaterThan(0);
    expect(state.habits.length).toBeGreaterThan(0);
    expect(state.goals.length).toBeGreaterThan(0);
    expect(state.notes.length).toBeGreaterThan(0);
    expect(state.sessions.length).toBeGreaterThan(0);
    expect(state.activeWidgets.length).toBeGreaterThan(5);
  });

  it('derives daily completion from tasks and habit check-ins', () => {
    const state = makeSeed();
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
    const state = makeSeed();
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
    const state = makeSeed();
    const habit = state.habits[0];
    habit.checkins = [today, shiftDate(today, -1), shiftDate(today, -2)];
    expect(habitStreak(habit)).toBe(3);
    habit.checkins = [shiftDate(today, -1), shiftDate(today, -2)];
    expect(habitStreak(habit)).toBe(2);
    habit.checkins = [];
    expect(habitStreak(habit)).toBe(0);
  });

  it('derives goal, weekly and heatmap views from the same state', () => {
    const state = makeSeed();
    expect(goalProgress(state.goals[0])).toBe(67);
    expect(getWeeklyData(state)).toHaveLength(7);
    expect(getActivityMap(state, 84)).toHaveLength(84);
    expect(recentDates(3)).toEqual([shiftDate(today, -2), shiftDate(today, -1), today]);
  });

  it('rejects malformed imports and preserves valid workspace data', () => {
    expect(normalizeState(null)).toBeNull();
    expect(normalizeState({ version: 1, tasks: [] })).toBeNull();
    const valid = normalizeState(makeSeed());
    expect(valid?.version).toBe(1);
    expect(valid?.tasks.length).toBeGreaterThan(0);
  });
});
