-- AgentPilot: Least-Privilege Table Grants for Supabase `authenticated` Role
-- Fixes: 42501: permission denied for table profiles (and related workspace tables).
-- RLS remains strictly enforced on every table so users can only access their own workspace.
-- Safe and idempotent to run multiple times.

grant usage on schema public to authenticated;

-- Revoke accidental broad public/anon access on private workspace tables
revoke all on all tables in schema public from anon;

-- Helper function used by RLS policies
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'is_workspace_owner'
  ) then
    grant execute on function public.is_workspace_owner(uuid) to authenticated;
  end if;
end;
$$;

-- Least-privilege table grants (safe even if Phase 3 / Phase 4 patches aren't applied yet)
do $$
begin
  if to_regclass('public.workspaces') is not null then
    grant select, insert, update on table public.workspaces to authenticated;
  end if;

  if to_regclass('public.profiles') is not null then
    grant select, insert, update on table public.profiles to authenticated;
  end if;

  if to_regclass('public.agents') is not null then
    grant select, insert, update, delete on table public.agents to authenticated;
  end if;

  if to_regclass('public.execution_traces') is not null then
    grant select, insert, update, delete on table public.execution_traces to authenticated;
  end if;

  if to_regclass('public.agent_runs') is not null then
    grant select, insert, update on table public.agent_runs to authenticated;
  end if;

  if to_regclass('public.events') is not null then
    grant select, insert on table public.events to authenticated;
  end if;

  if to_regclass('public.approvals') is not null then
    grant select, insert, update on table public.approvals to authenticated;
  end if;

  if to_regclass('public.guardrail_policies') is not null then
    grant select, insert, update, delete on table public.guardrail_policies to authenticated;
  end if;

  if to_regclass('public.policy_violations') is not null then
    grant select, insert on table public.policy_violations to authenticated;
  end if;

  if to_regclass('public.audit_logs') is not null then
    grant select, insert on table public.audit_logs to authenticated;
  end if;

  if to_regclass('public.notifications') is not null then
    grant select, insert, update, delete on table public.notifications to authenticated;
  end if;
end;
$$;
