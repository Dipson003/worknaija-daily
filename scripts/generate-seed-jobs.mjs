#!/usr/bin/env node
/**
 * Generate supabase/003_seed_real_jobs.sql from assets/data.js.
 *
 * assets/data.js is the current source of truth for live listings (37 real,
 * verified jobs checked 25-26 Dec 2026). This script reads it in a VM sandbox,
 * validates every listing, and emits deterministic, idempotent seed SQL:
 * verified employers first, then published jobs joined to categories by name.
 *
 * Usage:
 *   node scripts/generate-seed-jobs.mjs           write the SQL file
 *   node scripts/generate-seed-jobs.mjs --check   fail if the file is stale
 *   node scripts/generate-seed-jobs.mjs --stdout  print SQL, write nothing
 *
 * Only jobs with verifiedEmployer === true are seeded as published. Anything
 * unverified is excluded with a warning so a draft can never slip into the
 * production seed. Salary display text is preserved exactly as stated; the
 * structured salary_min stays null unless data.js carries a numeric monthly
 * NGN salary (salary > 0), so no pay figure is ever invented.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = join(repoRoot, 'assets', 'data.js');
const outPath = join(repoRoot, 'supabase', '003_seed_real_jobs.sql');
const mode = process.argv.includes('--check')
  ? 'check'
  : process.argv.includes('--stdout')
    ? 'stdout'
    : 'write';

function fail(message) {
  console.error(`generate-seed-jobs: ${message}`);
  process.exit(1);
}

// --- Load assets/data.js exactly as the browser does (window globals). ------
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(dataPath, 'utf8'), sandbox, {
  filename: 'assets/data.js',
  timeout: 5000,
});
const updated = sandbox.window.WORKNAIJA_UPDATED;
const categories = sandbox.window.WORKNAIJA_CATEGORIES;
const allJobs = sandbox.window.WORKNAIJA_JOBS;
if (!Array.isArray(categories) || !Array.isArray(allJobs)) {
  fail('assets/data.js did not define WORKNAIJA_CATEGORIES / WORKNAIJA_JOBS arrays');
}
const categoryNames = new Set(categories.map((c) => c.name));

// --- Validation -------------------------------------------------------------
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function isRealDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function requireString(job, field, { min = 1 } = {}) {
  const v = job[field];
  if (typeof v !== 'string' || v.trim().length < min) {
    fail(`job ${job.id ?? '?'}: "${field}" must be a string of at least ${min} chars`);
  }
  if (v.includes('\0')) fail(`job ${job.id}: "${field}" contains a NUL byte`);
  return v;
}

function stringArray(job, field) {
  const v = job[field] ?? [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || x.includes('\0'))) {
    fail(`job ${job.id}: "${field}" must be an array of strings`);
  }
  return v;
}

const jobs = [];
const seenIds = new Set();
const seenSlugs = new Set();
const seenApplyUrls = new Set();
for (const job of [...allJobs].sort((a, b) => a.id - b.id)) {
  if (job.verifiedEmployer !== true) {
    console.error(
      `generate-seed-jobs: WARNING excluding unverified job ${job.id} ` +
        `("${job.title}" at ${job.company}) from the published seed`,
    );
    continue;
  }
  if (!Number.isInteger(job.id) || job.id <= 0) fail(`job id must be a positive integer: ${job.id}`);
  if (seenIds.has(job.id)) fail(`duplicate job id ${job.id}`);
  seenIds.add(job.id);

  requireString(job, 'title', { min: 3 });
  requireString(job, 'company', { min: 2 });
  requireString(job, 'location', { min: 2 });
  requireString(job, 'category');
  requireString(job, 'summary');
  requireString(job, 'description', { min: 20 });
  requireString(job, 'salaryDisplay');
  requireString(job, 'applyUrl');
  requireString(job, 'sourceUrl');
  requireString(job, 'slug');
  requireString(job, 'verificationNote');
  if (!categoryNames.has(job.category)) {
    fail(`job ${job.id}: category "${job.category}" is not in WORKNAIJA_CATEGORIES ` +
      '(update assets/data.js and supabase/002_seed_categories.sql together)');
  }
  if (!SLUG_RE.test(job.slug) || job.slug.length > 220) {
    fail(`job ${job.id}: slug "${job.slug}" is not a valid slug`);
  }
  if (seenSlugs.has(job.slug)) fail(`duplicate job slug "${job.slug}"`);
  seenSlugs.add(job.slug);
  for (const field of ['applyUrl', 'sourceUrl']) {
    let url;
    try { url = new URL(job[field]); } catch { fail(`job ${job.id}: ${field} is not a URL`); }
    if (url.protocol !== 'https:') fail(`job ${job.id}: ${field} must be https`);
  }
  if (seenApplyUrls.has(job.applyUrl)) fail(`duplicate applyUrl ${job.applyUrl}`);
  seenApplyUrls.add(job.applyUrl);
  if (job.posted != null && !isRealDate(job.posted)) fail(`job ${job.id}: posted is not a date`);
  if (job.deadline != null && !isRealDate(job.deadline)) fail(`job ${job.id}: deadline is not a date`);
  if (job.posted && job.deadline && job.deadline < job.posted) {
    fail(`job ${job.id}: deadline ${job.deadline} is before posted ${job.posted}`);
  }
  if (!isRealDate(job.verifiedDate)) fail(`job ${job.id}: verifiedDate is required`);
  if (typeof job.salary !== 'number' || job.salary < 0) {
    fail(`job ${job.id}: salary must be a non-negative number`);
  }
  for (const field of ['responsibilities', 'requirements', 'qualifications', 'benefits', 'howToApply']) {
    stringArray(job, field);
  }
  jobs.push(job);
}
if (jobs.length === 0) fail('no verified jobs to seed');

// --- SQL literal helpers ------------------------------------------------------
const sqlString = (v) =>
  v === null || v === undefined ? 'null' : `'${String(v).replaceAll("'", "''")}'`;
const sqlJson = (v) => `${sqlString(JSON.stringify(v ?? []))}::jsonb`;
const sqlBool = (v) => (v ? 'true' : 'false');
const sqlDate = (v) => (v ? `${sqlString(v)}::date` : 'null');

function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

function salaryCurrency(job) {
  // Only claim a currency the advert itself shows. "Salary not stated" and
  // "990 monthly gross, currency not stated" stay null; salary_display is
  // the authoritative text either way.
  if (job.salary > 0) return 'NGN'; // data.js numeric salary is monthly NGN
  if (job.salaryDisplay.includes('£')) return 'GBP';
  if (job.salaryDisplay.includes('€')) return 'EUR';
  if (job.salaryDisplay.includes('₦')) return 'NGN';
  if (job.salaryDisplay.includes('$')) return 'USD';
  return null;
}

// Distinct verified employers, in first-appearance order.
const employers = new Map();
for (const job of jobs) {
  const slug = slugify(job.company);
  if (!slug) fail(`job ${job.id}: cannot slugify company "${job.company}"`);
  const existing = employers.get(slug);
  if (existing && existing.name !== job.company) {
    fail(`employer slug collision: "${existing.name}" vs "${job.company}" (${slug})`);
  }
  if (!existing) {
    employers.set(slug, { name: job.company, slug, verifiedDate: job.verifiedDate });
  } else if (job.verifiedDate > existing.verifiedDate) {
    existing.verifiedDate = job.verifiedDate;
  }
}

const featuredCount = jobs.filter((j) => j.featured).length;
const categoriesUsed = new Set(jobs.map((j) => j.category)).size;

const employerValues = [...employers.values()]
  .map((e) =>
    `  (${sqlString(e.name)}, ${sqlString(e.slug)}, 'verified', ` +
    `${sqlString(`${e.verifiedDate}T09:00:00+01:00`)}::timestamptz)`)
  .join(',\n');

const jobColumns = [
  'legacy_id', 'slug', 'category_name', 'employer_slug', 'title', 'company',
  'location', 'work_type', 'work_mode', 'employment_type', 'salary_min',
  'salary_currency', 'salary_period', 'salary_display', 'summary',
  'description', 'responsibilities', 'requirements', 'qualifications',
  'benefits', 'how_to_apply', 'experience', 'education', 'licence_gate',
  'apply_url', 'source_url', 'verification_note', 'verified_at',
  'posted_at', 'deadline', 'featured',
];

const jobValues = jobs
  .map((job) => {
    const cells = [
      `${job.id}::integer`,
      sqlString(job.slug),
      sqlString(job.category),
      sqlString(slugify(job.company)),
      sqlString(job.title),
      sqlString(job.company),
      sqlString(job.location),
      sqlString(job.type || null),
      sqlString(job.workMode || null),
      sqlString(job.employmentType || job.type || null),
      job.salary > 0 ? `${Math.round(job.salary)}::bigint` : 'null::bigint',
      sqlString(salaryCurrency(job)),
      sqlString(job.salary > 0 ? 'month' : null),
      sqlString(job.salaryDisplay),
      sqlString(job.summary),
      sqlString(job.description),
      sqlJson(job.responsibilities),
      sqlJson(job.requirements),
      sqlJson(job.qualifications),
      sqlJson(job.benefits),
      sqlJson(job.howToApply),
      sqlString(job.experience || null),
      sqlString(job.education || null),
      sqlString(job.licence || null),
      sqlString(job.applyUrl),
      sqlString(job.sourceUrl),
      sqlString(job.verificationNote),
      sqlDate(job.verifiedDate),
      sqlDate(job.posted),
      sqlDate(job.deadline),
      sqlBool(job.featured),
    ];
    return `  (${cells.join(', ')})`;
  })
  .join(',\n');

const legacyIds = jobs.map((j) => j.id).join(', ');

const sql = `-- ============================================================================
-- WorkNaija Daily -- 003_seed_real_jobs.sql
-- GENERATED by scripts/generate-seed-jobs.mjs from assets/data.js.
-- DO NOT EDIT BY HAND. Edit assets/data.js, then regenerate:
--   node scripts/generate-seed-jobs.mjs
--
-- Source: ${jobs.length} verified jobs (${featuredCount} featured) across ${categoriesUsed} of
-- ${categories.length} categories, from ${employers.size} employers. Listings checked
-- ${updated ?? 'unknown date'} on official employer careers pages / trusted ATS.
-- Salary, deadline and licence are exactly as stated by each employer;
-- salary_display preserves that wording and no pay figure is invented.
--
-- Run AFTER 001_schema.sql and 002_seed_categories.sql, BEFORE
-- 004_owner_bootstrap.sql.
--
-- Idempotent by slug with ON CONFLICT DO NOTHING: re-running never
-- republishes a job the owner has since expired/rejected, and never
-- overwrites editorial edits made in the database. The flip side: to
-- refresh a seeded listing from data.js, edit it in the admin/database
-- (or delete that one row and re-run this file).
-- Jobs whose deadline has passed are seeded as published but are hidden
-- from the public by RLS until the owner expires them.
-- ============================================================================

begin;

-- Verified employers for the seeded listings (public fields only).
insert into public.employers (name, slug, verification_status, verified_at)
values
${employerValues}
on conflict (slug) do nothing;

-- Published jobs. Category is looked up by exact name from
-- 002_seed_categories.sql; employer by slug. approved_by stays null because
-- the owner account is bootstrapped afterwards in 004 -- submission_source
-- 'seed' records where these rows came from.
insert into public.jobs (
  legacy_id, slug, category_id, employer_id, title, company, location,
  work_type, work_mode, employment_type, salary_min, salary_currency,
  salary_period, salary_display, summary, description, responsibilities,
  requirements, qualifications, benefits, how_to_apply, experience,
  education, licence_gate, apply_url, source_url, verification_note,
  verified_employer, verified_at, posted_at, deadline, status, featured,
  package_type, submission_source, approved_at, published_at)
select
  v.legacy_id, v.slug, c.id, e.id, v.title, v.company, v.location,
  v.work_type, v.work_mode, v.employment_type, v.salary_min,
  v.salary_currency, v.salary_period, v.salary_display, v.summary,
  v.description, v.responsibilities, v.requirements, v.qualifications,
  v.benefits, v.how_to_apply, v.experience, v.education, v.licence_gate,
  v.apply_url, v.source_url, v.verification_note,
  true, v.verified_at, v.posted_at, v.deadline, 'published', v.featured,
  case when v.featured then 'featured' else 'free' end,
  'seed',
  (v.verified_at::timestamp + interval '9 hours') at time zone 'Africa/Lagos',
  (v.verified_at::timestamp + interval '9 hours') at time zone 'Africa/Lagos'
from (values
${jobValues}
) as v (${jobColumns.join(', ')})
join public.categories c on c.name = v.category_name
left join public.employers e on e.slug = v.employer_slug
on conflict (slug) do nothing;

-- Fail loudly if any seeded job is missing (e.g. 002 was skipped, so the
-- category join dropped rows, or a category was renamed in one place only).
do $$
declare
  v_jobs integer;
  v_employers integer;
begin
  select count(*) into v_jobs
  from public.jobs where legacy_id in (${legacyIds});
  if v_jobs <> ${jobs.length} then
    raise exception 'Expected ${jobs.length} seeded jobs, found %. '
      'Did 002_seed_categories.sql run first?', v_jobs;
  end if;
  select count(*) into v_employers
  from public.employers
  where slug in (${[...employers.values()].map((e) => sqlString(e.slug)).join(', ')});
  if v_employers <> ${employers.size} then
    raise exception 'Expected ${employers.size} seeded employers, found %', v_employers;
  end if;
end $$;

commit;

-- Next: create the owner Auth user (if not done), then run
-- supabase/004_owner_bootstrap.sql. See docs/SUPABASE_SETUP.md.
`;

if (mode === 'stdout') {
  process.stdout.write(sql);
} else if (mode === 'check') {
  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : '';
  if (current !== sql) {
    fail('supabase/003_seed_real_jobs.sql is stale; run: node scripts/generate-seed-jobs.mjs');
  }
  console.log(
    `generate-seed-jobs: 003_seed_real_jobs.sql is up to date ` +
      `(${jobs.length} jobs, ${employers.size} employers, ${categoriesUsed}/${categories.length} categories)`,
  );
} else {
  writeFileSync(outPath, sql);
  console.log(
    `generate-seed-jobs: wrote supabase/003_seed_real_jobs.sql ` +
      `(${jobs.length} jobs, ${featuredCount} featured, ${employers.size} employers, ` +
      `${categoriesUsed}/${categories.length} categories used)`,
  );
}
