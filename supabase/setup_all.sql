-- =============================================================================
-- CAMPUSX Complete Database Setup (Phases 2 + 3)
-- =============================================================================
-- Safe, non-destructive, idempotent script combining 001_auth_profiles.sql and
-- 002_phase3_campus_tables.sql.
-- Paste into Supabase Dashboard -> SQL Editor -> New query and run once.

-- -----------------------------------------------------------------------------
-- 1. Profiles Table, Foreign Keys, Indexes & Role Security
-- -----------------------------------------------------------------------------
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

create index if not exists profiles_role_idx on public.profiles (role);

-- Security-definer admin check to avoid recursive RLS lookups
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

-- Signup trigger: always enforces default role = 'student'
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

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where not t.tgisinternal
      and n.nspname = 'auth'
      and c.relname = 'users'
      and t.tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row
      execute function public.handle_new_user();
  end if;
end
$$;

-- Prevent privilege escalation or identity tampering from client JWT updates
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

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where not t.tgisinternal
      and n.nspname = 'public'
      and c.relname = 'profiles'
      and t.tgname = 'guard_profiles_immutable'
  ) then
    create trigger guard_profiles_immutable
      before update on public.profiles
      for each row
      execute function public.guard_profile_immutable_columns();
  end if;
end
$$;

alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Users can read own profile or admins can read all'
  ) then
    create policy "Users can read own profile or admins can read all"
      on public.profiles
      for select
      to authenticated
      using (auth.uid() = id or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Users can update own non-role profile fields'
  ) then
    create policy "Users can update own non-role profile fields"
      on public.profiles
      for update
      to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Authenticated users can insert own student profile only'
  ) then
    create policy "Authenticated users can insert own student profile only"
      on public.profiles
      for insert
      to authenticated
      with check (auth.uid() = id and role = 'student');
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 2. Complaints Table, Indexes & RLS
-- -----------------------------------------------------------------------------
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null check (
    category in ('infrastructure', 'hostel', 'academics', 'it_network', 'safety', 'other')
  ),
  priority text not null default 'medium' check (
    priority in ('low', 'medium', 'high', 'urgent')
  ),
  status text not null default 'open' check (
    status in ('open', 'in_review', 'resolved', 'escalated')
  ),
  location_label text,
  image_url text,
  student_id uuid not null references public.profiles(id) on delete cascade,
  assigned_department text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists complaints_student_id_idx on public.complaints (student_id, created_at desc);
create index if not exists complaints_status_idx on public.complaints (status, priority);

alter table public.complaints enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'complaints'
      and policyname = 'Students read own complaints and admins read all'
  ) then
    create policy "Students read own complaints and admins read all"
      on public.complaints
      for select
      to authenticated
      using (student_id = auth.uid() or public.is_admin());
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'complaints'
      and policyname = 'Students insert own open complaints'
  ) then
    alter policy "Students insert own open complaints"
      on public.complaints
      with check (
        student_id = auth.uid()
        and status = 'open'
        and assigned_department is null
        and admin_notes is null
      );
  else
    create policy "Students insert own open complaints"
      on public.complaints
      for insert
      to authenticated
      with check (
        student_id = auth.uid()
        and status = 'open'
        and assigned_department is null
        and admin_notes is null
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'complaints'
      and policyname = 'Only admins update complaints'
  ) then
    create policy "Only admins update complaints"
      on public.complaints
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 3. Opportunities & Campus Events Table, Indexes & RLS
-- -----------------------------------------------------------------------------
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organization text not null,
  category text not null check (
    category in ('internship', 'research', 'hackathon', 'workshop', 'scholarship', 'club_event')
  ),
  deadline timestamptz not null,
  location text not null,
  summary text not null,
  apply_url text,
  tags text[] not null default '{}',
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists opportunities_deadline_idx on public.opportunities (deadline asc);
create index if not exists opportunities_published_idx on public.opportunities (is_published, category);

alter table public.opportunities enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'opportunities'
      and policyname = 'Authenticated users read published opportunities or admins read all'
  ) then
    create policy "Authenticated users read published opportunities or admins read all"
      on public.opportunities
      for select
      to authenticated
      using (is_published = true or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'opportunities'
      and policyname = 'Only admins insert opportunities'
  ) then
    create policy "Only admins insert opportunities"
      on public.opportunities
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'opportunities'
      and policyname = 'Only admins update opportunities'
  ) then
    create policy "Only admins update opportunities"
      on public.opportunities
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'opportunities'
      and policyname = 'Only admins delete opportunities'
  ) then
    create policy "Only admins delete opportunities"
      on public.opportunities
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 4. Campus Locations Table, Indexes & RLS
-- -----------------------------------------------------------------------------
create table if not exists public.campus_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  category text not null check (
    category in ('academic', 'library', 'hostel', 'dining', 'medical', 'sports', 'administration')
  ),
  latitude double precision not null,
  longitude double precision not null,
  description text not null,
  accessibility_notes text,
  open_hours text
);

create index if not exists campus_locations_category_idx on public.campus_locations (category);

alter table public.campus_locations enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'campus_locations'
      and policyname = 'Authenticated users read campus locations'
  ) then
    create policy "Authenticated users read campus locations"
      on public.campus_locations
      for select
      to authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'campus_locations'
      and policyname = 'Only admins manage campus locations'
  ) then
    create policy "Only admins manage campus locations"
      on public.campus_locations
      for all
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 5. Private Complaint Evidence Storage Bucket & Scoped Policies
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'complaint-evidence',
  'complaint-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Remove legacy overly-broad read policy if it was previously created
drop policy if exists "Authenticated users read complaint evidence" on storage.objects;

do $$
begin
  if exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'Students upload own complaint images'
  ) then
    alter policy "Students upload own complaint images"
      on storage.objects
      with check (
        bucket_id = 'complaint-evidence'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  else
    create policy "Students upload own complaint images"
      on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'complaint-evidence'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'Students read own complaint images and admins read all'
  ) then
    alter policy "Students read own complaint images and admins read all"
      on storage.objects
      using (
        bucket_id = 'complaint-evidence'
        and (
          (storage.foldername(name))[1] = auth.uid()::text
          or public.is_admin()
        )
      );
  else
    create policy "Students read own complaint images and admins read all"
      on storage.objects
      for select
      to authenticated
      using (
        bucket_id = 'complaint-evidence'
        and (
          (storage.foldername(name))[1] = auth.uid()::text
          or public.is_admin()
        )
      );
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- Optional: Promote an already-registered user to Admin (run manually as needed)
-- -----------------------------------------------------------------------------
-- update public.profiles
-- set role = 'admin'
-- where email = 'admin@university.edu';
