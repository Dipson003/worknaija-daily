-- ============================================================================
-- WorkNaija Daily -- 001_schema.sql
-- Production schema for a FRESH Supabase project (free tier is fine).
--
-- RUN ORDER (exact, see docs/SUPABASE_SETUP.md):
--   1. supabase/001_schema.sql            (this file)
--   2. supabase/002_seed_categories.sql
--   3. supabase/003_seed_real_jobs.sql
--   4. supabase/004_owner_bootstrap.sql   (after creating the owner Auth user)
--
-- Do NOT run this over the old prototype supabase/schema.sql tables in an
-- existing project. It is idempotent-ish for re-running on a project that was
-- built from THIS file (safe to re-run after a partial failure), but it does
-- not migrate the prototype schema. Use a fresh project.
--
-- Security model in one paragraph:
--   * Row Level Security on every table, plus explicit table grants.
--   * Role checks go through private.* SECURITY DEFINER helpers that read
--     public.profiles (never user-editable JWT/user metadata).
--   * Guard triggers enforce what RLS cannot express: status transitions,
--     protected columns, and "muse_poster/editor can never approve or
--     publish" (including their own drafts). Admins cannot approve or
--     publish jobs they created themselves; only the owner can do that.
--   * Private data (CV text, payment proof, submitter contact, review notes)
--     never lives in a publicly readable row. CV/payment files live in
--     PRIVATE storage buckets created below.
--   * The service_role key bypasses RLS by design. It must only ever be used
--     server-side (Vercel server env), never in browser code.
-- ============================================================================

