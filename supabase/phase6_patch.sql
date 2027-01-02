-- AgentPilot Phase 6 Patch: External Agent Integration & Hashed API Keys
-- Run this idempotent script in Supabase Dashboard -> SQL Editor AFTER schema.sql and phases 3–5.
-- Stores ONLY SHA-256 hashes (key_hash) and short display prefixes (key_prefix). Never plaintext keys.

create table if not exists public.api_keys (
  id text primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default array['ingest:events', 'approvals:read']::text[],
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint chk_api_keys_hash_sha256 check (key_hash ~ '^[0-9a-f]{64}$'),
  constraint chk_api_keys_name_nonempty check (char_length(trim(name)) > 0)
);

create index if not exists idx_api_keys_owner_id on public.api_keys(owner_id);
create index if not exists idx_api_keys_workspace_id on public.api_keys(workspace_id);
create index if not exists idx_api_keys_active_hash
  on public.api_keys(key_hash)
  where revoked_at is null;

-- Enable Row Level Security (RLS)
alter table public.api_keys enable row level security;

-- Owner-scoped RLS policies (never expose key rows to anonymous or other workspaces)
drop policy if exists "api_keys_select_own" on public.api_keys;
create policy "api_keys_select_own" on public.api_keys
  for select using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "api_keys_insert_own" on public.api_keys;
create policy "api_keys_insert_own" on public.api_keys
  for insert with check (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

drop policy if exists "api_keys_update_own" on public.api_keys;
create policy "api_keys_update_own" on public.api_keys
  for update using (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  )
  with check (
    owner_id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

-- Least-privilege table grants: authenticated users can list, create, and revoke keys; anon is blocked.
-- Deleting rows is omitted so revoked keys remain visible in audit history.
revoke all on table public.api_keys from anon;
grant usage on schema public to authenticated, service_role;
grant select, insert, update on table public.api_keys to authenticated;
grant select, insert, update, delete on table public.api_keys to service_role;

-- Server-side ingestion grants for service_role (anon remains revoked on private tables)
grant select, insert, update on table public.agents to service_role;
grant select, insert, update on table public.agent_runs to service_role;
grant select, insert, update on table public.events to service_role;
grant select on table public.guardrail_policies to service_role;
grant select, insert, update on table public.approvals to service_role;
grant select, insert on table public.policy_violations to service_role;
grant select, insert on table public.audit_logs to service_role;


