-- WorkNaija Daily trust wording and apply-route fix, 29 Dec 2026.
-- Run ONCE in Supabase SQL Editor for project pmngtaxnwfuchesuvbzh.
-- Adds apply-route fields, Experienced junior level, and backfills the
-- route for existing listings from facts already recorded (apply URL,
-- source URL, direct employer email in the description). Safe to re-run;
-- Admin edits are not overwritten.

begin;

alter table public.jobs
  add column if not exists apply_route_type text
    check (apply_route_type is null or apply_route_type in
      ('employer_email', 'employer_site', 'official_portal',
       'third_party_listing', 'none_found')),
  add column if not exists apply_email text
    check (apply_email is null or apply_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  add column if not exists apply_subject text
    check (apply_subject is null or char_length(apply_subject) <= 180),
  add column if not exists found_on_url text
    check (found_on_url is null or found_on_url ~ '^https?://[^[:space:]]+$'),
  add column if not exists content_basis text
    check (content_basis is null or content_basis in
      ('employer_wording', 'worknaija_summary', 'mixed')),
  add column if not exists experience_min_years integer
    check (experience_min_years is null or experience_min_years between 0 and 60),
  add column if not exists experience_max_years integer
    check (experience_max_years is null or experience_max_years between 0 and 60),
  add column if not exists employer_website_confirmed boolean not null default false,
  add column if not exists identity_confirmed boolean not null default false;

-- Experienced junior (2 years) as its own level.
alter table public.jobs drop constraint if exists jobs_experience_level_check;
alter table public.jobs
  add constraint jobs_experience_level_check
  check (experience_level is null or experience_level in
    ('entry', 'experienced-junior', 'mid', 'senior'));

create index if not exists jobs_apply_route_idx
  on public.jobs (status, apply_route_type);

-- Backfill: found-on board URL where the source or apply URL is a board.
update public.jobs
set found_on_url = coalesce(
  case when source_url ~* '(myjobmag\.com|hotnigerianjobs\.com|jobzilla\.ng|linkedin\.com|hembarecruiter\.com|myngojobs\.com|entrylevel\.ng|jobberman\.com|indeed\.com)'
       then source_url end,
  case when apply_url ~* '(myjobmag\.com|hotnigerianjobs\.com|jobzilla\.ng|linkedin\.com|hembarecruiter\.com|myngojobs\.com|entrylevel\.ng|jobberman\.com|indeed\.com)'
       then apply_url end)
where found_on_url is null;

-- Backfill: direct employer email already recorded in the description.
update public.jobs
set apply_email = (regexp_match(description,
      '([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})'))[1]
where apply_email is null
  and description ~ '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
  and (regexp_match(description,
      '([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})'))[1]
      !~* '(worknaija|adeyemildpp|example\.)';

update public.jobs
set apply_email = split_part(split_part(apply_url, ':', 2), '?', 1)
where apply_email is null and apply_url like 'mailto:%';

-- Backfill: route type from the actual destination. Email outranks board.
update public.jobs
set apply_route_type = case
  when apply_email is not null
       and (apply_url like 'mailto:%'
            or apply_url ~* '(myjobmag\.com|hotnigerianjobs\.com|jobzilla\.ng|linkedin\.com|hembarecruiter\.com|myngojobs\.com|entrylevel\.ng|jobberman\.com|indeed\.com)'
            or apply_url is null or apply_url = '')
    then 'employer_email'
  when apply_url is null or apply_url = '' then 'none_found'
  when apply_url ~* '(myjobmag\.com|hotnigerianjobs\.com|jobzilla\.ng|linkedin\.com|hembarecruiter\.com|myngojobs\.com|entrylevel\.ng|jobberman\.com|indeed\.com|glassdoor\.com|ngcareers\.com|reliefweb\.int)'
    then 'third_party_listing'
  when apply_url ~* '(workable\.com|greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|bamboohr\.com|zohorecruit\.com|recruitee\.com|breezy\.hr|workdayjobs\.com|avature\.net|flair\.hr|applytojob\.com|simplicant\.com|pageuppeople\.com|icims\.com|jobvite\.com|teamtailor\.com|\.gov(\.ng)?/|\.mil\.ng/|\.nhs\.uk/)'
    then 'official_portal'
  else 'employer_site'
end
where apply_route_type is null;

-- Backfill: source type for board hosts not recognised before.
update public.jobs
set source_type = 'job_board'
where source_type is null
  and coalesce(source_url, apply_url) ~*
    '(hembarecruiter\.com|myngojobs\.com|entrylevel\.ng)';

-- Backfill: Experienced junior where Entry was stored but the advert
-- states a 2-year minimum in the experience field.
update public.jobs
set experience_level = 'experienced-junior'
where experience_level = 'entry'
  and experience ~* '(^|[^0-9])2\s*(to|-|years|yrs)'
  and experience !~* '(^|[^0-9])[01]\s*(to|-)\s*[0-9]';

commit;

select 'Trust apply route ready' as status,
  (select count(*) from public.jobs where status = 'published') as published_jobs,
  (select count(*) from public.jobs
    where status = 'published' and apply_route_type = 'employer_email') as email_route,
  (select count(*) from public.jobs
    where status = 'published' and apply_route_type = 'third_party_listing') as third_party_route,
  (select count(*) from public.jobs
    where status = 'published' and apply_route_type = 'official_portal') as portal_route,
  (select count(*) from public.jobs
    where status = 'published' and apply_route_type = 'employer_site') as employer_site_route,
  (select count(*) from public.jobs
    where status = 'published' and experience_level = 'experienced-junior') as experienced_junior;
