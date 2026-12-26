#!/usr/bin/env node
/**
 * Static validation for the Supabase SQL in supabase/.
 *
 * There is no local Postgres/Supabase in this repo's toolchain, so this is a
 * structural check, not a substitute for running the files on a fresh
 * Supabase project (see the RLS test plan in docs/SUPABASE_SETUP.md). It
 * verifies: files exist in run order, parentheses/quotes/dollar-quoted bodies
 * balance, policy/trigger/function names are unique, every policy is dropped
 * before creation (re-runnable), RLS is enabled on every table, storage
 * buckets stay private, no secret-shaped strings are committed, the owner
 * placeholder is intact, and 003 still matches assets/data.js.
 *
 * Usage: node scripts/validate-supabase-sql.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'supabase/001_schema.sql',
  'supabase/002_seed_categories.sql',
  'supabase/003_seed_real_jobs.sql',
  'supabase/004_owner_bootstrap.sql',
  'supabase/schema.sql',
];
const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
  return ok;
};

/** Strip comments and string/dollar-quoted bodies, keeping structure. */
function skeleton(sql, label) {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    if (rest.startsWith('--')) {
      const end = sql.indexOf('\n', i);
      i = end === -1 ? sql.length : end;
    } else if (rest.startsWith('/*')) {
      const end = sql.indexOf('*/', i + 2);
      if (end === -1) { failures.push(`${label}: unterminated block comment`); break; }
      i = end + 2;
    } else if (sql[i] === "'") {
      i += 1;
      let closed = false;
      while (i < sql.length) {
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") { i += 2; continue; }
          i += 1; closed = true; break;
        }
        i += 1;
      }
      if (!closed) failures.push(`${label}: unterminated string literal`);
      out += "''";
    } else if (sql[i] === '"') {
      const end = sql.indexOf('"', i + 1);
      if (end === -1) { failures.push(`${label}: unterminated quoted identifier`); break; }
      out += sql.slice(i, end + 1);
      i = end + 1;
    } else if (sql[i] === '$' && /^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/.test(rest)) {
      const tag = rest.match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/)[0];
      const end = sql.indexOf(tag, i + tag.length);
      if (end === -1) { failures.push(`${label}: unterminated ${tag} body`); break; }
      out += `${tag}...${tag}`;
      i = end + tag.length;
    } else {
      out += sql[i];
      i += 1;
    }
  }
  return out;
}

const contents = new Map();
for (const file of files) {
  const path = join(repoRoot, file);
  if (!check(existsSync(path), `${file} is missing`)) continue;
  const sql = readFileSync(path, 'utf8');
  contents.set(file, sql);

  const skel = skeleton(sql, file);
  let depth = 0;
  let minDepth = 0;
  for (const ch of skel) {
    if (ch === '(') depth += 1;
    if (ch === ')') { depth -= 1; minDepth = Math.min(minDepth, depth); }
  }
  check(depth === 0 && minDepth === 0,
    `${file}: unbalanced parentheses (final depth ${depth}, min ${minDepth})`);

  check(!/eyJ[A-Za-z0-9_-]{20,}/.test(sql),
    `${file}: contains a JWT-shaped string (possible leaked key)`);
  check(!/disable\s+row\s+level\s+security/i.test(sql),
    `${file}: disables row level security`);
  check(!/public\s*=\s*true/i.test(sql),
    `${file}: appears to make a storage bucket public`);
}

const schema = contents.get('supabase/001_schema.sql') ?? '';
const tables = [...schema.matchAll(/^create table if not exists public\.(\w+)/gm)]
  .map((m) => m[1]);
check(tables.length === 11, `001: expected 11 tables, found ${tables.length}`);
for (const table of tables) {
  check(schema.includes(`alter table public.${table} enable row level security;`),
    `001: RLS not enabled on public.${table}`);
}

function uniqueNames(sql, regex, label) {
  const names = [...sql.matchAll(regex)].map((m) => m[1]);
  const dupes = names.filter((n, idx) => names.indexOf(n) !== idx);
  check(dupes.length === 0, `${label}: duplicate names: ${[...new Set(dupes)].join(', ')}`);
  return names;
}

const policies = uniqueNames(schema, /^create policy (\w+) on/gm, '001 policies');
for (const policy of policies) {
  check(schema.includes(`drop policy if exists ${policy} on`),
    `001: policy ${policy} is not dropped before creation (not re-runnable)`);
}
uniqueNames(schema, /^create trigger (\w+)/gm, '001 triggers');
uniqueNames(schema, /create or replace function private\.(\w+)/g, '001 functions');
check(schema.includes("'cv-uploads', 'cv-uploads', false"),
  '001: cv-uploads bucket is not created private');
check(schema.includes("'payment-proofs', 'payment-proofs', false"),
  '001: payment-proofs bucket is not created private');
for (const role of ['owner', 'admin', 'muse_poster', 'editor', 'employer', 'job_seeker']) {
  check(schema.includes(`'${role}'`), `001: role ${role} missing`);
}

const categories = contents.get('supabase/002_seed_categories.sql') ?? '';
const categoryRows = [...categories.matchAll(/^\s+\('/gm)].length;
check(categoryRows === 23, `002: expected 23 category rows, found ${categoryRows}`);

const seed = contents.get('supabase/003_seed_real_jobs.sql') ?? '';
const legacyIds = [...seed.matchAll(/^ {2}\((\d+)::integer,/gm)].map((m) => Number(m[1]));
check(legacyIds.length === 37,
  `003: expected 37 seeded jobs, found ${legacyIds.length}`);
check(new Set(legacyIds).size === legacyIds.length, '003: duplicate legacy_id values');
check(seed.includes('on conflict (slug) do nothing'),
  '003: seed is not idempotent by slug');

const bootstrap = contents.get('supabase/004_owner_bootstrap.sql') ?? '';
check(bootstrap.includes('REPLACE_WITH_OWNER_EMAIL@example.com'),
  '004: owner email placeholder missing (a real email may have been committed)');
check(!/password\s*[:=]\s*'/i.test(bootstrap), '004: contains a password literal');

const pointer = contents.get('supabase/schema.sql') ?? '';
check(!/create table/i.test(pointer),
  'schema.sql: pointer file must not contain DDL');

for (const file of files.slice(0, 4)) {
  const sql = contents.get(file) ?? '';
  check(/^begin;/m.test(sql) && /^commit;/m.test(sql),
    `${file}: not wrapped in begin/commit`);
}

// 003 must match assets/data.js exactly.
try {
  execFileSync(process.execPath,
    [join(repoRoot, 'scripts', 'generate-seed-jobs.mjs'), '--check'],
    { cwd: repoRoot, stdio: 'pipe' });
} catch (err) {
  failures.push(`003 is stale vs assets/data.js: ${err.stderr?.toString().trim()}`);
}

if (failures.length > 0) {
  console.error('validate-supabase-sql: FAILED');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(
  `validate-supabase-sql: OK (${tables.length} tables with RLS, ` +
    `${policies.length} policies, 23 categories, ${legacyIds.length} seeded jobs, ` +
    'private buckets, placeholder intact, 003 matches assets/data.js)',
);
