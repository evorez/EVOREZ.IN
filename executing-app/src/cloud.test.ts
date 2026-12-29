import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSeed } from './demo';

const mocks = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { from: mocks.from } }));

import { readCloudWorkspace, writeCloudWorkspace } from './cloud';

const userId = '123e4567-e89b-42d3-a456-426614174000';
const updatedAt = '2026-12-24T12:00:00.000Z';
const maybeSingle = vi.fn();
const eq = vi.fn();
const select = vi.fn();
const upsert = vi.fn();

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
    const state = makeSeed();
    maybeSingle.mockResolvedValue({ data: { state, updated_at: updatedAt }, error: null });

    const result = await readCloudWorkspace(userId);

    expect(mocks.from).toHaveBeenCalledWith('demo_workspaces');
    expect(select).toHaveBeenCalledWith('state, updated_at');
    expect(eq).toHaveBeenCalledWith('user_id', userId);
    expect(result).toEqual({ state, updatedAt });
  });

  it('returns null when the signed-in user has no cloud row', async () => {
    await expect(readCloudWorkspace(userId)).resolves.toBeNull();
  });

  it('rejects malformed cloud payloads instead of rendering them', async () => {
    maybeSingle.mockResolvedValue({ data: { state: { version: 1 }, updated_at: updatedAt }, error: null });

    await expect(readCloudWorkspace(userId)).rejects.toThrow('invalid demo data');
  });

  it('upserts the complete workspace under the authenticated user id', async () => {
    const state = makeSeed();

    await writeCloudWorkspace(userId, state);

    expect(upsert).toHaveBeenCalledWith(
      { user_id: userId, state, updated_at: expect.any(String) },
      { onConflict: 'user_id' },
    );
  });

  it('surfaces cloud write errors to the sync status UI', async () => {
    upsert.mockResolvedValue({ error: new Error('RLS denied') });

    await expect(writeCloudWorkspace(userId, makeSeed())).rejects.toThrow('RLS denied');
  });
});
