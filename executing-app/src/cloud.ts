import { normalizeState } from './demo';
import { supabase } from './supabase';
import type { DemoState } from './types';

export interface CloudWorkspace {
  state: DemoState;
  updatedAt: string;
  migrated: boolean;
}

export async function readCloudWorkspace(userId: string): Promise<CloudWorkspace | null> {
  if (!supabase) throw new Error('Cloud sync is not configured.');
  const { data, error } = await supabase
    .from('demo_workspaces')
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const state = normalizeState(data.state);
  if (!state) throw new Error('The cloud workspace contains invalid workspace data.');
  const migrated = JSON.stringify(data.state) !== JSON.stringify(state);
  return { state, updatedAt: data.updated_at, migrated };
}

export async function writeCloudWorkspace(userId: string, state: DemoState): Promise<void> {
  if (!supabase) throw new Error('Cloud sync is not configured.');
  const { error } = await supabase.from('demo_workspaces').upsert({
    user_id: userId,
    state,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw error;
}
