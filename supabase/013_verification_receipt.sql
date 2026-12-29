-- WorkNaija Daily verification receipt, 29 Dec 2026.
-- Run ONCE in Supabase SQL Editor for project pmngtaxnwfuchesuvbzh.
-- Adds source type, domain mismatch reason and fee position to jobs,
-- backfills only facts already present in source URL or verification note,
-- and extends the publish gate. Safe to re-run; Admin edits are not overwritten.

begin;

alter table public.jobs
  add column if not exists source_type text
    check (source_type is null or source_type in
      ('employer_careers', 'employer_website', 'government_portal',
       'job_board', 'direct_employer_message')),
  add column if not exists domain_mismatch_reason text
    check (domain_mismatch_reason is null
           or char_length(domain_mismatch_reason) <= 1000),
  add column if not exists fee_position text
    check (fee_position is null or fee_position in
      ('none_requested', 'not_checked', 'requested_held'));

create index if not exists jobs_receipt_gate_idx
  on public.jobs (status, source_type, fee_position);

create or replace function public.receipt_host(value text)
returns text
language sql
immutable
as $$
  select lower(regexp_replace(
    split_part(regexp_replace(coalesce(value, ''), '^https?://', '', 'i'), '/', 1),
    '^www\.', '', 'i'));
$$;

create or replace function public.receipt_root_domain(host text)
returns text
language plpgsql
immutable
as $$
declare
  parts text[] := string_to_array(lower(coalesce(host, '')), '.');
begin
  if coalesce(array_length(parts, 1), 0) <= 2 then
    return coalesce(host, '');
  end if;
  if length(parts[array_length(parts, 1)]) = 2
     and parts[array_length(parts, 1) - 1] in ('co', 'com', 'org', 'net', 'gov', 'ac', 'edu') then
    return array_to_string(parts[array_length(parts, 1) - 2:array_length(parts, 1)], '.');
  end if;
  return array_to_string(parts[array_length(parts, 1) - 1:array_length(parts, 1)], '.');
end;
$$;

-- Backfill fee position only where the existing verification note already
-- says no fee/BVN/OTP was requested. Everything else stays null for Admin.
update public.jobs
set fee_position = 'none_requested'
where fee_position is null
  and lower(coalesce(verification_note, '')) ~
      '(no fee[^.]{0,80}(bvn|otp)|(fee|bvn|otp)[^.]{0,80}none requested|never pay)';

-- Backfill source type from unambiguous source domains or an official-domain
-- match. Unknown sources stay null rather than inventing a type.
update public.jobs j
set source_type = case
  when public.receipt_host(j.source_url) ~ '(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$'
    then 'government_portal'
  when public.receipt_root_domain(public.receipt_host(j.source_url)) in (
      'myjobmag.com', 'hotnigerianjobs.com', 'jobzilla.ng', 'linkedin.com',
      'indeed.com', 'glassdoor.com', 'jobberman.com', 'careers24.com',
      'ngcareers.com', 'findajobinafrica.com', 'reliefweb.int', 'unjobs.org',
      'devex.com', 'idealist.org')
    then 'job_board'
  when public.receipt_root_domain(public.receipt_host(j.source_url)) in (
      'workable.com', 'greenhouse.io', 'lever.co', 'ashbyhq.com',
      'smartrecruiters.com', 'bamboohr.com', 'zohorecruit.com',
      'recruitee.com', 'breezy.hr', 'workdayjobs.com')
    then 'employer_careers'
  when exists (
      select 1 from public.employers e
      where e.id = j.employer_id
        and public.receipt_root_domain(public.receipt_host(j.source_url)) in (
          public.receipt_root_domain(public.receipt_host(e.website)),
          public.receipt_root_domain(public.receipt_host(e.careers_url))))
    then case when lower(coalesce(j.source_url, '')) ~
          '(career|vacanc|recruit|jobs?(/|$))'
          then 'employer_careers' else 'employer_website' end
  else null
end
where j.source_type is null
  and coalesce(btrim(j.source_url), '') <> '';

create or replace function public.guard_job_publish_gate()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_status text;
  v_website text;
  v_careers_url text;
  v_source_root text;
begin
  if new.status in ('approved', 'published')
     and (tg_op = 'INSERT' or old.status is distinct from new.status
          or old.employer_id is distinct from new.employer_id
          or old.source_url is distinct from new.source_url
          or old.source_type is distinct from new.source_type
          or old.fee_position is distinct from new.fee_position
          or old.domain_mismatch_reason is distinct from new.domain_mismatch_reason) then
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
    if coalesce(btrim(new.source_type), '') = '' then
      raise exception 'Publish gate: source type is required before approving or publishing.';
    end if;
    if coalesce(btrim(new.fee_position), '') = '' then
      raise exception 'Publish gate: fee, BVN and OTP position is required before approving or publishing.';
    end if;
    if new.fee_position = 'requested_held' then
      raise exception 'Publish gate: this listing is held because a fee, BVN, OTP or bank detail request was recorded.';
    end if;
    select profile_status, website, careers_url
      into v_status, v_website, v_careers_url
    from public.employers where id = new.employer_id;
    if v_status in ('recheck', 'scam_warning') then
      raise exception 'Publish gate: this employer is under recheck or scam warning.';
    end if;
    v_source_root := public.receipt_root_domain(public.receipt_host(new.source_url));
    if (coalesce(btrim(v_website), '') <> '' or coalesce(btrim(v_careers_url), '') <> '')
       and v_source_root not in (
         public.receipt_root_domain(public.receipt_host(v_website)),
         public.receipt_root_domain(public.receipt_host(v_careers_url)))
       and coalesce(btrim(new.domain_mismatch_reason), '') = '' then
      raise exception 'Publish gate: add a written reason for the source domain mismatch before approving or publishing.';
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

select 'Verification receipt ready' as status,
  (select count(*) from public.jobs where status = 'published') as published_jobs,
  (select count(*) from public.jobs
    where status = 'published' and source_type is not null) as published_with_source_type,
  (select count(*) from public.jobs
    where status = 'published' and fee_position is not null) as published_with_fee_position;
