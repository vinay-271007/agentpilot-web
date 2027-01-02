-- AgentPilot Phase 4 SQL Patch: Deterministic Guardrail Engine, Approvals & Violations
-- Run this idempotent script in Supabase Dashboard -> SQL Editor AFTER schema.sql and phase3_patch.sql.

create extension if not exists "pgcrypto";

-- Ensure helper function exists with safe search_path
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

-- 1. Extend guardrail_policies with deterministic rule evaluation columns
alter table public.guardrail_policies
  add column if not exists tool_pattern text not null default '*',
  add column if not exists action_type text not null default 'tool_call',
  add column if not exists effect text not null default 'require_approval',
  add column if not exists risk_level text not null default 'medium',
  add column if not exists is_enabled boolean not null default true;

-- Backfill Phase 4 columns from Phase 1-3 rows if present
update public.guardrail_policies
set
  effect = case
    when action = 'Block' then 'block'
    when action = 'Require Approval' then 'require_approval'
    else 'allow'
  end,
  risk_level = severity,
  is_enabled = enabled
where tool_pattern = '*'
  and effect = 'require_approval';

-- Enforce valid enum values for effect and risk_level
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_guardrail_policies_effect'
  ) then
    alter table public.guardrail_policies
      add constraint chk_guardrail_policies_effect
      check (effect in ('allow', 'require_approval', 'block'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_guardrail_policies_risk_level'
  ) then
    alter table public.guardrail_policies
      add constraint chk_guardrail_policies_risk_level
      check (risk_level in ('low', 'medium', 'high', 'critical'));
  end if;
end $$;

create index if not exists idx_guardrail_policies_workspace_enabled
  on public.guardrail_policies(workspace_id, is_enabled);

-- 2. Extend approvals to link directly to agent_runs, events, and guardrail_policies
alter table public.approvals
  add column if not exists run_id text,
  add column if not exists event_id text,
  add column if not exists policy_id text,
  add column if not exists tool_name text,
  add column if not exists reviewer_id uuid references auth.users(id) on delete set null,
  add column if not exists reviewer_note text,
  add column if not exists decided_at timestamptz,
  add column if not exists is_simulated boolean not null default false;

create index if not exists idx_approvals_workspace_status
  on public.approvals(workspace_id, status, created_at desc);
create index if not exists idx_approvals_run_id
  on public.approvals(run_id);

-- 3. Allow 'awaiting_approval' status on agent_runs and events
do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.agent_runs'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.agent_runs drop constraint %I', r.conname);
  end loop;

  alter table public.agent_runs
    add constraint chk_agent_runs_status
    check (status in ('succeeded', 'blocked', 'pending_approval', 'awaiting_approval', 'failed'));

  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.events'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.events drop constraint %I', r.conname);
  end loop;

  alter table public.events
    add constraint chk_events_status
    check (status in ('succeeded', 'blocked', 'pending_approval', 'awaiting_approval', 'failed'));
end $$;

-- 4. Create queryable policy_violations table (immutable select + insert)
create table if not exists public.policy_violations (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  agent_id text not null,
  agent_name text not null,
  run_id text references public.agent_runs(id) on delete set null,
  event_id text,
  policy_id text,
  policy_name text not null,
  tool_name text not null,
  attempted_action text not null,
  risk_level text not null default 'medium' check (risk_level in ('low', 'medium', 'high', 'critical')),
  effect text not null check (effect in ('block', 'require_approval', 'allow')),
  outcome text not null check (outcome in ('Blocked', 'Escalated', 'Flagged')),
  reason text not null default '',
  is_simulated boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_policy_violations_workspace_created
  on public.policy_violations(workspace_id, created_at desc);
create index if not exists idx_policy_violations_policy_id
  on public.policy_violations(policy_id);

-- 5. Row Level Security (RLS) scoped to signed-in workspace owner
alter table public.guardrail_policies enable row level security;
alter table public.approvals enable row level security;
alter table public.policy_violations enable row level security;

drop policy if exists "policies_all_own" on public.guardrail_policies;
create policy "policies_all_own" on public.guardrail_policies
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

drop policy if exists "approvals_all_own" on public.approvals;
create policy "approvals_all_own" on public.approvals
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

drop policy if exists "violations_select_own" on public.policy_violations;
create policy "violations_select_own" on public.policy_violations
  for select using (public.is_workspace_owner(workspace_id));

drop policy if exists "violations_insert_own" on public.policy_violations;
create policy "violations_insert_own" on public.policy_violations
  for insert with check (public.is_workspace_owner(workspace_id));
