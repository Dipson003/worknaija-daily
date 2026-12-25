-- WorkNaija Daily Supabase schema
create extension if not exists pgcrypto;
create type public.user_role as enum ('owner','admin','muse_poster','editor','employer','job_seeker');
create type public.job_status as enum ('draft','pending_review','approved','published','rejected','expired');
create type public.cv_status as enum ('queued','in_progress','completed','deleted');
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,email text unique not null,full_name text,role public.user_role not null default 'job_seeker',created_at timestamptz default now());
create table public.categories(id uuid primary key default gen_random_uuid(),name text unique not null,slug text unique not null,description text,sort_order int default 0);
create table public.employers(id uuid primary key default gen_random_uuid(),owner_id uuid references public.profiles(id),name text not null,website text,verified boolean default false,created_at timestamptz default now());
create table public.jobs(id uuid primary key default gen_random_uuid(),employer_id uuid references public.employers(id),category_id uuid references public.categories(id),title text not null,company text not null,location text not null,work_type text,salary_min bigint,salary_max bigint,salary_text text,description text not null,requirements text,licence_gate text,apply_url text not null,source_url text,posted_at date,deadline date,status public.job_status default 'pending_review',featured boolean default false,urgent boolean default false,created_by uuid references public.profiles(id),approved_by uuid references public.profiles(id),created_at timestamptz default now(),updated_at timestamptz default now(),unique(title,company,apply_url));
create table public.cv_requests(id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id),profession text,package text,status public.cv_status default 'queued',cv_storage_path text,job_description text,consent_at timestamptz,delete_after timestamptz,created_at timestamptz default now());
create table public.payments(id uuid primary key default gen_random_uuid(),employer_id uuid references public.employers(id),job_id uuid references public.jobs(id),amount_kobo bigint not null,provider text,status text default 'pending',reference text unique,created_at timestamptz default now());
create table public.events(id bigint generated always as identity primary key,event_type text not null,job_id uuid references public.jobs(id),metadata jsonb default '{}',created_at timestamptz default now());
create table public.reports(id uuid primary key default gen_random_uuid(),job_id uuid references public.jobs(id),reason text,details text,status text default 'open',created_at timestamptz default now());
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.cv_requests enable row level security;
alter table public.payments enable row level security;
create policy "published jobs public" on public.jobs for select using(status='published');
create policy "staff manage jobs" on public.jobs for all using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin','muse_poster','editor')));
create policy "own cv requests" on public.cv_requests for all using(user_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin','editor')));
create policy "own profile" on public.profiles for select using(id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin')));
-- Storage: create private bucket cv-uploads in Supabase dashboard. Never make CV bucket public.
-- Seed categories after deployment from assets/data.js category names.

create index if not exists jobs_status_deadline_idx on public.jobs(status,deadline);
create index if not exists jobs_category_idx on public.jobs(category_id);
create index if not exists events_type_created_idx on public.events(event_type,created_at desc);
insert into public.categories(name,slug,sort_order) values
('Medicine Healthcare Nursing Pharmacy','medicine-healthcare',1),('Law Legal','law-legal',2),('Engineering Construction','engineering-construction',3),('Finance Accounting Banking','finance-accounting-banking',4),('Tech Software Data AI','tech-software-data-ai',5),('Education','education',6),('Government Public Service','government-public-service',7),('NGO Development','ngo-development',8),('Creative Media Design','creative-media-design',9),('Sales Marketing','sales-marketing',10),('HR Admin','hr-admin',11),('Logistics Procurement Supply Chain','logistics-procurement',12),('Hospitality Tourism','hospitality-tourism',13),('Agriculture','agriculture',14),('Energy Oil Gas','energy-oil-gas',15),('Real Estate','real-estate',16),('Customer Service','customer-service',17),('Operations','operations',18),('Remote Worldwide','remote-worldwide',19),('Relocation Sponsorship','relocation-sponsorship',20),('Internships Graduate Trainee','internships-graduate-trainee',21),('Freelance Contract','freelance-contract',22),('Executive Leadership','executive-leadership',23)
on conflict(name) do nothing;
-- Private CV storage bucket: cv-uploads. Add storage policies in Supabase so only owner and staff roles can read. Never public.

-- Admin auth, staff roles and audit log
create table if not exists public.audit_logs(
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_email text,
  actor_role public.user_role,
  action text not null,
  entity_type text,
  entity_id text,
  detail text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
create policy "owner admin read audit" on public.audit_logs for select using(exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin')));
create policy "staff write audit" on public.audit_logs for insert with check(actor_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('owner','admin','muse_poster','editor')));
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);
create index if not exists profiles_role_idx on public.profiles(role);
-- Staff setup: invite users in Supabase Auth, insert profile with role owner/admin/muse_poster/editor, enable MFA for owner/admin.
-- Muse Poster can draft and edit pending jobs through staff policy, but application logic and approval workflow must prevent self approval.
-- Production hardening: split jobs policies so muse_poster/editor cannot update status to approved/published; only owner/admin can approve or publish.
