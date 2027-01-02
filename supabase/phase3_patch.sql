-- AgentPilot Phase 3 SQL Patch: agent_runs, events & audit_logs simulation metadata
-- Run this idempotent script in Supabase Dashboard -> SQL Editor AFTER supabase/schema.sql.

create extension if not exists "pgcrypto";

-- Ensure workspace ownership helper exists with safe search_path
create or replace function public.is_workspace_owner(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = target_workspace_id
      and w.owner_id = auth.uid()
  );
$$;

-- 1. Structured Execution Runs (agent_runs)
create table if not exists public.agent_runs (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  agent_id text not null references public.agents(id) on delete cascade,
  agent_name text not null,
  action_summary text not null,
  trigger_source text not null default 'Simulated Demo Agent',
  status text not null default 'succeeded' check (status in ('succeeded', 'blocked', 'pending_approval', 'failed')),
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  policy_decision text not null default 'Allowed',
  estimated_cost_usd numeric(10,4) not null default 0,
  total_latency_ms integer not null default 0,
  permitted_output text not null default '',
  is_simulated boolean not null default false,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_runs_workspace_created
  on public.agent_runs(workspace_id, created_at desc);
create index if not exists idx_agent_runs_agent_id
  on public.agent_runs(agent_id);
create index if not exists idx_agent_runs_status
  on public.agent_runs(status);

-- 2. OpenTelemetry-inspired Execution Step Events (events)
create table if not exists public.events (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  run_id text not null references public.agent_runs(id) on delete cascade,
  agent_id text not null references public.agents(id) on delete cascade,
  step_number integer not null default 1,
  event_type text not null check (event_type in ('agent_start', 'model_call', 'tool_request', 'policy_check', 'approval_gate', 'completion', 'error')),
  title text not null,
  detail text not null default '',
  status text not null default 'succeeded' check (status in ('succeeded', 'blocked', 'pending_approval', 'failed')),
  tool_name text,
  latency_ms integer not null default 0,
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  policy_result text check (policy_result in ('allow', 'block', 'escalate', 'flag')),
  tokens integer,
  error_message text,
  input_metadata jsonb not null default '{}'::jsonb,
  output_metadata jsonb not null default '{}'::jsonb,
  is_simulated boolean not null default false,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_events_workspace_run
  on public.events(workspace_id, run_id, step_number asc);
create index if not exists idx_events_created_at
  on public.events(created_at desc);
create index if not exists idx_events_event_type
  on public.events(event_type);

-- 3. Add simulation marker column to immutable audit_logs
alter table public.audit_logs
  add column if not exists is_simulated boolean not null default false;

create index if not exists idx_audit_logs_workspace_created
  on public.audit_logs(workspace_id, created_at desc);

-- 4. Row Level Security (RLS) on new tables
alter table public.agent_runs enable row level security;
alter table public.events enable row level security;

-- Workspace-isolated policies for agent_runs
drop policy if exists "agent_runs_select_own" on public.agent_runs;
create policy "agent_runs_select_own" on public.agent_runs
  for select using (public.is_workspace_owner(workspace_id));

drop policy if exists "agent_runs_insert_own" on public.agent_runs;
create policy "agent_runs_insert_own" on public.agent_runs
  for insert with check (public.is_workspace_owner(workspace_id));

drop policy if exists "agent_runs_update_own" on public.agent_runs;
create policy "agent_runs_update_own" on public.agent_runs
  for update using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- Workspace-isolated immutable policies for events (select + insert only)
drop policy if exists "events_select_own" on public.events;
create policy "events_select_own" on public.events
  for select using (public.is_workspace_owner(workspace_id));

drop policy if exists "events_insert_own" on public.events;
create policy "events_insert_own" on public.events
  for insert with check (public.is_workspace_owner(workspace_id));
