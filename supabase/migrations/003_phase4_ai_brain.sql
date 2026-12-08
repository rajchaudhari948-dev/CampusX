-- =============================================================================
-- CAMPUSX Phase 4: AI Campus Brain Schema & Security Policies
-- =============================================================================
-- Prerequisite: Run 001_auth_profiles.sql and 002_phase3_campus_tables.sql first.
-- Do NOT execute automatically without reviewing; run in Supabase SQL Editor.

-- 1. Complaint AI Analyses table (1:1 with public.complaints)
--    Separates AI recommendations from official administrator decisions.
create table if not exists public.complaint_ai_analyses (
  complaint_id uuid primary key references public.complaints(id) on delete cascade,
  analysis_status text not null default 'pending' check (
    analysis_status in ('pending', 'completed', 'failed')
  ),
  suggested_category text check (
    suggested_category in ('infrastructure', 'hostel', 'academics', 'it_network', 'safety', 'other')
  ),
  severity text check (
    severity in ('Critical', 'High', 'Medium', 'Low')
  ),
  urgency text check (
    urgency in ('Immediate', '24 Hours', '72 Hours', 'Routine')
  ),
  recommended_department text,
  suggested_action text,
  rationale text,
  potential_duplicates jsonb not null default '[]'::jsonb,
  admin_review_status text not null default 'pending_review' check (
    admin_review_status in ('pending_review', 'accepted', 'overridden', 'dismissed')
  ),
  model text,
  error_message text,
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.complaint_ai_analyses is
  'Stores structured Gemini AI triage, duplicate candidates, and admin review status separate from official complaint state.';

-- 2. Indexes for AI triage review & 30-day duplicate candidate lookup
create index if not exists complaint_ai_analyses_status_idx
  on public.complaint_ai_analyses (analysis_status, severity);

create index if not exists complaint_ai_analyses_review_idx
  on public.complaint_ai_analyses (admin_review_status);

create index if not exists complaints_category_created_idx
  on public.complaints (category, created_at desc);

-- 3. Enable RLS on complaint_ai_analyses
alter table public.complaint_ai_analyses enable row level security;

-- Students can read AI analysis for their own complaints; admins can read all.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'complaint_ai_analyses'
      and policyname = 'Students read own complaint AI analysis and admins read all'
  ) then
    create policy "Students read own complaint AI analysis and admins read all"
      on public.complaint_ai_analyses
      for select
      to authenticated
      using (
        public.is_admin()
        or exists (
          select 1
          from public.complaints c
          where c.id = complaint_id
            and c.student_id = auth.uid()
        )
      );
  end if;

  -- Only administrators (and server-side Edge Function service_role) can insert or update AI analyses.
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'complaint_ai_analyses'
      and policyname = 'Only admins insert complaint AI analyses'
  ) then
    create policy "Only admins insert complaint AI analyses"
      on public.complaint_ai_analyses
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'complaint_ai_analyses'
      and policyname = 'Only admins update complaint AI analyses'
  ) then
    create policy "Only admins update complaint AI analyses"
      on public.complaint_ai_analyses
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;
