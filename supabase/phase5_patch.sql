-- AgentPilot Phase 5 Patch: Intelligence & Evaluation Lab
-- Run this idempotent script in Supabase Dashboard -> SQL Editor.
-- Creates evaluations and evaluation_datasets with strict workspace RLS and least-privilege grants.

create table if not exists public.evaluations (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  agent_id text not null,
  run_id text not null,
  model_used text not null,
  summary text not null,
  failure_explanation text,
  quality_score integer not null check (quality_score between 0 and 100),
  score_rationale text not null default '',
  risk_notes text not null default '',
  recommendations jsonb not null default '[]'::jsonb,
  is_simulated_fallback boolean not null default false,
  fallback_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_evaluations_workspace_id on public.evaluations(workspace_id);
create index if not exists idx_evaluations_run_id on public.evaluations(run_id);
create index if not exists idx_evaluations_created_at on public.evaluations(created_at desc);

create table if not exists public.evaluation_datasets (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  test_cases jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_eval_datasets_workspace_id on public.evaluation_datasets(workspace_id);
create index if not exists idx_eval_datasets_created_at on public.evaluation_datasets(created_at desc);

-- Enable Row Level Security (RLS)
alter table public.evaluations enable row level security;
alter table public.evaluation_datasets enable row level security;

-- Evaluations policies (workspace owner isolated)
drop policy if exists "evaluations_select_own" on public.evaluations;
create policy "evaluations_select_own" on public.evaluations
  for select using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "evaluations_insert_own" on public.evaluations;
create policy "evaluations_insert_own" on public.evaluations
  for insert with check (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "evaluations_delete_own" on public.evaluations;
create policy "evaluations_delete_own" on public.evaluations
  for delete using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

-- Evaluation datasets policies (workspace owner isolated)
drop policy if exists "eval_datasets_select_own" on public.evaluation_datasets;
create policy "eval_datasets_select_own" on public.evaluation_datasets
  for select using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "eval_datasets_insert_own" on public.evaluation_datasets;
create policy "eval_datasets_insert_own" on public.evaluation_datasets
  for insert with check (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "eval_datasets_update_own" on public.evaluation_datasets;
create policy "eval_datasets_update_own" on public.evaluation_datasets
  for update using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  )
  with check (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "eval_datasets_delete_own" on public.evaluation_datasets;
create policy "eval_datasets_delete_own" on public.evaluation_datasets
  for delete using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

-- Least-privilege table grants for authenticated role (anon remains blocked)
grant usage on schema public to authenticated;
grant select, insert, delete on table public.evaluations to authenticated;
grant select, insert, update, delete on table public.evaluation_datasets to authenticated;
