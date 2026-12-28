-- WorkNaija Daily experience level persistence repair, 28 Dec 2026.
-- Run once in Supabase after 010_experience_level.sql.
--
-- Root cause: 010 had not been run, so jobs.experience_level did not exist.
-- Admin's generic write helper stripped the unknown column and reported
-- success, leaving the public classifier to derive Entry level for the
-- Macarios Logistics Manager (1 to 3 years) instead of the Admin-selected
-- Mid level. The Admin code now refuses that silent strip and verifies the
-- returned row; this migration creates/backfills the column and records the
-- owner-approved Macarios classification.
--
-- Safe to re-run: the column creation and null backfill are idempotent.
-- The Macarios update is the explicit owner-approved classification for
-- that listing; change it in Admin afterwards if the role is reclassified
-- (do not re-run this file after such a change).

begin;

alter table public.jobs
  add column if not exists experience_level text
  check (experience_level is null or experience_level in ('entry', 'mid', 'senior'));

-- Owner-approved: Logistics Manager, Macarios Group Limited, Ibadan is
-- Mid level. Employer experience wording stays honest at 1 to 3 years.
update public.jobs
set experience_level = 'mid',
    experience = coalesce(nullif(btrim(experience), ''), '1 to 3 years')
where slug = 'logistics-manager-macarios-group-limited-x2j574'
   or (lower(btrim(title)) = 'logistics manager'
       and lower(btrim(company)) like 'macarios group%');

-- Any other row still missing a level gets the conservative wording
-- fallback once. Stored Admin choices are never overwritten here.
update public.jobs
set experience_level = case
  when lower(title || ' ' || coalesce(experience, '')) ~ '(senior|head of|director|chief|superintendent|mid-senior|senior-level)'
    then 'senior'
  when coalesce(experience, '') ~ '(^|[^0-9])([5-9]|[0-9]{2,})\s*(\+|years?|yrs?)'
    then 'senior'
  when coalesce(experience, '') ~ '(^|[^0-9])[34]\s*(\+|years?|yrs?)'
    then 'mid'
  when lower(title) ~ '(intern|trainee|junior|assistant|cleaner|steward|security guard|officer ii)'
    then 'entry'
  when coalesce(experience, '') ~ '(^|[^0-9])[0-2]\s*(\+|years?|yrs?)'
    then 'entry'
  else 'mid'
end
where experience_level is null;

create index if not exists jobs_experience_level_idx
  on public.jobs (experience_level)
  where status = 'published';

commit;

-- Verification 1: Macarios must return experience_level = 'mid' and
-- experience = '1 to 3 years'.
select slug, title, company, experience, experience_level, status
from public.jobs
where slug = 'logistics-manager-macarios-group-limited-x2j574'
   or (lower(btrim(title)) = 'logistics manager'
       and lower(btrim(company)) like 'macarios group%');

-- Verification 2: published counts by stored level; missing_level must be 0.
select experience_level, count(*) as published_jobs
from public.jobs
where status = 'published'
group by experience_level
order by experience_level;

select count(*) as missing_level
from public.jobs
where status = 'published'
  and experience_level is null;
