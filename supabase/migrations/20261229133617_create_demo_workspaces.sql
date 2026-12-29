create table if not exists public.demo_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.demo_workspaces enable row level security;

revoke all on public.demo_workspaces from anon;
grant select, insert, update, delete on public.demo_workspaces to authenticated;

drop policy if exists "Users can read their own demo workspace" on public.demo_workspaces;
create policy "Users can read their own demo workspace"
  on public.demo_workspaces for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own demo workspace" on public.demo_workspaces;
create policy "Users can create their own demo workspace"
  on public.demo_workspaces for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own demo workspace" on public.demo_workspaces;
create policy "Users can update their own demo workspace"
  on public.demo_workspaces for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own demo workspace" on public.demo_workspaces;
create policy "Users can delete their own demo workspace"
  on public.demo_workspaces for delete to authenticated
  using (auth.uid() = user_id);