begin;

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Private schema for RLS helper functions. Not exposed through PostgREST
-- (only `public` is), so these cannot be called as public RPC endpoints.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum
    ('owner', 'admin', 'muse_poster', 'editor', 'employer', 'job_seeker');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.job_status as enum
    ('draft', 'pending_review', 'approved', 'published', 'rejected', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.employer_verification_status as enum
    ('pending', 'verified', 'rejected', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cv_status as enum
    ('queued', 'in_progress', 'awaiting_info', 'completed',
     'delete_requested', 'deleted', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum
    ('pending', 'approved', 'rejected', 'cancelled', 'refunded', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum
    ('open', 'reviewing', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

-- One row per Supabase Auth user. `role` is the single source of truth for
-- authorization. It is NEVER taken from user metadata (users can edit their
-- own metadata, so trusting it would be a privilege-escalation hole).
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null
              check (email = lower(btrim(email))
                     and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                     and char_length(email) <= 254),
  full_name   text check (full_name is null or char_length(full_name) <= 160),
  phone       text check (phone is null or char_length(phone) <= 32),
  avatar_url  text check (avatar_url is null
                          or (avatar_url ~ '^https://[^[:space:]]+$'
                              and char_length(avatar_url) <= 2048)),
  role        public.user_role not null default 'job_seeker',
  -- Deactivating a profile immediately revokes its role everywhere, because
  -- private.caller_role() only returns a role for active profiles.
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists profiles_email_lower_key
  on public.profiles (lower(email));

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique
              check (char_length(btrim(name)) between 2 and 120),
  slug        text not null unique
              check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  description text check (description is null or char_length(description) <= 400),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Public-facing employer record only. Private contact details deliberately do
-- NOT live here: a verified employer row is world-readable, and PostgREST
-- exposes every column of a readable row.
create table if not exists public.employers (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid references public.profiles (id) on delete set null,
  name                text not null
                      check (char_length(btrim(name)) between 2 and 200),
  slug                text not null unique
                      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                             and char_length(slug) <= 160),
  website             text check (website is null
                                  or (website ~ '^https://[^[:space:]]+$'
                                      and char_length(website) <= 2048)),
  logo_url            text check (logo_url is null
                                  or (logo_url ~ '^https://[^[:space:]]+$'
                                      and char_length(logo_url) <= 2048)),
  description         text check (description is null
                                  or char_length(description) <= 4000),
  location            text check (location is null or char_length(location) <= 200),
  verification_status public.employer_verification_status not null default 'pending',
  verified_at         timestamptz,
  verified_by         uuid references public.profiles (id) on delete set null,
  -- Set by an approved employer_branding payment (see payment trigger).
  branding_until      timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- A published job row is world-readable, so it contains only public fields.
-- Submitter contact details and internal review notes live in
-- public.job_submission_contacts / public.job_reviews (staff-only).
create table if not exists public.jobs (
  id                 uuid primary key default gen_random_uuid(),
  -- Numeric id from assets/data.js (job.html?id=<legacy_id>). Null for jobs
  -- created after launch.
  legacy_id          integer unique check (legacy_id is null or legacy_id > 0),
  slug               text not null unique
                     check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                            and char_length(slug) <= 220),
  employer_id        uuid references public.employers (id) on delete set null,
  category_id        uuid not null references public.categories (id) on delete restrict,
  title              text not null
                     check (char_length(btrim(title)) between 3 and 220),
  company            text not null
                     check (char_length(btrim(company)) between 2 and 200),
  location           text not null
                     check (char_length(btrim(location)) between 2 and 200),
  -- `type` in assets/data.js (Full time / Contract / Remote / Relocation ...)
  work_type          text check (work_type is null or char_length(work_type) <= 80),
  work_mode          text check (work_mode is null or char_length(work_mode) <= 160),
  employment_type    text check (employment_type is null
                                 or char_length(employment_type) <= 80),
  -- Structured salary is optional; salary_display is what the site shows and
  -- is kept exactly as the employer stated it ("Salary not stated" included).
  salary_min         bigint check (salary_min is null or salary_min >= 0),
  salary_max         bigint check (salary_max is null or salary_max >= 0),
  salary_currency    text check (salary_currency is null
                                 or salary_currency ~ '^[A-Z]{3}$'),
  salary_period      text check (salary_period is null
                                 or salary_period in ('hour', 'day', 'week', 'month', 'year')),
  salary_display     text not null default 'Salary not stated'
                     check (char_length(btrim(salary_display)) between 1 and 200),
  summary            text check (summary is null or char_length(summary) <= 2000),
  description        text not null
                     check (char_length(btrim(description)) between 20 and 30000),
  responsibilities   jsonb not null default '[]'::jsonb
                     check (jsonb_typeof(responsibilities) = 'array'),
  requirements       jsonb not null default '[]'::jsonb
                     check (jsonb_typeof(requirements) = 'array'),
  qualifications     jsonb not null default '[]'::jsonb
                     check (jsonb_typeof(qualifications) = 'array'),
  benefits           jsonb not null default '[]'::jsonb
                     check (jsonb_typeof(benefits) = 'array'),
  how_to_apply       jsonb not null default '[]'::jsonb
                     check (jsonb_typeof(how_to_apply) = 'array'),
  experience         text check (experience is null or char_length(experience) <= 300),
  experience_level   text check (experience_level is null
                                 or experience_level in ('entry', 'mid', 'senior')),
  education          text check (education is null or char_length(education) <= 300),
  licence_gate       text check (licence_gate is null or char_length(licence_gate) <= 500),
  apply_url          text not null
                     check (apply_url ~ '^https://[^[:space:]]+$'
                            and char_length(apply_url) <= 2048),
  source_url         text check (source_url is null
                                 or (source_url ~ '^https://[^[:space:]]+$'
                                     and char_length(source_url) <= 2048)),
  verification_note  text check (verification_note is null
                                 or char_length(verification_note) <= 1000),
  verified_employer  boolean not null default false,
  verified_at        date,
  posted_at          date,
  deadline           date,
  status             public.job_status not null default 'pending_review',
  -- Paid/editorial placement. Only owner/admin (or an approved payment) may
  -- set these; *_until null means "until unpublished" for editorial features.
  featured           boolean not null default false,
  featured_until     timestamptz,
  urgent             boolean not null default false,
  urgent_until       timestamptz,
  package_type       text not null default 'free'
                     check (package_type in
                       ('free', 'featured', 'urgent', 'employer_branding')),
  submission_source  text not null default 'employer'
                     check (submission_source in
                       ('seed', 'muse_poster', 'editor', 'employer',
                        'owner_admin', 'import')),
  created_by         uuid references public.profiles (id) on delete set null,
  approved_by        uuid references public.profiles (id) on delete set null,
  approved_at        timestamptz,
  published_at       timestamptz,
  view_count         bigint not null default 0 check (view_count >= 0),
  apply_click_count  bigint not null default 0 check (apply_click_count >= 0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (salary_max is null or salary_min is null or salary_max >= salary_min),
  check (deadline is null or posted_at is null or deadline >= posted_at)
);

-- Internal editorial notes / rejection reasons. Staff-readable; the job's
-- creator (muse_poster or employer) can read notes on their own job so they
-- can fix and resubmit.
create table if not exists public.job_reviews (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs (id) on delete cascade,
  reviewer_id uuid references public.profiles (id) on delete set null,
  action      text not null
              check (action in ('note', 'changes_requested', 'approved',
                                'rejected', 'published', 'expired', 'restored')),
  note        text check (note is null or char_length(note) <= 4000),
  created_at  timestamptz not null default now()
);

-- Who submitted an anonymous/employer job, for follow-up. Staff-only.
create table if not exists public.job_submission_contacts (
  job_id       uuid primary key references public.jobs (id) on delete cascade,
  contact_name text check (contact_name is null or char_length(contact_name) <= 160),
  contact_email text not null
               check (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                      and char_length(contact_email) <= 254),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 32),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Muse CV Studio requests. Private: readable only by the requester (if they
-- have an account) and CV staff (owner/admin/editor -- NOT muse_poster).
-- Anonymous visitors may INSERT a request but can never read one back.
create table if not exists public.cv_requests (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid references public.profiles (id) on delete set null,
  contact_name          text check (contact_name is null
                                    or char_length(contact_name) <= 160),
  contact_email         text not null
                        check (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                               and char_length(contact_email) <= 254),
  contact_phone         text check (contact_phone is null
                                    or char_length(contact_phone) <= 32),
  category_id           uuid references public.categories (id) on delete set null,
  profession            text check (profession is null
                                    or char_length(profession) <= 160),
  target_job_id         uuid references public.jobs (id) on delete set null,
  package_type          text not null default 'free_basic'
                        check (package_type in
                          ('free_basic', 'premium_tailored',
                           'application_pack', 'interview_prep')),
  status                public.cv_status not null default 'queued',
  -- Pasted CV / job description. Capped so anonymous inserts cannot be used
  -- as free bulk storage.
  cv_text               text check (cv_text is null or char_length(cv_text) <= 60000),
  job_description       text check (job_description is null
                                    or char_length(job_description) <= 30000),
  -- Path inside the private `cv-uploads` bucket:
  --   requests/<cv_request_id>/original.pdf   (uploaded by requester)
  --   requests/<cv_request_id>/delivered/... (uploaded by CV staff)
  cv_storage_path       text check (cv_storage_path is null
                                    or char_length(cv_storage_path) <= 512),
  delivered_storage_path text check (delivered_storage_path is null
                                     or char_length(delivered_storage_path) <= 512),
  original_filename     text check (original_filename is null
                                    or char_length(original_filename) <= 255),
  assigned_to           uuid references public.profiles (id) on delete set null,
  internal_notes        text check (internal_notes is null
                                    or char_length(internal_notes) <= 4000),
  consent_at            timestamptz not null,
  consent_version       text not null default 'v1'
                        check (char_length(consent_version) <= 32),
  -- Privacy promise: CV material is deleted by this date (default 30 days,
  -- hard-capped at 90 days for non-staff inserts by the guard trigger).
  delete_after          timestamptz not null default (now() + interval '30 days'),
  completed_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (delete_after > created_at)
);

-- Manual-approval payments (bank transfer first; Paystack/Flutterwave later
-- via server-side webhooks using the service role). A payment only takes
-- effect when owner/admin approves it -- see the approval trigger.
-- NEVER store card numbers, BVN, OTPs or bank credentials here.
create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  payer_id          uuid references public.profiles (id) on delete set null,
  payer_name        text check (payer_name is null or char_length(payer_name) <= 160),
  payer_email       text not null
                    check (payer_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                           and char_length(payer_email) <= 254),
  employer_id       uuid references public.employers (id) on delete set null,
  job_id            uuid references public.jobs (id) on delete set null,
  cv_request_id     uuid references public.cv_requests (id) on delete set null,
  purpose           text not null
                    check (purpose in
                      ('featured_job', 'urgent_job', 'employer_branding',
                       'cv_premium', 'cv_application_pack',
                       'cv_interview_prep', 'other')),
  amount_kobo       bigint not null check (amount_kobo > 0 and amount_kobo <= 100000000),
  currency          text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  provider          text not null default 'bank_transfer'
                    check (provider in
                      ('bank_transfer', 'paystack', 'flutterwave', 'manual', 'other')),
  -- Our reference, shown to the payer for the transfer narration. Unique so
  -- the same transfer cannot be claimed twice.
  reference         text not null unique
                    check (char_length(reference) between 6 and 120),
  provider_reference text check (provider_reference is null
                                 or char_length(provider_reference) <= 200),
  -- Path inside the private `payment-proofs` bucket:
  --   payments/<payment_id>/proof.<ext>
  proof_storage_path text check (proof_storage_path is null
                                 or char_length(proof_storage_path) <= 512),
  status            public.payment_status not null default 'pending',
  paid_at           timestamptz,
  reviewed_by       uuid references public.profiles (id) on delete set null,
  reviewed_at       timestamptz,
  review_note       text check (review_note is null or char_length(review_note) <= 2000),
  metadata          jsonb not null default '{}'::jsonb
                    check (jsonb_typeof(metadata) = 'object'
                           and pg_column_size(metadata) <= 4096),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Privacy-light analytics. Anonymous inserts allowed (tightly constrained);
-- only owner/admin can read. Do not put emails, CV content or other PII in
-- metadata -- session_id must be a random per-visit id, not a fingerprint.
create table if not exists public.events (
  id          bigint generated always as identity primary key,
  event_type  text not null
              check (event_type in
                ('page_view', 'job_view', 'apply_click', 'search',
                 'category_view', 'share_click', 'save_job',
                 'cv_request_started', 'cv_request_submitted',
                 'employer_lead', 'post_job_started', 'post_job_submitted',
                 'report_submitted')),
  job_id      uuid references public.jobs (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  user_id     uuid references public.profiles (id) on delete set null,
  session_id  text not null check (char_length(session_id) between 8 and 64),
  path        text check (path is null or char_length(path) <= 512),
  referrer    text check (referrer is null or char_length(referrer) <= 512),
  metadata    jsonb not null default '{}'::jsonb
              check (jsonb_typeof(metadata) = 'object'
                     and pg_column_size(metadata) <= 4096),
  created_at  timestamptz not null default now()
);

-- Scam / quality reports from the public. Anonymous insert, staff triage.
create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  job_id         uuid not null references public.jobs (id) on delete cascade,
  reporter_id    uuid references public.profiles (id) on delete set null,
  reporter_email text check (reporter_email is null
                             or (reporter_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
                                 and char_length(reporter_email) <= 254)),
  reason         text not null
                 check (reason in
                   ('scam_fee', 'fake_job', 'expired', 'wrong_apply_link',
                    'discrimination', 'other')),
  details        text check (details is null or char_length(details) <= 4000),
  status         public.report_status not null default 'open',
  reviewed_by    uuid references public.profiles (id) on delete set null,
  reviewed_at    timestamptz,
  resolution_note text check (resolution_note is null
                              or char_length(resolution_note) <= 2000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Append-only audit trail. Staff may insert their own actions; triggers also
-- write rows for job/payment/CV/report/profile/employer changes. Only
-- owner/admin can read. No UPDATE/DELETE policies exist for anyone through
-- the API (retention cleanup is a deliberate SQL-editor operation).
-- Audit detail/metadata must never contain CV text or other private content.
create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles (id) on delete set null,
  actor_email text check (actor_email is null or char_length(actor_email) <= 254),
  actor_role  public.user_role,
  action      text not null check (char_length(action) between 1 and 120),
  entity_type text check (entity_type is null or char_length(entity_type) <= 60),
  entity_id   text check (entity_id is null or char_length(entity_id) <= 120),
  detail      text check (detail is null or char_length(detail) <= 1000),
  metadata    jsonb not null default '{}'::jsonb
              check (jsonb_typeof(metadata) = 'object'
                     and pg_column_size(metadata) <= 4096),
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
create index if not exists profiles_role_active_idx
  on public.profiles (role) where is_active;
create index if not exists categories_sort_idx
  on public.categories (sort_order, name);
create index if not exists employers_verification_idx
  on public.employers (verification_status, name);
create index if not exists employers_owner_idx
  on public.employers (owner_id);
create index if not exists jobs_public_idx
  on public.jobs (status, deadline, published_at desc);
create index if not exists jobs_category_status_idx
  on public.jobs (category_id, status, published_at desc);
create index if not exists jobs_employer_idx
  on public.jobs (employer_id);
create index if not exists jobs_created_by_status_idx
  on public.jobs (created_by, status, created_at desc);
create index if not exists jobs_featured_idx
  on public.jobs (featured_until) where status = 'published' and featured;
create index if not exists jobs_urgent_idx
  on public.jobs (urgent_until) where status = 'published' and urgent;
create index if not exists jobs_posted_idx
  on public.jobs (posted_at desc nulls last);
create index if not exists jobs_search_trgm_idx
  on public.jobs using gin ((title || ' ' || company || ' ' || location) gin_trgm_ops);
create index if not exists job_reviews_job_idx
  on public.job_reviews (job_id, created_at desc);
create index if not exists cv_requests_status_created_idx
  on public.cv_requests (status, created_at desc);
create index if not exists cv_requests_user_idx
  on public.cv_requests (user_id, created_at desc);
create index if not exists cv_requests_assigned_idx
  on public.cv_requests (assigned_to, status);
create index if not exists cv_requests_delete_after_idx
  on public.cv_requests (delete_after) where status <> 'deleted';
create index if not exists payments_status_created_idx
  on public.payments (status, created_at desc);
create index if not exists payments_payer_idx
  on public.payments (payer_id, created_at desc);
create index if not exists payments_job_idx
  on public.payments (job_id);
create index if not exists payments_cv_request_idx
  on public.payments (cv_request_id);
create index if not exists events_type_created_idx
  on public.events (event_type, created_at desc);
create index if not exists events_job_type_created_idx
  on public.events (job_id, event_type, created_at desc);
create index if not exists events_session_idx
  on public.events (session_id, created_at desc);
create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);
create index if not exists reports_job_idx
  on public.reports (job_id, created_at desc);
create index if not exists audit_logs_created_idx
  on public.audit_logs (created_at desc);
create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id, created_at desc);
create index if not exists audit_logs_actor_idx
  on public.audit_logs (actor_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Authorization helpers (private schema, SECURITY DEFINER)
--
-- SECURITY DEFINER + empty search_path: the function reads public.profiles
-- bypassing RLS (avoiding recursive policies), and fully-qualified names stop
-- search-path hijacking. These functions only ever answer questions about the
-- CALLER (auth.uid()), so granting EXECUTE to anon/authenticated for use in
-- RLS policies is safe.
-- ----------------------------------------------------------------------------
create or replace function private.caller_role()
returns public.user_role
language sql stable security definer set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid()) and p.is_active
$$;

create or replace function private.has_any_role(roles public.user_role[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select p.role = any (roles)
     from public.profiles p
     where p.id = (select auth.uid()) and p.is_active),
    false)
$$;

create or replace function private.is_owner()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_any_role(array['owner']::public.user_role[]) $$;

create or replace function private.is_owner_or_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_any_role(array['owner', 'admin']::public.user_role[]) $$;

-- Staff who work the job queue.
create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.has_any_role(
    array['owner', 'admin', 'muse_poster', 'editor']::public.user_role[])
$$;

-- Staff who may see private CV material. muse_poster deliberately excluded.
create or replace function private.is_cv_staff()
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.has_any_role(array['owner', 'admin', 'editor']::public.user_role[])
$$;

-- Staff who may see money. Only owner/admin.
create or replace function private.is_payment_staff()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.is_owner_or_admin() $$;

-- True for trusted server-side contexts: the service role (server only), the
-- SQL editor / migrations (postgres), and Supabase Auth's own connection
-- (profile sync triggers). Guard triggers use this to let seeds, bootstrap
-- and server code work while still blocking API callers.
-- session_user is used (not current_user) because SECURITY DEFINER functions
-- change current_user to the function owner but never session_user.
create or replace function private.is_privileged_context()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.role() = 'service_role', false)
      or (auth.role() is null
          and session_user in ('postgres', 'supabase_admin', 'supabase_auth_admin'))
$$;

create or replace function private.owns_employer(employer uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select employer is not null and exists (
    select 1 from public.employers e
    where e.id = employer and e.owner_id = (select auth.uid()))
$$;

create or replace function private.published_job_exists(job uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j
    where j.id = job and j.status = 'published'
      and (j.deadline is null or j.deadline >= current_date))
$$;

-- May this caller attach submitter contact details to this job? Only for a
-- freshly submitted pending job with no contact row yet. The job id is an
-- unguessable uuid returned to the submitter by their insert.
create or replace function private.job_contact_allowed(job uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.jobs j
    where j.id = job and j.status = 'pending_review'
      and j.created_at > now() - interval '1 day')
    and not exists (
    select 1 from public.job_submission_contacts c where c.job_id = job)
$$;

-- Storage path helpers. Expected shapes:
--   cv-uploads:      requests/<cv_request_id>/original.(pdf|doc|docx)
--                    requests/<cv_request_id>/delivered/<file>.(pdf|docx)
--   payment-proofs:  payments/<payment_id>/proof.(pdf|jpg|jpeg|png|webp)
create or replace function private.path_uuid(object_name text, prefix text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when object_name ~ ('^' || prefix ||
      '/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/')
    then split_part(object_name, '/', 2)::uuid
  end
$$;

-- An uploader may add the original CV for a recent, still-open request.
-- (Insert the cv_requests row first, upload second, using the returned id.
-- Upsert is intentionally not allowed for non-staff: use a fresh path.)
create or replace function private.cv_upload_allowed(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select object_name ~
      '^requests/[0-9a-fA-F-]{36}/original\.(pdf|doc|docx)$'
    and exists (
      select 1 from public.cv_requests r
      where r.id = private.path_uuid(object_name, 'requests')
        and r.status in ('queued', 'in_progress', 'awaiting_info')
        and r.cv_storage_path is null
        and r.created_at > now() - interval '7 days'
        and r.delete_after > now())
$$;

create or replace function private.cv_request_exists(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.cv_requests r
    where r.id = private.path_uuid(object_name, 'requests')
      and r.status <> 'deleted')
$$;

create or replace function private.cv_object_owned_by_caller(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.cv_requests r
    where r.id = private.path_uuid(object_name, 'requests')
      and r.user_id = (select auth.uid()))
$$;

create or replace function private.payment_proof_upload_allowed(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select object_name ~
      '^payments/[0-9a-fA-F-]{36}/proof\.(pdf|jpg|jpeg|png|webp)$'
    and exists (
      select 1 from public.payments p
      where p.id = private.path_uuid(object_name, 'payments')
        and p.status = 'pending'
        and p.proof_storage_path is null
        and p.created_at > now() - interval '7 days')
$$;

create or replace function private.payment_object_owned_by_caller(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.payments p
    where p.id = private.path_uuid(object_name, 'payments')
      and p.payer_id = (select auth.uid()))
$$;

-- Audit writer used by triggers. Actor identity is derived from the session,
-- never from caller-supplied values.
create or replace function private.write_audit(
  p_action text, p_entity_type text, p_entity_id text,
  p_detail text, p_metadata jsonb default '{}'::jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_email text;
  v_role public.user_role;
begin
  if v_actor is not null then
    select p.email, p.role into v_email, v_role
    from public.profiles p where p.id = v_actor;
  end if;
  -- Marks this insert as system-written so the audit guard trigger does not
  -- mistake it for a caller forging someone else's audit row. API callers
  -- cannot set this GUC through PostgREST.
  perform set_config('worknaija.audit_system', '1', true);
  insert into public.audit_logs
    (actor_id, actor_email, actor_role, action, entity_type, entity_id, detail, metadata)
  values
    (v_actor, v_email, v_role, p_action, p_entity_type, p_entity_id,
     left(p_detail, 1000), coalesce(p_metadata, '{}'::jsonb));
  perform set_config('worknaija.audit_system', '', true);
end;
$$;

-- Validates the rich-text job arrays: array of short strings, bounded size.
create or replace function private.validate_string_array(
  value jsonb, field_name text, max_items integer, max_length integer)
returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if jsonb_typeof(value) <> 'array' then
    raise exception '% must be a JSON array of strings', field_name;
  end if;
  if jsonb_array_length(value) > max_items then
    raise exception '% may contain at most % items', field_name, max_items;
  end if;
  if exists (
    select 1 from jsonb_array_elements(value) as item
    where jsonb_typeof(item) <> 'string'
       or char_length(item #>> '{}') > max_length) then
    raise exception '% items must be strings of at most % characters',
      field_name, max_length;
  end if;
end;
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private
  to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Trigger functions
-- ----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Create a profile when a Supabase Auth user is created. Role ALWAYS starts
-- as job_seeker; the owner promotes staff/employers afterwards. Any `role`
-- in user metadata is ignored on purpose.
create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null then
    return new;  -- email-only site; phone-only users get no profile
  end if;
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    lower(new.email),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 160), ''),
    'job_seeker')
  on conflict do nothing;
  return new;
end;
$$;

create or replace function private.handle_auth_user_email_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = lower(new.email)
    where id = new.id;
  end if;
  return new;
end;
$$;

-- Profile guard: stops role escalation and protects the last owner.
--   * Self-service users may only edit full_name / phone / avatar_url.
--   * Admins may manage non-staff profiles but cannot grant owner/admin,
--     cannot touch owner/admin profiles, and cannot change their own role.
--   * Owners manage everyone except they cannot demote/deactivate/delete
--     themselves, and the last active owner can never be removed.
create or replace function private.guard_profile()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor_role public.user_role := private.caller_role();
  v_actor uuid := (select auth.uid());
begin
  if private.is_privileged_context() then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.id <> v_actor or new.role <> 'job_seeker' or not new.is_active then
      raise exception 'New profiles must be your own job_seeker profile';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if v_actor_role <> 'owner' then
      raise exception 'Only the owner can delete profiles';
    end if;
    if old.id = v_actor then
      raise exception 'You cannot delete your own owner profile';
    end if;
    if old.role = 'owner' and old.is_active and not exists (
      select 1 from public.profiles p
      where p.role = 'owner' and p.is_active and p.id <> old.id) then
      raise exception 'Cannot delete the last active owner';
    end if;
    return old;
  end if;

  -- UPDATE
  if new.id <> old.id or new.created_at <> old.created_at then
    raise exception 'Profile id and created_at are immutable';
  end if;

  if v_actor_role = 'owner' then
    if old.id = v_actor
       and (new.role <> old.role or new.is_active <> old.is_active) then
      raise exception 'Owners cannot change their own role or active status';
    end if;
    if old.role = 'owner' and old.is_active
       and (new.role <> 'owner' or not new.is_active)
       and not exists (
         select 1 from public.profiles p
         where p.role = 'owner' and p.is_active and p.id <> old.id) then
      raise exception 'Cannot demote or deactivate the last active owner';
    end if;
    return new;
  end if;

  if v_actor_role = 'admin' then
    if old.role in ('owner', 'admin') and old.id <> v_actor then
      raise exception 'Admins cannot modify owner or admin profiles';
    end if;
    if new.role in ('owner', 'admin') and new.role <> old.role then
      raise exception 'Only the owner can grant owner or admin roles';
    end if;
    if old.id = v_actor and new.role <> old.role then
      raise exception 'You cannot change your own role';
    end if;
    if new.email <> old.email and old.id <> v_actor then
      raise exception 'Profile email is managed through Supabase Auth';
    end if;
    return new;
  end if;

  -- Everyone else: own profile, cosmetic fields only.
  if old.id <> v_actor then
    raise exception 'You can only edit your own profile';
  end if;
  if new.role <> old.role or new.email <> old.email
     or new.is_active <> old.is_active then
    raise exception 'Role, email and active status cannot be changed here';
  end if;
  return new;
end;
$$;

-- Employer guard: verification and paid branding are staff/payment decisions.
create or replace function private.guard_employer()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor_role public.user_role := private.caller_role();
begin
  if private.is_privileged_context() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_actor_role in ('owner', 'admin') then
      if new.verification_status = 'verified' then
        new.verified_at := coalesce(new.verified_at, now());
        new.verified_by := coalesce(new.verified_by, (select auth.uid()));
      end if;
      return new;
    end if;
    if v_actor_role <> 'employer' or new.owner_id <> (select auth.uid()) then
      raise exception 'Employers can only create their own employer profile';
    end if;
    if new.verification_status <> 'pending'
       or new.verified_at is not null or new.verified_by is not null
       or new.branding_until is not null then
      raise exception 'New employers start unverified; WorkNaija verifies them';
    end if;
    return new;
  end if;

  -- UPDATE. Approved branding payments set branding_until via a system GUC.
  if coalesce(current_setting('worknaija.system_update', true), '') = 'payment_approval'
     and new.branding_until is distinct from old.branding_until
     and (to_jsonb(new) - 'branding_until' - 'updated_at')
       = (to_jsonb(old) - 'branding_until' - 'updated_at') then
    return new;
  end if;

  if v_actor_role in ('owner', 'admin') then
    if new.verification_status = 'verified'
       and old.verification_status <> 'verified' then
      new.verified_at := now();
      new.verified_by := (select auth.uid());
    end if;
    if new.verification_status <> 'verified' then
      new.verified_at := null;
      new.verified_by := null;
    end if;
    return new;
  end if;

  if old.owner_id <> (select auth.uid()) then
    raise exception 'You can only edit your own employer profile';
  end if;
  if new.owner_id is distinct from old.owner_id
     or new.slug <> old.slug
     or new.verification_status <> old.verification_status
     or new.verified_at is distinct from old.verified_at
     or new.verified_by is distinct from old.verified_by
     or new.branding_until is distinct from old.branding_until then
    raise exception 'Verification, slug and branding are managed by WorkNaija';
  end if;
  return new;
end;
$$;

-- Job guard: the editorial workflow, enforced in the database so no client
-- (browser, script, or a compromised staff session) can bypass it.
--   muse_poster : create/edit OWN draft|pending_review|rejected jobs;
--                 status may only move between draft and pending_review.
--   editor      : edit draft|pending_review jobs; may reject; never approve
--                 or publish; cannot touch approved/published jobs.
--   employer    : create/edit OWN draft|pending_review|rejected jobs;
--                 status only draft <-> pending_review; never featured,
--                 urgent or verified.
--   anonymous   : insert pending_review only (public post-a-job form).
--   admin       : full workflow EXCEPT approving/publishing own creations.
--   owner       : full workflow.
-- featured/urgent change only by owner/admin or an approved payment.
create or replace function private.guard_job()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role public.user_role := private.caller_role();
begin
  perform private.validate_string_array(new.responsibilities, 'responsibilities', 30, 1000);
  perform private.validate_string_array(new.requirements, 'requirements', 30, 1000);
  perform private.validate_string_array(new.qualifications, 'qualifications', 30, 1000);
  perform private.validate_string_array(new.benefits, 'benefits', 20, 1000);
  perform private.validate_string_array(new.how_to_apply, 'how_to_apply', 20, 1000);

  if private.is_privileged_context() then
    return new;
  end if;

  -- System update: view/apply counters from the events trigger.
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'job_counters'
     and (to_jsonb(new) - 'view_count' - 'apply_click_count' - 'updated_at')
       = (to_jsonb(old) - 'view_count' - 'apply_click_count' - 'updated_at') then
    return new;
  end if;

  -- System update: featured/urgent from an approved payment.
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'payment_approval'
     and (to_jsonb(new) - 'featured' - 'featured_until'
                        - 'urgent' - 'urgent_until' - 'updated_at')
       = (to_jsonb(old) - 'featured' - 'featured_until'
                        - 'urgent' - 'urgent_until' - 'updated_at') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_actor is null then
      -- Anonymous public submission: review queue only, no paid placement,
      -- no verification claim, no legacy id.
      if new.status <> 'pending_review' or new.created_by is not null
         or new.employer_id is not null or new.legacy_id is not null
         or new.featured or new.urgent or new.verified_employer
         or new.approved_by is not null or new.published_at is not null then
        raise exception 'Public submissions enter pending review only';
      end if;
      new.submission_source := 'employer';
      return new;
    end if;

    new.created_by := v_actor;
    if new.legacy_id is not null and v_role <> 'owner' then
      raise exception 'legacy_id is reserved for seeded listings';
    end if;

    if v_role = 'owner' then
      if new.status in ('approved', 'published') then
        new.approved_by := v_actor;
        new.approved_at := coalesce(new.approved_at, now());
        if new.status = 'published' then
          new.published_at := coalesce(new.published_at, now());
        else
          new.published_at := null;
        end if;
      else
        new.approved_by := null; new.approved_at := null; new.published_at := null;
      end if;
      if new.submission_source = 'employer' then
        new.submission_source := 'owner_admin';
      end if;
      return new;
    end if;

    if v_role = 'admin' then
      -- Admins draft like everyone else; publishing their own creation would
      -- be self-approval. Another admin or the owner must approve it.
      if new.status not in ('draft', 'pending_review') then
        raise exception 'Admins cannot approve or publish a job they created';
      end if;
      if new.featured or new.urgent then
        raise exception 'Featured/urgent placement is set after approval or payment';
      end if;
      new.approved_by := null; new.approved_at := null; new.published_at := null;
      if new.submission_source = 'employer' then
        new.submission_source := 'owner_admin';
      end if;
      return new;
    end if;

    if v_role = 'muse_poster' then
      if new.status not in ('draft', 'pending_review') then
        raise exception 'Muse Poster jobs must start as draft or pending_review';
      end if;
      if new.featured or new.urgent then
        raise exception 'Muse Poster cannot set featured or urgent placement';
      end if;
      new.approved_by := null; new.approved_at := null; new.published_at := null;
      new.submission_source := 'muse_poster';
      return new;
    end if;

    if v_role = 'employer' then
      if new.status not in ('draft', 'pending_review') then
        raise exception 'Employer jobs enter editorial review before publishing';
      end if;
      if new.featured or new.urgent or new.verified_employer then
        raise exception 'Featured, urgent and verified status are set by WorkNaija';
      end if;
      if new.employer_id is not null and not private.owns_employer(new.employer_id) then
        raise exception 'You can only post for your own employer profile';
      end if;
      new.approved_by := null; new.approved_at := null; new.published_at := null;
      new.submission_source := 'employer';
      return new;
    end if;

    raise exception 'Your role cannot create jobs';
  end if;

  -- UPDATE
  if new.id <> old.id or new.created_at <> old.created_at
     or new.legacy_id is distinct from old.legacy_id
     or new.created_by is distinct from old.created_by
     or new.submission_source <> old.submission_source then
    raise exception 'Job identity fields are immutable';
  end if;

  if v_role = 'owner' then
    if new.status in ('approved', 'published')
       and old.status not in ('approved', 'published') then
      new.approved_by := v_actor;
      new.approved_at := now();
    end if;
    if new.status = 'published' and old.status <> 'published' then
      new.published_at := now();
    end if;
    return new;
  end if;

  if v_role = 'admin' then
    if new.status in ('approved', 'published')
       and old.status not in ('approved', 'published') then
      if old.created_by = v_actor then
        raise exception 'Admins cannot approve or publish their own job';
      end if;
      new.approved_by := v_actor;
      new.approved_at := now();
    end if;
    if new.status = 'published' and old.status <> 'published' then
      new.published_at := now();
    end if;
    if new.slug <> old.slug and old.status = 'published' then
      raise exception 'Only the owner can change a published job slug';
    end if;
    return new;
  end if;

  -- From here: muse_poster / editor / employer. None may approve or publish,
  -- set paid placement, or rewrite approval history.
  if new.status in ('approved', 'published', 'expired') then
    raise exception 'Only owner or admin can approve, publish or expire jobs';
  end if;
  if new.featured is distinct from old.featured
     or new.featured_until is distinct from old.featured_until
     or new.urgent is distinct from old.urgent
     or new.urgent_until is distinct from old.urgent_until
     or new.approved_by is distinct from old.approved_by
     or new.approved_at is distinct from old.approved_at
     or new.published_at is distinct from old.published_at
     or new.slug <> old.slug then
    raise exception 'Placement, approval and slug fields are managed by owner/admin';
  end if;

  if v_role = 'muse_poster' then
    if old.created_by <> v_actor then
      raise exception 'Muse Poster can only edit its own drafts';
    end if;
    if old.status not in ('draft', 'pending_review', 'rejected')
       or new.status not in ('draft', 'pending_review') then
      raise exception 'Muse Poster jobs move only between draft and pending_review';
    end if;
    return new;
  end if;

  if v_role = 'editor' then
    if old.status not in ('draft', 'pending_review')
       or new.status not in ('draft', 'pending_review', 'rejected') then
      raise exception 'Editors review pending jobs and may reject, never publish';
    end if;
    return new;
  end if;

  if v_role = 'employer' then
    if old.created_by <> v_actor then
      raise exception 'Employers can only edit their own jobs';
    end if;
    if old.status not in ('draft', 'pending_review', 'rejected')
       or new.status not in ('draft', 'pending_review') then
      raise exception 'Employer jobs move only between draft and pending_review';
    end if;
    if new.verified_employer is distinct from old.verified_employer then
      raise exception 'Verified status is set by WorkNaija';
    end if;
    if new.employer_id is distinct from old.employer_id
       and new.employer_id is not null
       and not private.owns_employer(new.employer_id) then
      raise exception 'You can only post for your own employer profile';
    end if;
    return new;
  end if;

  raise exception 'Your role cannot edit jobs';
end;
$$;

-- CV guard: anonymous/authenticated requesters create a queued request and
-- nothing more. Consent time is stamped by the server, retention is capped,
-- and only CV staff can work the queue or attach files.
create or replace function private.guard_cv_request()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role public.user_role := private.caller_role();
begin
  if private.is_privileged_context() then
    return new;
  end if;

  -- System update: storage trigger linking the uploaded original CV.
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'cv_storage_path'
     and (to_jsonb(new) - 'cv_storage_path' - 'delivered_storage_path'
                        - 'original_filename' - 'updated_at')
       = (to_jsonb(old) - 'cv_storage_path' - 'delivered_storage_path'
                        - 'original_filename' - 'updated_at') then
    return new;
  end if;

  -- System update: approved CV payment moves the request into progress.
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'payment_approval'
     and (to_jsonb(new) - 'status' - 'updated_at')
       = (to_jsonb(old) - 'status' - 'updated_at') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_role in ('owner', 'admin', 'editor') then
      -- Staff creating a request on someone's behalf.
      if new.status not in ('queued', 'in_progress', 'awaiting_info') then
        raise exception 'New CV requests start queued or in progress';
      end if;
      new.consent_at := coalesce(new.consent_at, now());
      return new;
    end if;
    if new.user_id is not null and new.user_id <> v_actor then
      raise exception 'CV requests can only be created for yourself';
    end if;
    if new.assigned_to is not null or new.internal_notes is not null
       or new.cv_storage_path is not null
       or new.delivered_storage_path is not null
       or new.completed_at is not null then
      raise exception 'Upload the CV file after creating the request';
    end if;
    -- The client must send consent_at from its explicit consent checkbox;
    -- the server then re-stamps it so it cannot be backdated or future-dated.
    if new.consent_at is null
       or new.consent_at < now() - interval '1 day'
       or new.consent_at > now() + interval '1 hour' then
      raise exception 'Explicit consent (consent_at) is required for CV requests';
    end if;
    new.status := 'queued';
    new.consent_at := now();
    new.delete_after := least(
      greatest(coalesce(new.delete_after, now() + interval '30 days'),
               now() + interval '1 day'),
      now() + interval '90 days');
    return new;
  end if;

  -- UPDATE
  if new.id <> old.id or new.created_at <> old.created_at
     or new.user_id is distinct from old.user_id
     or new.consent_at <> old.consent_at then
    raise exception 'CV request identity and consent fields are immutable';
  end if;

  if v_role in ('owner', 'admin', 'editor') then
    if new.status = 'completed' and old.status <> 'completed' then
      new.completed_at := coalesce(new.completed_at, now());
    end if;
    return new;
  end if;

  if old.user_id is null or old.user_id <> v_actor then
    raise exception 'You can only edit your own CV request';
  end if;
  if new.status not in (old.status, 'delete_requested', 'cancelled') then
    raise exception 'You may only request deletion or cancel your CV request';
  end if;
  if new.assigned_to is distinct from old.assigned_to
     or new.internal_notes is distinct from old.internal_notes
     or new.cv_storage_path is distinct from old.cv_storage_path
     or new.delivered_storage_path is distinct from old.delivered_storage_path
     or new.completed_at is distinct from old.completed_at
     or new.delete_after <> old.delete_after
     or new.package_type <> old.package_type then
    raise exception 'Queue, file and package fields are managed by WorkNaija';
  end if;
  return new;
end;
$$;

-- Payment guard: catalogue pricing for self-service inserts, immutable money
-- fields, and owner/admin-only approval. Prices mirror the site rate card:
-- Featured job N15,000 / Urgent N25,000 / Branding N50,000 per month;
-- CV premium N3,000 / application pack N5,000 / interview prep N7,500.
create or replace function private.guard_payment()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role public.user_role := private.caller_role();
  v_expected bigint;
begin
  if private.is_privileged_context() then
    return new;
  end if;

  -- System update: storage trigger linking the uploaded proof of payment.
  if tg_op = 'UPDATE'
     and coalesce(current_setting('worknaija.system_update', true), '') = 'payment_proof_path'
     and (to_jsonb(new) - 'proof_storage_path' - 'updated_at')
       = (to_jsonb(old) - 'proof_storage_path' - 'updated_at') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.payer_id is not null and new.payer_id <> v_actor then
      raise exception 'Payments can only be created for yourself';
    end if;
    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := null;
    new.proof_storage_path := null;
    if new.paid_at is not null and new.paid_at > now() + interval '1 day' then
      raise exception 'paid_at cannot be in the future';
    end if;
    if v_role not in ('owner', 'admin') then
      v_expected := case new.purpose
        when 'featured_job' then 1500000
        when 'urgent_job' then 2500000
        when 'employer_branding' then 5000000
        when 'cv_premium' then 300000
        when 'cv_application_pack' then 500000
        when 'cv_interview_prep' then 750000
        else null end;
      if v_expected is not null
         and (new.amount_kobo <> v_expected or new.currency <> 'NGN') then
        raise exception 'Amount does not match the published price for %', new.purpose;
      end if;
      if new.job_id is not null and v_actor is not null
         and not exists (select 1 from public.jobs j
                         where j.id = new.job_id and j.created_by = v_actor)
         and not private.owns_employer(new.employer_id) then
        raise exception 'You can only pay for your own job or employer profile';
      end if;
    end if;
    return new;
  end if;

  -- UPDATE: money fields never change through the API.
  if new.id <> old.id or new.created_at <> old.created_at
     or new.amount_kobo <> old.amount_kobo
     or new.currency <> old.currency
     or new.reference <> old.reference
     or new.purpose <> old.purpose
     or new.payer_id is distinct from old.payer_id
     or new.employer_id is distinct from old.employer_id
     or new.job_id is distinct from old.job_id
     or new.cv_request_id is distinct from old.cv_request_id then
    raise exception 'Payment amount, reference and purpose are immutable';
  end if;

  if v_role in ('owner', 'admin') then
    if new.status <> old.status then
      if old.status = 'pending'
         and new.status in ('approved', 'rejected', 'cancelled', 'expired') then
        new.reviewed_by := v_actor;
        new.reviewed_at := now();
      elsif old.status = 'approved' and new.status = 'refunded' then
        new.reviewed_by := v_actor;
        new.reviewed_at := now();
      else
        raise exception 'Invalid payment status change: % to %', old.status, new.status;
      end if;
    end if;
    return new;
  end if;

  -- Payer may only cancel their own still-pending payment.
  if old.payer_id is null or old.payer_id <> v_actor
     or old.status <> 'pending' or new.status <> 'cancelled'
     or (to_jsonb(new) - 'status' - 'updated_at')
      <> (to_jsonb(old) - 'status' - 'updated_at') then
    raise exception 'Payments are reviewed by WorkNaija; you may cancel a pending payment';
  end if;
  return new;
end;
$$;

-- What an approved payment buys. Runs after the status change; the system
-- GUC lets the job/employer/CV guards accept exactly these field changes.
create or replace function private.apply_payment_approval()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status <> 'approved' then
    perform set_config('worknaija.system_update', 'payment_approval', true);
    if new.purpose = 'featured_job' and new.job_id is not null then
      update public.jobs
      set featured = true,
          featured_until = greatest(coalesce(featured_until, now()), now())
                           + interval '30 days'
      where id = new.job_id;
    elsif new.purpose = 'urgent_job' and new.job_id is not null then
      update public.jobs
      set urgent = true,
          urgent_until = greatest(coalesce(urgent_until, now()), now())
                         + interval '14 days'
      where id = new.job_id;
    elsif new.purpose = 'employer_branding' and new.employer_id is not null then
      update public.employers
      set branding_until = greatest(coalesce(branding_until, now()), now())
                           + interval '30 days'
      where id = new.employer_id;
    elsif new.purpose in ('cv_premium', 'cv_application_pack', 'cv_interview_prep')
          and new.cv_request_id is not null then
      update public.cv_requests
      set status = 'in_progress'
      where id = new.cv_request_id
        and status in ('queued', 'awaiting_info');
    end if;
    perform set_config('worknaija.system_update', '', true);
  end if;
  return new;
end;
$$;

create or replace function private.guard_report()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role public.user_role := private.caller_role();
begin
  if private.is_privileged_context() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.reporter_id is not null and new.reporter_id <> v_actor then
      raise exception 'Reports can only be filed as yourself';
    end if;
    new.status := 'open';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.resolution_note := null;
    return new;
  end if;
  if v_role not in ('owner', 'admin', 'editor') then
    raise exception 'Reports are triaged by WorkNaija staff';
  end if;
  if new.id <> old.id or new.job_id <> old.job_id
     or new.reporter_id is distinct from old.reporter_id
     or new.reason <> old.reason
     or new.details is distinct from old.details
     or new.created_at <> old.created_at then
    raise exception 'Report content is immutable; update status and resolution only';
  end if;
  if new.status <> old.status and new.status in ('reviewing', 'resolved', 'dismissed') then
    new.reviewed_by := v_actor;
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

create or replace function private.guard_event()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if private.is_privileged_context() then
    return new;
  end if;
  if new.user_id is not null and new.user_id <> (select auth.uid()) then
    raise exception 'Events can only be recorded as yourself';
  end if;
  new.created_at := now();
  return new;
end;
$$;

-- Denormalised counters for the admin dashboard. Events remain the source of
-- truth; counters are indicative only (anonymous events can be inflated).
create or replace function private.apply_event_counter()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.job_id is not null and new.event_type in ('job_view', 'apply_click') then
    perform set_config('worknaija.system_update', 'job_counters', true);
    update public.jobs
    set view_count = view_count + (case when new.event_type = 'job_view' then 1 else 0 end),
        apply_click_count = apply_click_count
          + (case when new.event_type = 'apply_click' then 1 else 0 end)
    where id = new.job_id and status = 'published';
    perform set_config('worknaija.system_update', '', true);
  end if;
  return new;
end;
$$;

-- Manual audit inserts (e.g. admin login/logout) must be about the caller;
-- identity fields are overwritten from the profile so they cannot be spoofed.
create or replace function private.guard_audit_insert()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if private.is_privileged_context()
     or coalesce(current_setting('worknaija.audit_system', true), '') = '1' then
    return new;
  end if;
  if v_actor is null or new.actor_id is distinct from v_actor then
    raise exception 'Audit rows can only be written for your own actions';
  end if;
  select p.email, p.role into new.actor_email, new.actor_role
  from public.profiles p where p.id = v_actor;
  new.created_at := now();
  return new;
end;
$$;

-- Audit triggers. Details are deliberately free of private content: no CV
-- text, no contact emails, no payment proof paths.
create or replace function private.audit_job_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('job_created', 'job', new.id::text,
      new.title || ' at ' || new.company || ' (' || new.status || ')',
      jsonb_build_object('slug', new.slug, 'status', new.status,
                         'source', new.submission_source));
    return new;
  elsif tg_op = 'DELETE' then
    perform private.write_audit('job_deleted', 'job', old.id::text,
      old.title || ' at ' || old.company,
      jsonb_build_object('slug', old.slug, 'status', old.status));
    return old;
  end if;
  -- Skip counter-only updates from analytics events.
  if (to_jsonb(new) - 'view_count' - 'apply_click_count' - 'updated_at')
   = (to_jsonb(old) - 'view_count' - 'apply_click_count' - 'updated_at') then
    return new;
  end if;
  perform private.write_audit(
    case when new.status <> old.status then 'job_status_changed' else 'job_updated' end,
    'job', new.id::text,
    new.title || ' at ' || new.company,
    jsonb_build_object('slug', new.slug,
                       'from_status', old.status, 'to_status', new.status,
                       'featured', new.featured, 'urgent', new.urgent));
  return new;
end;
$$;

create or replace function private.audit_profile_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('profile_created', 'profile', new.id::text,
      new.email || ' (' || new.role || ')',
      jsonb_build_object('role', new.role));
    return new;
  elsif tg_op = 'DELETE' then
    perform private.write_audit('profile_deleted', 'profile', old.id::text,
      old.email || ' (' || old.role || ')',
      jsonb_build_object('role', old.role));
    return old;
  end if;
  if new.role <> old.role or new.is_active <> old.is_active then
    perform private.write_audit('profile_role_changed', 'profile', new.id::text,
      new.email || ': ' || old.role || ' -> ' || new.role
        || case when new.is_active <> old.is_active
                then ', active ' || old.is_active || ' -> ' || new.is_active
                else '' end,
      jsonb_build_object('from_role', old.role, 'to_role', new.role,
                         'is_active', new.is_active));
  end if;
  return new;
end;
$$;

create or replace function private.audit_employer_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('employer_created', 'employer', new.id::text,
      new.name || ' (' || new.verification_status || ')',
      jsonb_build_object('slug', new.slug, 'status', new.verification_status));
    return new;
  end if;
  if new.verification_status <> old.verification_status then
    perform private.write_audit('employer_verification_changed', 'employer',
      new.id::text,
      new.name || ': ' || old.verification_status || ' -> ' || new.verification_status,
      jsonb_build_object('slug', new.slug,
                         'from_status', old.verification_status,
                         'to_status', new.verification_status));
  end if;
  return new;
end;
$$;

create or replace function private.audit_cv_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('cv_request_created', 'cv_request', new.id::text,
      'Package ' || new.package_type || ' (' || new.status || ')',
      jsonb_build_object('package_type', new.package_type, 'status', new.status));
    return new;
  end if;
  if new.status <> old.status then
    perform private.write_audit('cv_request_status_changed', 'cv_request',
      new.id::text, old.status || ' -> ' || new.status,
      jsonb_build_object('package_type', new.package_type,
                         'from_status', old.status, 'to_status', new.status));
  end if;
  return new;
end;
$$;

create or replace function private.audit_payment_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('payment_created', 'payment', new.id::text,
      new.purpose || ' ' || new.currency || ' ' || new.amount_kobo
        || ' kobo, ref ' || new.reference,
      jsonb_build_object('purpose', new.purpose, 'amount_kobo', new.amount_kobo,
                         'currency', new.currency, 'reference', new.reference));
    return new;
  end if;
  if new.status <> old.status then
    perform private.write_audit('payment_status_changed', 'payment', new.id::text,
      new.purpose || ' ref ' || new.reference || ': '
        || old.status || ' -> ' || new.status,
      jsonb_build_object('purpose', new.purpose, 'reference', new.reference,
                         'from_status', old.status, 'to_status', new.status));
  end if;
  return new;
end;
$$;

create or replace function private.audit_report_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit('report_created', 'report', new.id::text,
      'Reason ' || new.reason,
      jsonb_build_object('job_id', new.job_id, 'reason', new.reason));
    return new;
  end if;
  if new.status <> old.status then
    perform private.write_audit('report_status_changed', 'report', new.id::text,
      old.status || ' -> ' || new.status,
      jsonb_build_object('job_id', new.job_id,
                         'from_status', old.status, 'to_status', new.status));
  end if;
  return new;
end;
$$;

create or replace function private.audit_category_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform private.write_audit('category_deleted', 'category', old.id::text,
      old.name, jsonb_build_object('slug', old.slug));
    return old;
  end if;
  perform private.write_audit(
    'category_' || lower(tg_op), 'category', new.id::text, new.name,
    jsonb_build_object('slug', new.slug));
  return new;
end;
$$;

-- Link an uploaded file back to its request/payment row. Runs as definer so
-- anonymous uploaders never need UPDATE permission on the row itself.
create or replace function private.link_storage_object()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if new.bucket_id = 'cv-uploads'
     and new.name ~ '^requests/[0-9a-fA-F-]{36}/original\.(pdf|doc|docx)$' then
    v_id := private.path_uuid(new.name, 'requests');
    perform set_config('worknaija.system_update', 'cv_storage_path', true);
    update public.cv_requests
    set cv_storage_path = new.name,
        original_filename = coalesce(original_filename, split_part(new.name, '/', 3))
    where id = v_id and cv_storage_path is null;
    perform set_config('worknaija.system_update', '', true);
    perform private.write_audit('cv_file_uploaded', 'cv_request', v_id::text,
      'Original CV uploaded', '{}'::jsonb);
  elsif new.bucket_id = 'cv-uploads'
     and new.name ~ '^requests/[0-9a-fA-F-]{36}/delivered/[^/]+\.(pdf|docx)$' then
    v_id := private.path_uuid(new.name, 'requests');
    perform set_config('worknaija.system_update', 'cv_storage_path', true);
    update public.cv_requests
    set delivered_storage_path = new.name
    where id = v_id;
    perform set_config('worknaija.system_update', '', true);
    perform private.write_audit('cv_delivered_file_uploaded', 'cv_request',
      v_id::text, 'Delivered CV uploaded', '{}'::jsonb);
  elsif new.bucket_id = 'payment-proofs'
     and new.name ~ '^payments/[0-9a-fA-F-]{36}/proof\.(pdf|jpg|jpeg|png|webp)$' then
    v_id := private.path_uuid(new.name, 'payments');
    perform set_config('worknaija.system_update', 'payment_proof_path', true);
    update public.payments
    set proof_storage_path = new.name
    where id = v_id and proof_storage_path is null;
    perform set_config('worknaija.system_update', '', true);
    perform private.write_audit('payment_proof_uploaded', 'payment', v_id::text,
      'Proof of payment uploaded', '{}'::jsonb);
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Attach triggers (drop-then-create so re-running this file is safe).
-- Guard triggers run before updated_at so a rejected change writes nothing.
-- ----------------------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.handle_auth_user_email_change();

drop trigger if exists trg_10_guard_profile on public.profiles;
create trigger trg_10_guard_profile
  before insert or update or delete on public.profiles
  for each row execute function private.guard_profile();
drop trigger if exists trg_20_profiles_updated_at on public.profiles;
create trigger trg_20_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_profile on public.profiles;
create trigger trg_30_audit_profile
  after insert or update or delete on public.profiles
  for each row execute function private.audit_profile_change();

drop trigger if exists trg_20_categories_updated_at on public.categories;
create trigger trg_20_categories_updated_at
  before update on public.categories
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_category on public.categories;
create trigger trg_30_audit_category
  after insert or update or delete on public.categories
  for each row execute function private.audit_category_change();

drop trigger if exists trg_10_guard_employer on public.employers;
create trigger trg_10_guard_employer
  before insert or update on public.employers
  for each row execute function private.guard_employer();
drop trigger if exists trg_20_employers_updated_at on public.employers;
create trigger trg_20_employers_updated_at
  before update on public.employers
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_employer on public.employers;
create trigger trg_30_audit_employer
  after insert or update on public.employers
  for each row execute function private.audit_employer_change();

drop trigger if exists trg_10_guard_job on public.jobs;
create trigger trg_10_guard_job
  before insert or update on public.jobs
  for each row execute function private.guard_job();
drop trigger if exists trg_20_jobs_updated_at on public.jobs;
create trigger trg_20_jobs_updated_at
  before update on public.jobs
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_job on public.jobs;
create trigger trg_30_audit_job
  after insert or update or delete on public.jobs
  for each row execute function private.audit_job_change();

drop trigger if exists trg_20_contacts_updated_at on public.job_submission_contacts;
create trigger trg_20_contacts_updated_at
  before update on public.job_submission_contacts
  for each row execute function private.set_updated_at();

drop trigger if exists trg_10_guard_cv_request on public.cv_requests;
create trigger trg_10_guard_cv_request
  before insert or update on public.cv_requests
  for each row execute function private.guard_cv_request();
drop trigger if exists trg_20_cv_requests_updated_at on public.cv_requests;
create trigger trg_20_cv_requests_updated_at
  before update on public.cv_requests
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_cv_request on public.cv_requests;
create trigger trg_30_audit_cv_request
  after insert or update on public.cv_requests
  for each row execute function private.audit_cv_change();

drop trigger if exists trg_10_guard_payment on public.payments;
create trigger trg_10_guard_payment
  before insert or update on public.payments
  for each row execute function private.guard_payment();
drop trigger if exists trg_20_payments_updated_at on public.payments;
create trigger trg_20_payments_updated_at
  before update on public.payments
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_apply_payment_approval on public.payments;
create trigger trg_30_apply_payment_approval
  after update of status on public.payments
  for each row execute function private.apply_payment_approval();
drop trigger if exists trg_40_audit_payment on public.payments;
create trigger trg_40_audit_payment
  after insert or update on public.payments
  for each row execute function private.audit_payment_change();

drop trigger if exists trg_10_guard_event on public.events;
create trigger trg_10_guard_event
  before insert on public.events
  for each row execute function private.guard_event();
drop trigger if exists trg_30_event_counter on public.events;
create trigger trg_30_event_counter
  after insert on public.events
  for each row execute function private.apply_event_counter();

drop trigger if exists trg_10_guard_report on public.reports;
create trigger trg_10_guard_report
  before insert or update on public.reports
  for each row execute function private.guard_report();
drop trigger if exists trg_20_reports_updated_at on public.reports;
create trigger trg_20_reports_updated_at
  before update on public.reports
  for each row execute function private.set_updated_at();
drop trigger if exists trg_30_audit_report on public.reports;
create trigger trg_30_audit_report
  after insert or update on public.reports
  for each row execute function private.audit_report_change();

drop trigger if exists trg_10_guard_audit_insert on public.audit_logs;
create trigger trg_10_guard_audit_insert
  before insert on public.audit_logs
  for each row execute function private.guard_audit_insert();

-- Storage objects: link uploads to their cv_request / payment row.
drop trigger if exists trg_worknaija_link_storage_object on storage.objects;
create trigger trg_worknaija_link_storage_object
  after insert on storage.objects
  for each row execute function private.link_storage_object();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- Every table: RLS enabled, no permissive catch-all. Absence of a policy for
-- an operation means that operation is denied through the API.
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.employers enable row level security;
alter table public.jobs enable row level security;
alter table public.job_reviews enable row level security;
alter table public.job_submission_contacts enable row level security;
alter table public.cv_requests enable row level security;
alter table public.payments enable row level security;
alter table public.events enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.is_owner_or_admin());

-- Fallback if the Auth trigger ever missed a user: own job_seeker row only,
-- with the email from the verified JWT (guard trigger enforces the rest).
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid())
              and role = 'job_seeker'
              and email = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.is_owner_or_admin())
  with check (id = (select auth.uid()) or private.is_owner_or_admin());

drop policy if exists profiles_delete_owner on public.profiles;
create policy profiles_delete_owner on public.profiles
  for delete to authenticated
  using (private.is_owner() and id <> (select auth.uid()));

-- categories -----------------------------------------------------------------
drop policy if exists categories_select_public on public.categories;
create policy categories_select_public on public.categories
  for select to anon, authenticated
  using (is_active or private.is_staff());

drop policy if exists categories_insert_admin on public.categories;
create policy categories_insert_admin on public.categories
  for insert to authenticated
  with check (private.is_owner_or_admin());

drop policy if exists categories_update_admin on public.categories;
create policy categories_update_admin on public.categories
  for update to authenticated
  using (private.is_owner_or_admin())
  with check (private.is_owner_or_admin());

drop policy if exists categories_delete_owner on public.categories;
create policy categories_delete_owner on public.categories
  for delete to authenticated
  using (private.is_owner());

-- employers ------------------------------------------------------------------
drop policy if exists employers_select_public on public.employers;
create policy employers_select_public on public.employers
  for select to anon, authenticated
  using (verification_status = 'verified'
         or private.is_staff()
         or owner_id = (select auth.uid()));

drop policy if exists employers_insert_own on public.employers;
create policy employers_insert_own on public.employers
  for insert to authenticated
  with check (private.is_owner_or_admin()
              or (private.caller_role() = 'employer'
                  and owner_id = (select auth.uid())
                  and verification_status = 'pending'));

drop policy if exists employers_update_own_or_admin on public.employers;
create policy employers_update_own_or_admin on public.employers
  for update to authenticated
  using (private.is_owner_or_admin() or owner_id = (select auth.uid()))
  with check (private.is_owner_or_admin() or owner_id = (select auth.uid()));

drop policy if exists employers_delete_admin on public.employers;
create policy employers_delete_admin on public.employers
  for delete to authenticated
  using (private.is_owner_or_admin());

-- jobs -----------------------------------------------------------------------
-- Public: published and not past deadline. Staff: everything (the queue).
-- Employers/muse_poster: their own jobs in any status.
drop policy if exists jobs_select_public_or_staff on public.jobs;
create policy jobs_select_public_or_staff on public.jobs
  for select to anon, authenticated
  using (
    (status = 'published'
     and (deadline is null or deadline >= current_date)
     and (published_at is null or published_at <= now()))
    or private.is_staff()
    or created_by = (select auth.uid())
    or private.owns_employer(employer_id));

-- Anonymous post-a-job form: pending review only, nothing paid or verified.
drop policy if exists jobs_insert_anon_submission on public.jobs;
create policy jobs_insert_anon_submission on public.jobs
  for insert to anon
  with check (status = 'pending_review'
              and created_by is null
              and employer_id is null
              and legacy_id is null
              and not featured and not urgent and not verified_employer
              and approved_by is null and published_at is null);

drop policy if exists jobs_insert_authenticated on public.jobs;
create policy jobs_insert_authenticated on public.jobs
  for insert to authenticated
  with check (
    private.caller_role() = 'owner'
    or (private.caller_role() in ('admin', 'muse_poster', 'employer')
        and status in ('draft', 'pending_review')
        and created_by = (select auth.uid())
        and not featured and not urgent
        and approved_by is null and published_at is null));

-- Coarse gate; private.guard_job() enforces the exact per-role transitions.
drop policy if exists jobs_update_workflow on public.jobs;
create policy jobs_update_workflow on public.jobs
  for update to authenticated
  using (
    private.is_owner_or_admin()
    or (private.caller_role() = 'muse_poster'
        and created_by = (select auth.uid())
        and status in ('draft', 'pending_review', 'rejected'))
    or (private.caller_role() = 'editor'
        and status in ('draft', 'pending_review'))
    or (private.caller_role() = 'employer'
        and created_by = (select auth.uid())
        and status in ('draft', 'pending_review', 'rejected')))
  with check (
    private.is_owner_or_admin()
    or status in ('draft', 'pending_review', 'rejected'));

drop policy if exists jobs_delete_admin_or_own_draft on public.jobs;
create policy jobs_delete_admin_or_own_draft on public.jobs
  for delete to authenticated
  using (
    private.is_owner_or_admin()
    or (private.caller_role() in ('muse_poster', 'employer')
        and created_by = (select auth.uid())
        and status = 'draft'));

-- job_reviews ----------------------------------------------------------------
drop policy if exists job_reviews_select_staff_or_creator on public.job_reviews;
create policy job_reviews_select_staff_or_creator on public.job_reviews
  for select to authenticated
  using (private.is_staff()
         or exists (select 1 from public.jobs j
                    where j.id = job_id and j.created_by = (select auth.uid())));

drop policy if exists job_reviews_insert_staff on public.job_reviews;
create policy job_reviews_insert_staff on public.job_reviews
  for insert to authenticated
  with check (private.is_staff() and reviewer_id = (select auth.uid()));

drop policy if exists job_reviews_update_owner on public.job_reviews;
create policy job_reviews_update_owner on public.job_reviews
  for update to authenticated
  using (private.is_owner()) with check (private.is_owner());

drop policy if exists job_reviews_delete_owner on public.job_reviews;
create policy job_reviews_delete_owner on public.job_reviews
  for delete to authenticated
  using (private.is_owner());

-- job_submission_contacts ----------------------------------------------------
drop policy if exists job_contacts_insert_submitter on public.job_submission_contacts;
create policy job_contacts_insert_submitter on public.job_submission_contacts
  for insert to anon, authenticated
  with check (private.job_contact_allowed(job_id));

drop policy if exists job_contacts_select_staff on public.job_submission_contacts;
create policy job_contacts_select_staff on public.job_submission_contacts
  for select to authenticated
  using (private.has_any_role(array['owner', 'admin', 'editor']::public.user_role[]));

drop policy if exists job_contacts_update_admin on public.job_submission_contacts;
create policy job_contacts_update_admin on public.job_submission_contacts
  for update to authenticated
  using (private.is_owner_or_admin()) with check (private.is_owner_or_admin());

drop policy if exists job_contacts_delete_admin on public.job_submission_contacts;
create policy job_contacts_delete_admin on public.job_submission_contacts
  for delete to authenticated
  using (private.is_owner_or_admin());

-- cv_requests ----------------------------------------------------------------
-- Anonymous visitors can submit but never read back (no anon SELECT policy).
drop policy if exists cv_requests_insert_public on public.cv_requests;
create policy cv_requests_insert_public on public.cv_requests
  for insert to anon, authenticated
  with check (
    private.is_cv_staff()
    or (status = 'queued'
        and (user_id is null or user_id = (select auth.uid()))
        and assigned_to is null
        and internal_notes is null
        and cv_storage_path is null
        and delivered_storage_path is null));

drop policy if exists cv_requests_select_own_or_cv_staff on public.cv_requests;
create policy cv_requests_select_own_or_cv_staff on public.cv_requests
  for select to authenticated
  using (private.is_cv_staff() or user_id = (select auth.uid()));

drop policy if exists cv_requests_update_own_or_cv_staff on public.cv_requests;
create policy cv_requests_update_own_or_cv_staff on public.cv_requests
  for update to authenticated
  using (private.is_cv_staff() or user_id = (select auth.uid()))
  with check (private.is_cv_staff() or user_id = (select auth.uid()));

drop policy if exists cv_requests_delete_admin on public.cv_requests;
create policy cv_requests_delete_admin on public.cv_requests
  for delete to authenticated
  using (private.is_owner_or_admin());

-- payments -------------------------------------------------------------------
drop policy if exists payments_insert_public on public.payments;
create policy payments_insert_public on public.payments
  for insert to anon, authenticated
  with check (
    private.is_payment_staff()
    or (status = 'pending'
        and (payer_id is null or payer_id = (select auth.uid()))
        and reviewed_by is null and reviewed_at is null
        and proof_storage_path is null));

drop policy if exists payments_select_own_or_payment_staff on public.payments;
create policy payments_select_own_or_payment_staff on public.payments
  for select to authenticated
  using (private.is_payment_staff()
         or payer_id = (select auth.uid())
         or private.owns_employer(employer_id));

drop policy if exists payments_update_payer_cancel_or_staff on public.payments;
create policy payments_update_payer_cancel_or_staff on public.payments
  for update to authenticated
  using (private.is_payment_staff() or payer_id = (select auth.uid()))
  with check (private.is_payment_staff() or payer_id = (select auth.uid()));

-- No DELETE policy: payment records are financial history.

-- events ---------------------------------------------------------------------
drop policy if exists events_insert_public on public.events;
create policy events_insert_public on public.events
  for insert to anon, authenticated
  with check (
    (user_id is null or user_id = (select auth.uid()))
    and (job_id is null
         or private.published_job_exists(job_id)
         or private.is_staff()));

drop policy if exists events_select_admin on public.events;
create policy events_select_admin on public.events
  for select to authenticated
  using (private.is_owner_or_admin());

-- No UPDATE/DELETE policies: analytics rows are append-only through the API.

-- reports --------------------------------------------------------------------
drop policy if exists reports_insert_public on public.reports;
create policy reports_insert_public on public.reports
  for insert to anon, authenticated
  with check (
    status = 'open'
    and (reporter_id is null or reporter_id = (select auth.uid()))
    and reviewed_by is null and reviewed_at is null
    and private.published_job_exists(job_id));

drop policy if exists reports_select_staff_or_reporter on public.reports;
create policy reports_select_staff_or_reporter on public.reports
  for select to authenticated
  using (private.has_any_role(array['owner', 'admin', 'editor']::public.user_role[])
         or reporter_id = (select auth.uid()));

drop policy if exists reports_update_staff on public.reports;
create policy reports_update_staff on public.reports
  for update to authenticated
  using (private.has_any_role(array['owner', 'admin', 'editor']::public.user_role[]))
  with check (private.has_any_role(array['owner', 'admin', 'editor']::public.user_role[]));

drop policy if exists reports_delete_admin on public.reports;
create policy reports_delete_admin on public.reports
  for delete to authenticated
  using (private.is_owner_or_admin());

-- audit_logs -----------------------------------------------------------------
drop policy if exists audit_logs_select_admin on public.audit_logs;
create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated
  using (private.is_owner_or_admin());

drop policy if exists audit_logs_insert_staff_own on public.audit_logs;
create policy audit_logs_insert_staff_own on public.audit_logs
  for insert to authenticated
  with check (private.is_staff() and actor_id = (select auth.uid()));

-- No UPDATE/DELETE policies: the audit trail is append-only through the API.

-- ----------------------------------------------------------------------------
-- Table grants (RLS still applies on top of these). Explicit revoke-then-grant
-- so the result does not depend on project default privileges.
-- ----------------------------------------------------------------------------
revoke all on public.profiles, public.categories, public.employers,
  public.jobs, public.job_reviews, public.job_submission_contacts,
  public.cv_requests, public.payments, public.events, public.reports,
  public.audit_logs
  from public, anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant select on public.employers to anon, authenticated;
grant insert, update, delete on public.employers to authenticated;
grant select, insert on public.jobs to anon;
grant select, insert, update, delete on public.jobs to authenticated;
grant select, insert, update, delete on public.job_reviews to authenticated;
grant insert on public.job_submission_contacts to anon, authenticated;
grant select, update, delete on public.job_submission_contacts to authenticated;
grant insert on public.cv_requests to anon, authenticated;
grant select, update, delete on public.cv_requests to authenticated;
grant insert on public.payments to anon, authenticated;
grant select, update on public.payments to authenticated;
grant insert on public.events to anon, authenticated;
grant select on public.events to authenticated;
grant insert on public.reports to anon, authenticated;
grant select, update, delete on public.reports to authenticated;
grant select, insert on public.audit_logs to authenticated;

-- Server-side only. The service role bypasses RLS; guard triggers still run,
-- and private.is_privileged_context() recognises it.
grant all on public.profiles, public.categories, public.employers,
  public.jobs, public.job_reviews, public.job_submission_contacts,
  public.cv_requests, public.payments, public.events, public.reports,
  public.audit_logs
  to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ----------------------------------------------------------------------------
-- Private storage buckets. public = false ALWAYS: files are reached only
-- through short-lived signed URLs issued to callers who pass the policies
-- below. Re-running this file forces the buckets private again.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('cv-uploads', 'cv-uploads', false, 5242880,
   array['application/pdf',
         'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('payment-proofs', 'payment-proofs', false, 5242880,
   array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- cv-uploads policies ---------------------------------------------------------
-- Upload original CV: requester (anon or signed in) for a recent open
-- request, exact path requests/<id>/original.<ext>, no upsert/overwrite.
drop policy if exists cv_uploads_insert_original on storage.objects;
create policy cv_uploads_insert_original on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'cv-uploads'
    and private.cv_upload_allowed(name));

-- CV staff may upload originals on behalf of a requester and delivered CVs.
drop policy if exists cv_uploads_insert_staff on storage.objects;
create policy cv_uploads_insert_staff on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cv-uploads'
    and private.is_cv_staff()
    and private.cv_request_exists(name)
    and name ~ '^requests/[0-9a-fA-F-]{36}/(original\.(pdf|doc|docx)|delivered/[^/]+\.(pdf|docx))$');

-- Read: CV staff, or the signed-in owner of the request. Anonymous uploaders
-- cannot read anything back (they have no account to prove ownership).
drop policy if exists cv_uploads_select_staff_or_owner on storage.objects;
create policy cv_uploads_select_staff_or_owner on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cv-uploads'
    and (private.is_cv_staff() or private.cv_object_owned_by_caller(name)));

drop policy if exists cv_uploads_update_staff on storage.objects;
create policy cv_uploads_update_staff on storage.objects
  for update to authenticated
  using (bucket_id = 'cv-uploads' and private.is_cv_staff())
  with check (bucket_id = 'cv-uploads' and private.is_cv_staff());

drop policy if exists cv_uploads_delete_admin_or_owner on storage.objects;
create policy cv_uploads_delete_admin_or_owner on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cv-uploads'
    and (private.is_owner_or_admin() or private.cv_object_owned_by_caller(name)));

-- payment-proofs policies -----------------------------------------------------
drop policy if exists payment_proofs_insert_payer on storage.objects;
create policy payment_proofs_insert_payer on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'payment-proofs'
    and private.payment_proof_upload_allowed(name));

drop policy if exists payment_proofs_insert_staff on storage.objects;
create policy payment_proofs_insert_staff on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and private.is_payment_staff()
    and name ~ '^payments/[0-9a-fA-F-]{36}/proof\.(pdf|jpg|jpeg|png|webp)$');

drop policy if exists payment_proofs_select_staff_or_payer on storage.objects;
create policy payment_proofs_select_staff_or_payer on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (private.is_payment_staff()
         or private.payment_object_owned_by_caller(name)));

drop policy if exists payment_proofs_update_staff on storage.objects;
create policy payment_proofs_update_staff on storage.objects
  for update to authenticated
  using (bucket_id = 'payment-proofs' and private.is_payment_staff())
  with check (bucket_id = 'payment-proofs' and private.is_payment_staff());

drop policy if exists payment_proofs_delete_admin on storage.objects;
create policy payment_proofs_delete_admin on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-proofs' and private.is_owner_or_admin());

-- Trigger functions defined after the first grant above. The private schema
-- is not exposed through PostgREST, so this only lets RLS policies and
-- triggers execute them.
revoke all on all functions in schema private from public;
grant execute on all functions in schema private
  to anon, authenticated, service_role;

commit;

-- ============================================================================
-- Next: run supabase/002_seed_categories.sql, then 003, then 004.
-- Verification queries and the full RLS test plan: docs/SUPABASE_SETUP.md
-- ============================================================================
