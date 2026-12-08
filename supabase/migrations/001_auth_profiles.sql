-- =============================================================================
-- CAMPUSX Phase 2: Authentication Profiles & Role-Based Security Policies
-- =============================================================================
-- Run this migration in your Supabase SQL Editor (Dashboard -> SQL Editor).

-- 1. Profiles table linked 1:1 to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'student' check (role in ('student', 'admin')),
  department text,
  year_of_study text,
  student_id text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'CAMPUSX user profiles linked to Supabase auth.users with database-enforced roles.';

-- 2. Security-definer admin check to avoid recursive RLS lookups
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 3. Automatic profile creation trigger on auth.users signup
--    SECURITY: Always assigns role = 'student' regardless of client metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    email,
    role,
    department,
    year_of_study,
    student_id
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'student',
    nullif(trim(new.raw_user_meta_data ->> 'department'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'year_of_study'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'student_id'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 4. Prevent privilege escalation or identity tampering from client JWT updates
create or replace function public.guard_profile_immutable_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'authenticated' then
    if new.role is distinct from old.role then
      raise exception 'Permission denied: role cannot be modified by client users.';
    end if;
    if new.id is distinct from old.id then
      raise exception 'Permission denied: id is immutable.';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Permission denied: email must be changed through auth settings.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profiles_immutable on public.profiles;
create trigger guard_profiles_immutable
  before update on public.profiles
  for each row
  execute function public.guard_profile_immutable_columns();

-- 5. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile or admins can read all" on public.profiles;
create policy "Users can read own profile or admins can read all"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own non-role profile fields" on public.profiles;
create policy "Users can update own non-role profile fields"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Authenticated users can insert own student profile only" on public.profiles;
create policy "Authenticated users can insert own student profile only"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id and role = 'student');

-- =============================================================================
-- ADMIN PROVISIONING (Run manually from Supabase SQL Editor / trusted server):
--   update public.profiles
--   set role = 'admin'
--   where email = 'admin@university.edu';
-- =============================================================================
