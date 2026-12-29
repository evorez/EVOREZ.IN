import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyWorkspace } from './demo';

const mocks = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { from: mocks.from } }));

import { readCloudWorkspace, writeCloudWorkspace } from './cloud';

const userId = '123e4567-e89b-42d3-a456-426614174000';
const updatedAt = '2026-12-24T12:00:00.000Z';
const maybeSingle = vi.fn();
const eq = vi.fn();
const select = vi.fn();
const upsert = vi.fn();

const workspace = () => {
  const state = createEmptyWorkspace();
  state.tasks.push({ id: 'user-task', title: 'My task', date: state.selectedDate, completed: false, priority: 'medium', subtasks: [] });
  return state;
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({ select, upsert });
  select.mockReturnValue({ eq });
  eq.mockReturnValue({ maybeSingle });
  maybeSingle.mockResolvedValue({ data: null, error: null });
  upsert.mockResolvedValue({ error: null });
});

describe('account-scoped cloud workspace helpers', () => {
  it('reads only the requested user workspace and normalizes its state', async () => {
    const state = workspace();
    maybeSingle.mockResolvedValue({ data: { state, updated_at: updatedAt }, error: null });

    const result = await readCloudWorkspace(userId);

    expect(mocks.from).toHaveBeenCalledWith('demo_workspaces');
    expect(select).toHaveBeenCalledWith('state, updated_at');
    expect(eq).toHaveBeenCalledWith('user_id', userId);
    expect(result?.state).toEqual(state);
    expect(result?.updatedAt).toBe(updatedAt);
    expect(result?.migrated).toBe(false);
  });

  it('returns null when the signed-in user has no cloud row', async () => {
    await expect(readCloudWorkspace(userId)).resolves.toBeNull();
  });

  it('rejects malformed cloud payloads instead of rendering them', async () => {
    maybeSingle.mockResolvedValue({ data: { state: { version: 1 }, updated_at: updatedAt }, error: null });

    await expect(readCloudWorkspace(userId)).rejects.toThrow('invalid workspace data');
  });

  it('flags legacy sample cleanup for the next cloud write', async () => {
    const state = workspace();
    state.tasks.push({ id: 'task-read', title: 'Legacy sample', date: state.selectedDate, completed: false, priority: 'low', subtasks: [] });
    maybeSingle.mockResolvedValue({ data: { state, updated_at: updatedAt }, error: null });

    const result = await readCloudWorkspace(userId);

    expect(result?.state.tasks.map((item) => item.id)).toEqual(['user-task']);
    expect(result?.migrated).toBe(true);
  });

  it('upserts the complete workspace under the authenticated user id', async () => {
    const state = workspace();

    await writeCloudWorkspace(userId, state);

    expect(upsert).toHaveBeenCalledWith(
      { user_id: userId, state, updated_at: expect.any(String) },
      { onConflict: 'user_id' },
    );
  });

  it('surfaces cloud write errors to the sync status UI', async () => {
    upsert.mockResolvedValue({ error: new Error('RLS denied') });

    await expect(writeCloudWorkspace(userId, workspace())).rejects.toThrow('RLS denied');
  });
});
