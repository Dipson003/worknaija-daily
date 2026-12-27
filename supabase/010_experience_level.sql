-- WorkNaija Daily experience levels, 27 Dec 2026.
-- Entry = 0 to 2 years, Mid level = about 3 to 4 years,
-- Senior = 5 years or more, or senior/lead/head responsibility.
-- Stored Admin classification wins in the site code. This migration adds
-- the column and backfills the 57 jobs published on 27 Dec 2026
-- (Entry 20, Mid level 18, Senior 19).
-- Safe to re-run: explicit rows below are the audited classification.

begin;

alter table public.jobs
  add column if not exists experience_level text
  check (experience_level is null or experience_level in ('entry', 'mid', 'senior'));

with audited(title, company, experience_level) as (
  values
  ('Nutrition Specialist (Diets and Practices), NO-3', 'UNICEF Nigeria', 'senior'),
  ('Postdoctoral Scientist, Feed and Forage Technologies', 'International Livestock Research Institute (ILRI)', 'mid'),
  ('Senior Product Manager', 'GiveDirectly', 'senior'),
  ('Senior Developer (Interweave)', 'Humber Teaching NHS Foundation Trust', 'senior'),
  ('Organic Growth Manager', 'Renmoney', 'senior'),
  ('Education Officer II (GL 08)', 'Kaduna State Universal Basic Education Board (KadSUBEB)', 'entry'),
  ('Supply Chain Officer (NOB)', 'World Food Programme', 'mid'),
  ('Coordinator, Research Learning and Evaluation', 'TaRL Africa', 'senior'),
  ('2027 Management Trainee Programme', 'Chemical and Allied Products Plc (CAP Plc)', 'entry'),
  ('ICT and Digital Technology Staff, ZITDA', 'Zamfara State Government', 'mid'),
  ('Enhanced Problem-Solving Engineer', 'Renaissance Africa Energy Company Limited', 'senior'),
  ('Administrative Assistant, ESGBV', 'International IDEA', 'mid'),
  ('Research Associate', 'Precision Development (PxD)', 'mid'),
  ('Junior Legal and Compliance Officer', 'Tetra Maritime', 'entry'),
  ('Staff, ITTS Transfer Pricing', 'EY', 'entry'),
  ('Field Sales Officer', 'FairMoney', 'entry'),
  ('Construction Works Superintendent', 'Alaro City', 'senior'),
  ('Head of Utilities', 'Alaro City', 'senior'),
  ('Brand Designer', 'Apex Network', 'mid'),
  ('Procurement Officer', 'Alaro City', 'senior'),
  ('Finance Coordinator', 'Médecins du Monde', 'mid'),
  ('Associate, Global Admin', 'Tetra Maritime', 'senior'),
  ('Community Associate, Lagos', 'ALX Africa', 'mid'),
  ('Senior DevSecOps Engineer', 'Helium Health', 'senior'),
  ('Senior BI Data Analyst', 'Cellulant', 'senior'),
  ('EBC Executive, Sheraton Lagos Hotel', 'Sheraton Lagos Hotel, Marriott International', 'entry'),
  ('Head of Compliance and MLRO, Nigeria', 'OKX', 'senior'),
  ('Real Estate Sales Advisor', 'Alaro City', 'senior'),
  ('Customer Service Advisor', 'DHL', 'entry'),
  ('POS Field Support Officer', 'Renmoney', 'entry'),
  ('Relationship Manager, Business Banking', 'FairMoney', 'senior'),
  ('Teaching Intern, OgunTEACh', 'Ogun State Government', 'entry'),
  ('Resident Internal Control Officer, Ibadan', 'Moniepoint', 'mid'),
  ('Autonomous Maintenance Capability Coach', 'British American Tobacco Nigeria', 'mid'),
  ('Internal Control Senior, Industrial', 'HBM Nigeria Plc', 'senior'),
  ('Programme Manager', 'REFA, Rethinking Economic Futures for Africa', 'mid'),
  ('Graphic Designer and Visual Content Creator', 'BusinessCabal', 'mid'),
  ('Pharmacist', 'David Umahi Federal University Teaching Hospital (DUFUTH)', 'mid'),
  ('Legal Officer II', 'Nnamdi Azikiwe University (UNIZIK)', 'entry'),
  ('Data Engineer', 'QED.ai', 'mid'),
  ('Administrative Officer II', 'Federal University Oye-Ekiti (FUOYE)', 'entry'),
  ('Talent Manager', 'Dangote Cement Plc', 'senior'),
  ('Farm Manager', 'Animal Care Services Konsult Nigeria Limited', 'mid'),
  ('Generator Operator', 'Mikano International Limited', 'entry'),
  ('Commercial Manager', 'Hilton', 'senior'),
  ('Process Lead (Non-Mgmt)', 'British American Tobacco Nigeria', 'entry'),
  ('Senior Software Engineer (Backend)', 'Canonical', 'senior'),
  ('Bedroom Steward', 'Eko Hotels & Suites', 'entry'),
  ('Sales Representative / Cleaner', 'LEAM Consulting Limited', 'entry'),
  ('Security Guard', 'Dangote Industries Limited', 'entry'),
  ('Security Guard Officer', 'Open Hospital Limited', 'entry'),
  ('Cleaner Pool', 'MSF Holland (Médecins Sans Frontières)', 'entry'),
  ('Customer Service Representative', 'Ascentech Services Limited', 'mid'),
  ('HR Intern', 'Arla Foods Nigeria', 'entry'),
  ('Associate Primary Teacher', 'Millie''s British International School', 'mid'),
  ('Supply Officer', 'Action Against Hunger (ACF Nigeria)', 'entry'),
  ('Sales Personnel', 'Tizeti Network Limited', 'mid')
)
update public.jobs j
set experience_level = a.experience_level
from audited a
where lower(btrim(j.title)) = lower(btrim(a.title))
  and lower(btrim(j.company)) = lower(btrim(a.company));

-- Any other existing row gets a conservative fallback from stated wording.
-- Admin must review it before approval or publishing; the form now requires
-- Entry, Mid level or Senior for every save.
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

-- Verification: published counts by level, plus any published row still
-- missing a level (expected 0 missing).
select experience_level, count(*) as published_jobs
from public.jobs
where status = 'published'
group by experience_level
order by experience_level;
