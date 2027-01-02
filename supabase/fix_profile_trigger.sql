-- AgentPilot: Profile & Workspace Trigger + Missing RLS Insert Policy Fix
-- Run this idempotent script in Supabase Dashboard -> SQL Editor.
-- Safe to run multiple times. Does not drop or overwrite existing user data.

-- 1. Make handle_new_user() idempotent so repeated runs or pre-existing rows never error
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_workspace_id uuid;
  display_name text;
begin
  -- Skip if profile already exists for this auth user
  if exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;

  display_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );

  -- Reuse existing workspace owned by this user if one already exists
  select w.id
    into target_workspace_id
    from public.workspaces w
   where w.owner_id = new.id
   order by w.created_at asc
   limit 1;

  if target_workspace_id is null then
    insert into public.workspaces (owner_id, organization_name, workspace_name)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data->>'organization_name', ''), display_name || '''s Org'),
      coalesce(nullif(new.raw_user_meta_data->>'workspace_name', ''), 'Production Governance')
    )
    returning id into target_workspace_id;
  end if;

  insert into public.profiles (id, workspace_id, full_name, email, role)
  values (
    new.id,
    target_workspace_id,
    display_name,
    coalesce(new.email, ''),
    'Workspace Admin'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 2. Re-attach trigger on auth.users for all future sign-ups
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Allow authenticated users to insert their OWN profile row (for self-healing after sign-in)
--    Strictly scoped to id = auth.uid() AND a workspace they own.
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (
    id = auth.uid()
    and public.is_workspace_owner(workspace_id)
  );

-- 4. One-time idempotent backfill for any existing auth.users missing a workspace/profile row
do $$
declare
  u record;
  target_workspace_id uuid;
  display_name text;
begin
  for u in
    select au.id, au.email, au.raw_user_meta_data
      from auth.users au
      left join public.profiles p on p.id = au.id
     where p.id is null
  loop
    display_name := coalesce(
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Member'
    );

    select w.id
      into target_workspace_id
      from public.workspaces w
     where w.owner_id = u.id
     order by w.created_at asc
     limit 1;

    if target_workspace_id is null then
      insert into public.workspaces (owner_id, organization_name, workspace_name)
      values (
        u.id,
        coalesce(nullif(u.raw_user_meta_data->>'organization_name', ''), display_name || '''s Org'),
        coalesce(nullif(u.raw_user_meta_data->>'workspace_name', ''), 'Production Governance')
      )
      returning id into target_workspace_id;
    end if;

    insert into public.profiles (id, workspace_id, full_name, email, role)
    values (
      u.id,
      target_workspace_id,
      display_name,
      coalesce(u.email, ''),
      'Workspace Admin'
    )
    on conflict (id) do nothing;
  end loop;
end;
$$;
