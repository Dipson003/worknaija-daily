-- WorkNaija Daily employer credibility profiles, 28 Dec 2026.
-- Run ONCE in Supabase SQL Editor for project pmngtaxnwfuchesuvbzh.
-- Adds profile fields to employers, a listing-history table that keeps
-- pay/deadline outcomes after expired jobs are deleted, backfills current
-- jobs onto employer records, and enforces the publish gate in the database.
-- Safe to re-run: every step is idempotent and never overwrites Admin edits
-- (sector/website/warning fields are only filled where still blank).

begin;

alter table public.employers
  add column if not exists sector text
    check (sector is null or char_length(sector) <= 160),
  add column if not exists careers_url text
    check (careers_url is null
           or (careers_url ~ '^https://[^[:space:]]+$'
               and char_length(careers_url) <= 2048)),
  add column if not exists profile_status text not null default 'active'
    check (profile_status in ('active', 'recheck', 'scam_warning')),
  add column if not exists warning_note text
    check (warning_note is null or char_length(warning_note) <= 1000),
  add column if not exists verification_note text
    check (verification_note is null or char_length(verification_note) <= 1000);

create index if not exists employers_profile_status_idx
  on public.employers (profile_status, name);

-- Pay/deadline outcome of a listing after the job row itself is deleted.
-- Written by Admin/SQL when a job expires or is removed; the public profile
-- counts these rows, never estimates.
create table if not exists public.employer_listing_history (
  id               uuid primary key default gen_random_uuid(),
  employer_id      uuid references public.employers (id) on delete set null,
  employer_slug    text not null,
  company          text not null,
  job_slug         text,
  title            text,
  salary_display   text,
  pay_stated       boolean not null default false,
  posted_at        date,
  deadline         date,
  deadline_outcome text not null default 'closed_on_deadline'
    check (deadline_outcome in
      ('closed_on_deadline', 'extended', 'removed_early',
       'left_open_past_deadline')),
  recorded_at      timestamptz not null default now()
);

create index if not exists employer_history_slug_idx
  on public.employer_listing_history (employer_slug, recorded_at desc);
create unique index if not exists employer_history_job_slug_key
  on public.employer_listing_history (job_slug)
  where job_slug is not null;

alter table public.employer_listing_history enable row level security;

drop policy if exists employer_history_select_public
  on public.employer_listing_history;
create policy employer_history_select_public
  on public.employer_listing_history
  for select to anon, authenticated
  using (true);

drop policy if exists employer_history_write_staff
  on public.employer_listing_history;
create policy employer_history_write_staff
  on public.employer_listing_history
  for all to authenticated
  using (private.is_staff())
  with check (private.is_staff());

grant select on public.employer_listing_history to anon, authenticated;
grant insert, update, delete on public.employer_listing_history to authenticated;

-- Backfill: one employer record per distinct company on a published job.
-- Slug matches the public profile slug the site derives from the company
-- name. Website/sector are NOT guessed from aggregator source domains;
-- Admin fills them from the official site in the Employers tab.
insert into public.employers (name, slug, verification_status, verified_at)
select
  min(btrim(j.company)),
  trim(both '-' from regexp_replace(lower(btrim(j.company)), '[^a-z0-9]+', '-', 'g')),
  case when bool_or(j.verified_employer) then 'verified'::public.employer_verification_status
       else 'pending'::public.employer_verification_status end,
  max(j.verified_at)::timestamptz
from public.jobs j
where j.status = 'published'
  and trim(both '-' from regexp_replace(lower(btrim(j.company)), '[^a-z0-9]+', '-', 'g')) <> ''
group by trim(both '-' from regexp_replace(lower(btrim(j.company)), '[^a-z0-9]+', '-', 'g'))
on conflict (slug) do nothing;

-- Link published jobs that are not linked yet to their employer record.
update public.jobs j
set employer_id = e.id
from public.employers e
where j.employer_id is null
  and j.status = 'published'
  and e.slug = trim(both '-' from regexp_replace(lower(btrim(j.company)), '[^a-z0-9]+', '-', 'g'));

-- Record history for published jobs already past deadline, so their
-- pay/deadline outcome survives when the rows are deleted.
insert into public.employer_listing_history
  (employer_id, employer_slug, company, job_slug, title, salary_display,
   pay_stated, posted_at, deadline, deadline_outcome)
select
  j.employer_id,
  trim(both '-' from regexp_replace(lower(btrim(j.company)), '[^a-z0-9]+', '-', 'g')),
  j.company, j.slug, j.title, j.salary_display,
  coalesce(j.salary_display, '') !~* 'salary not stated|pay not stated',
  j.posted_at, j.deadline, 'closed_on_deadline'
from public.jobs j
where j.status in ('published', 'expired')
  and j.deadline is not null
  and j.deadline < current_date
on conflict (job_slug) where job_slug is not null do nothing;

-- Publish gate in the database, matching the Admin form rule: a job cannot
-- move to approved/published without an employer record, official source
-- URL, checked date and verification note, and never while its employer is
-- under recheck or scam warning. Existing published rows are untouched
-- until someone edits them.
create or replace function public.guard_job_publish_gate()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_status text;
begin
  if new.status in ('approved', 'published')
     and (tg_op = 'INSERT' or old.status is distinct from new.status
          or old.employer_id is distinct from new.employer_id) then
    if new.employer_id is null then
      raise exception 'Publish gate: link an employer record before approving or publishing.';
    end if;
    if coalesce(btrim(new.source_url), '') = '' then
      raise exception 'Publish gate: official source URL is required before approving or publishing.';
    end if;
    if new.verified_at is null then
      raise exception 'Publish gate: source checked date is required before approving or publishing.';
    end if;
    if coalesce(btrim(new.verification_note), '') = '' then
      raise exception 'Publish gate: verification note is required before approving or publishing.';
    end if;
    select profile_status into v_status
    from public.employers where id = new.employer_id;
    if v_status in ('recheck', 'scam_warning') then
      raise exception 'Publish gate: this employer is under recheck or scam warning.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_job_publish_gate on public.jobs;
create trigger trg_guard_job_publish_gate
  before insert or update on public.jobs
  for each row execute function public.guard_job_publish_gate();

commit;

-- Verification: expect unlinked_published = 0 and employer_profiles > 0.
select 'Employer profiles ready' as status,
  (select count(*) from public.employers) as employer_profiles,
  (select count(*) from public.jobs
    where status = 'published' and employer_id is null) as unlinked_published,
  (select count(*) from public.employer_listing_history) as history_rows;
