-- =============================================================================
-- CAMPUSX Phase 3: Complaints, Opportunities/Events, Campus Locations & Storage
-- =============================================================================
-- Prerequisite: Run 001_auth_profiles.sql first.

-- 1. Complaints table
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

drop policy if exists "Students read own complaints and admins read all" on public.complaints;
create policy "Students read own complaints and admins read all"
  on public.complaints
  for select
  to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists "Students insert own open complaints" on public.complaints;
create policy "Students insert own open complaints"
  on public.complaints
  for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and status = 'open'
  );

drop policy if exists "Only admins update complaints" on public.complaints;
create policy "Only admins update complaints"
  on public.complaints
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Opportunities & Campus Events table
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

alter table public.opportunities enable row level security;

drop policy if exists "Authenticated users read published opportunities or admins read all" on public.opportunities;
create policy "Authenticated users read published opportunities or admins read all"
  on public.opportunities
  for select
  to authenticated
  using (is_published = true or public.is_admin());

drop policy if exists "Only admins insert opportunities" on public.opportunities;
create policy "Only admins insert opportunities"
  on public.opportunities
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Only admins update opportunities" on public.opportunities;
create policy "Only admins update opportunities"
  on public.opportunities
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Only admins delete opportunities" on public.opportunities;
create policy "Only admins delete opportunities"
  on public.opportunities
  for delete
  to authenticated
  using (public.is_admin());

-- 3. Campus Locations table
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

alter table public.campus_locations enable row level security;

drop policy if exists "Authenticated users read campus locations" on public.campus_locations;
create policy "Authenticated users read campus locations"
  on public.campus_locations
  for select
  to authenticated
  using (true);

drop policy if exists "Only admins manage campus locations" on public.campus_locations;
create policy "Only admins manage campus locations"
  on public.campus_locations
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Storage bucket for optional complaint images (private)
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

drop policy if exists "Students upload own complaint images" on storage.objects;
create policy "Students upload own complaint images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'complaint-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users read complaint evidence" on storage.objects;
drop policy if exists "Students read own complaint images and admins read all" on storage.objects;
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
