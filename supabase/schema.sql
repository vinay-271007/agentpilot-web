-- AgentPilot Supabase Schema (PostgreSQL + Row Level Security)
-- Run this script once in your Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  organization_name text not null default 'My Organization',
  workspace_name text not null default 'Production Governance',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspaces_owner_id on public.workspaces(owner_id);

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

-- 2. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'Workspace Admin',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_workspace_id on public.profiles(workspace_id);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Agents
create table if not exists public.agents (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text not null,
  description text not null default '',
  framework text not null default 'Custom',
  environment text not null default 'Production' check (environment in ('Production', 'Staging', 'Sandbox')),
  owner text not null default '',
  status text not null default 'active' check (status in ('active', 'paused', 'degraded', 'offline')),
  health_score integer not null default 100 check (health_score between 0 and 100),
  last_execution text not null default 'Never',
  total_executions integer not null default 0,
  success_rate numeric(5,2) not null default 100,
  avg_latency_ms integer not null default 0,
  blocked_count integer not null default 0,
  allowed_tools text[] not null default '{}',
  model text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agents_workspace_id on public.agents(workspace_id);
create index if not exists idx_agents_status on public.agents(status);

drop trigger if exists trg_agents_updated_at on public.agents;
create trigger trg_agents_updated_at
  before update on public.agents
  for each row execute function public.set_updated_at();

-- 4. Execution Traces
create table if not exists public.execution_traces (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  agent_id text not null references public.agents(id) on delete cascade,
  agent_name text not null,
  action_summary text not null,
  trigger_source text not null default 'API',
  timestamp_label text not null default 'Just now',
  total_latency_ms integer not null default 0,
  status text not null default 'succeeded' check (status in ('succeeded', 'blocked', 'pending_approval', 'failed')),
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  policy_decision text not null default 'Allowed',
  estimated_cost_usd numeric(10,4) not null default 0,
  permitted_output text not null default '',
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_traces_workspace_id on public.execution_traces(workspace_id);
create index if not exists idx_traces_agent_id on public.execution_traces(agent_id);
create index if not exists idx_traces_created_at on public.execution_traces(created_at desc);

-- 5. Human Approvals
create table if not exists public.approvals (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  agent_id text not null,
  agent_name text not null,
  environment text not null default 'Production',
  requested_action text not null,
  target_resource text not null,
  risk_level text not null default 'medium' check (risk_level in ('low', 'medium', 'high', 'critical')),
  reason text not null default '',
  triggered_rule text not null default '',
  requested_at text not null default 'Just now',
  payload_summary text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer text,
  reviewer_avatar text,
  reviewed_at text,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_approvals_workspace_id on public.approvals(workspace_id);
create index if not exists idx_approvals_status on public.approvals(status);

drop trigger if exists trg_approvals_updated_at on public.approvals;
create trigger trg_approvals_updated_at
  before update on public.approvals
  for each row execute function public.set_updated_at();

-- 6. Guardrail Policies
create table if not exists public.guardrail_policies (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text not null default '',
  category text not null check (category in ('Data Protection', 'Financial Controls', 'External Comms', 'Infrastructure', 'Compliance')),
  action text not null check (action in ('Block', 'Require Approval', 'Flag & Log')),
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  enabled boolean not null default true,
  rule_expression text not null default '',
  triggers_last_30d integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_policies_workspace_id on public.guardrail_policies(workspace_id);

drop trigger if exists trg_policies_updated_at on public.guardrail_policies;
create trigger trg_policies_updated_at
  before update on public.guardrail_policies
  for each row execute function public.set_updated_at();

-- 7. Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  timestamp_label text not null default 'Just now',
  category text not null check (category in ('Execution', 'Policy Change', 'Approval', 'Rejected Action', 'Incident', 'User Activity')),
  actor text not null,
  actor_type text not null check (actor_type in ('Agent', 'User', 'System Policy')),
  action text not null,
  target text not null,
  risk_level text not null default 'low' check (risk_level in ('low', 'medium', 'high', 'critical')),
  outcome text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_workspace_id on public.audit_logs(workspace_id);
create index if not exists idx_audit_created_at on public.audit_logs(created_at desc);

-- 8. Notifications
create table if not exists public.notifications (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  detail text not null default '',
  time_label text not null default 'Just now',
  read boolean not null default false,
  route text not null default 'overview',
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_workspace_id on public.notifications(workspace_id);

-- Auto-create default workspace & profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_workspace_id uuid;
  display_name text;
begin
  display_name := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));

  insert into public.workspaces (owner_id, organization_name, workspace_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'organization_name', ''), display_name || '''s Org'),
    coalesce(nullif(new.raw_user_meta_data->>'workspace_name', ''), 'Production Governance')
  )
  returning id into new_workspace_id;

  insert into public.profiles (id, workspace_id, full_name, email, role)
  values (new.id, new_workspace_id, display_name, coalesce(new.email, ''), 'Workspace Admin');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security (RLS)
alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.execution_traces enable row level security;
alter table public.approvals enable row level security;
alter table public.guardrail_policies enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

-- Helper function: workspaces owned by current authenticated user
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

-- Workspaces policies
drop policy if exists "workspaces_select_own" on public.workspaces;
create policy "workspaces_select_own" on public.workspaces
  for select using (owner_id = auth.uid());

drop policy if exists "workspaces_insert_own" on public.workspaces;
create policy "workspaces_insert_own" on public.workspaces
  for insert with check (owner_id = auth.uid());

drop policy if exists "workspaces_update_own" on public.workspaces;
create policy "workspaces_update_own" on public.workspaces
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Agents policies
drop policy if exists "agents_all_own" on public.agents;
create policy "agents_all_own" on public.agents
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- Traces policies
drop policy if exists "traces_all_own" on public.execution_traces;
create policy "traces_all_own" on public.execution_traces
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- Approvals policies
drop policy if exists "approvals_all_own" on public.approvals;
create policy "approvals_all_own" on public.approvals
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- Guardrail policies
drop policy if exists "policies_all_own" on public.guardrail_policies;
create policy "policies_all_own" on public.guardrail_policies
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- Audit logs policies (insert + select only; audit records should stay immutable)
drop policy if exists "audit_select_own" on public.audit_logs;
create policy "audit_select_own" on public.audit_logs
  for select using (public.is_workspace_owner(workspace_id));

drop policy if exists "audit_insert_own" on public.audit_logs;
create policy "audit_insert_own" on public.audit_logs
  for insert with check (public.is_workspace_owner(workspace_id));

-- Notifications policies
drop policy if exists "notifications_all_own" on public.notifications;
create policy "notifications_all_own" on public.notifications
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));
