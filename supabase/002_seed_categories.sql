-- ============================================================================
-- WorkNaija Daily -- 002_seed_categories.sql
-- The 23 profession categories, exactly as named/described in assets/data.js
-- (WORKNAIJA_CATEGORIES). Job seeding in 003 looks categories up by NAME, so
-- do not rename a category here without updating assets/data.js and
-- regenerating 003 (scripts/generate-seed-jobs.mjs).
--
-- Run AFTER 001_schema.sql and BEFORE 003_seed_real_jobs.sql.
-- Safe to re-run: existing slugs are updated in place and re-activated.
-- ============================================================================

begin;

insert into public.categories (name, slug, description, sort_order, is_active)
values
  ('Medicine Healthcare Nursing Pharmacy', 'medicine-healthcare',
   'Doctors, nurses, pharmacists, lab and hospital roles', 1, true),
  ('Law Legal', 'law-legal',
   'Lawyers, legal officers, compliance and paralegal', 2, true),
  ('Engineering Construction', 'engineering-construction',
   'Civil, electrical, mechanical, site and project roles', 3, true),
  ('Finance Accounting Banking', 'finance-accounting-banking',
   'Accountants, bankers, auditors, finance and insurance', 4, true),
  ('Tech Software Data AI', 'tech-software-data-ai',
   'Software, data, product, support and AI roles', 5, true),
  ('Education', 'education',
   'Teachers, lecturers, admissions and EdTech', 6, true),
  ('Government Public Service', 'government-public-service',
   'Federal, state, agency and public sector', 7, true),
  ('NGO Development', 'ngo-development',
   'Programme, M&E, grants and humanitarian', 8, true),
  ('Creative Media Design', 'creative-media-design',
   'Content, video, design, social and brand', 9, true),
  ('Sales Marketing', 'sales-marketing',
   'Sales, BD, growth and marketing', 10, true),
  ('HR Admin', 'hr-admin',
   'Human resources, admin and executive support', 11, true),
  ('Logistics Procurement Supply Chain', 'logistics-procurement',
   'Fleet, warehouse, procurement and supply', 12, true),
  ('Hospitality Tourism', 'hospitality-tourism',
   'Hotels, restaurants, travel and events', 13, true),
  ('Agriculture', 'agriculture',
   'Farm, agro processing and extension', 14, true),
  ('Energy Oil Gas', 'energy-oil-gas',
   'Oil, gas, power and renewables', 15, true),
  ('Real Estate', 'real-estate',
   'Property, facilities and construction sales', 16, true),
  ('Customer Service', 'customer-service',
   'Support, success and call centre', 17, true),
  ('Operations', 'operations',
   'Operations, project and business management', 18, true),
  ('Remote Worldwide', 'remote-worldwide',
   'Remote jobs open to Nigeria and worldwide', 19, true),
  ('Relocation Sponsorship', 'relocation-sponsorship',
   'Visa sponsorship and relocation roles', 20, true),
  ('Internships Graduate Trainee', 'internships-graduate-trainee',
   'NYSC, graduate trainee and internships', 21, true),
  ('Freelance Contract', 'freelance-contract',
   'Contract, gig and consulting', 22, true),
  ('Executive Leadership', 'executive-leadership',
   'Manager, head, director and C level', 23, true)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      sort_order = excluded.sort_order,
      is_active = true;

-- Fail loudly if the count is not exactly 23 (e.g. 001 was not run, or a
-- category name was edited inconsistently).
do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.categories where is_active;
  if v_count <> 23 then
    raise exception 'Expected 23 active categories, found %', v_count;
  end if;
end $$;

commit;

-- Next: run supabase/003_seed_real_jobs.sql
