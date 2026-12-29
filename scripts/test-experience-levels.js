const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const level = require('../api/_lib/experience-level');
const { renderFindJobs, renderJob } = require('../api/_lib/seo');

// Stored Admin classification always wins over the fallback.
assert.strictEqual(level.classify({ title: 'HR Intern', experience_level: 'senior' }), 'senior');
assert.strictEqual(level.classify({ title: 'Head of Finance', experienceLevel: 'entry' }), 'entry');
// Definitions: Entry 0-1, Experienced junior 2, Mid 3-4, Senior 5+.
assert.strictEqual(level.classify({ title: 'Cleaner', experience: '2 to 3 years cleaner experience', experienceLevel: 'entry' }), 'experienced-junior', 'stored Entry raised by stated 2-year minimum');
assert.strictEqual(level.label('experienced-junior'), 'Experienced junior');
assert.strictEqual(level.classify({ title: 'HR Intern', experience: 'Not stated' }), 'entry');
assert.strictEqual(level.classify({ title: 'Teacher', requirements: ['Minimum three years teaching'] }), 'mid');
assert.strictEqual(level.classify({ title: 'Programme Manager', experience: 'Project management' }), 'mid');
assert.strictEqual(level.classify({ title: 'Manager', experience: 'Minimum 5 years' }), 'senior');
assert.strictEqual(level.classify({ title: 'Senior Engineer', experience: 'Not stated' }), 'senior');
assert.strictEqual(level.label('entry'), 'Entry level');
// Macarios regression (28 Dec 2026): Admin-selected Mid level must win over
// the 1 to 3 years wording; the classifier is only the blank fallback.
const macarios = { title: 'Logistics Manager', company: 'Macarios Group Limited', experience: '1 to 3 years', requirements: ['One to three years of logistics, courier, transport or supply chain experience'] };
assert.strictEqual(level.classify({ ...macarios, experience_level: 'mid' }), 'mid', 'stored Mid wins for Macarios');
assert.strictEqual(level.label({ ...macarios, experienceLevel: 'mid' }), 'Mid level', 'stored Mid label for Macarios');
assert.strictEqual(level.classify(macarios), 'entry', 'blank level falls back to wording classifier');

// The 57 published on 27 Dec 2026: 47 in data.js plus the 10-job queue.
global.window = {};
eval(fs.readFileSync(path.join(root, 'assets/data.js'), 'utf8'));
const queuePath = path.join(root, '..', 'worknaija-daily-preview', 'jobs-queue-2026-12-27.json');
const queue = fs.existsSync(queuePath) ? JSON.parse(fs.readFileSync(queuePath, 'utf8')).jobs : [];
const all = [...window.WORKNAIJA_JOBS, ...queue];
if (queue.length === 10) {
  assert.strictEqual(all.length, 57, '57 jobs classified');
  const counts = { entry: 0, 'experienced-junior': 0, mid: 0, senior: 0 };
  all.forEach(j => { counts[level.classify(j)] += 1; });
  assert.deepStrictEqual(counts, { entry: 13, 'experienced-junior': 7, mid: 18, senior: 19 }, 'audited 57 split with Experienced junior');
}
const sql = fs.readFileSync(path.join(root, 'supabase/010_experience_level.sql'), 'utf8');
assert(sql.includes('experience_level') && sql.includes("('HR Intern', 'Arla Foods Nigeria', 'entry')"), 'SQL backfill');
assert((sql.match(/\('[^']+', '[^']+', '(entry|mid|senior)'\)/g) || []).length >= 57, 'SQL audited rows');

// /jobs filter, counts and card pill; detail Level fact; Admin required select.
const jobs = [
  { id: 1, slug: 'hr-intern', title: 'HR Intern', company: 'Arla', location: 'Lagos', category: 'HR Admin', type: 'Internship', workMode: 'On site', salaryDisplay: 'Salary not stated', deadline: '2027-01-31', verifiedDate: '2026-12-27', experience: 'Not stated', description: 'x'.repeat(140), responsibilities: ['a'], requirements: ['b'], qualifications: ['c'], benefits: ['d'], applyUrl: 'https://example.com/apply', sourceUrl: 'https://example.com' },
  { id: 2, slug: 'senior-engineer', title: 'Senior Engineer', company: 'Example', location: 'Abuja', category: 'Tech Software Data AI', type: 'Full-time', workMode: 'Remote', salaryDisplay: 'Salary not stated', deadline: '2027-01-31', verifiedDate: '2026-12-27', experience: 'Minimum 6 years', description: 'x'.repeat(140), responsibilities: ['a'], requirements: ['b'], qualifications: ['c'], benefits: ['d'], applyUrl: 'https://example.com/apply', sourceUrl: 'https://example.com' }
];
const find = renderFindJobs(jobs, {});
assert(find.includes('All levels (2)') && find.includes('Entry level (1)') && find.includes('Senior (1)'), 'SSR level counts');
assert(find.includes('rmLevel rmLevel-entry') && find.includes('rmLevel rmLevel-senior'), 'SSR card pills');
const detail = renderJob({ ...jobs[0], summary: 'Summary', education: '', licence: '', posted: '2026-12-27', salary: 0, salaryMax: 0 }, jobs);
assert(detail.includes('<dt>Level</dt><dd>Entry level</dd>'), 'detail Level fact');
const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
const adminJs = fs.readFileSync(path.join(root, 'assets/admin.js'), 'utf8');
assert(admin.includes('id="jf_experience_level" required'), 'Admin required level select');
assert(adminJs.includes('experience_level: value("#jf_experience_level")'), 'Admin saves level');
// Persistence guard: Admin must never silently strip a missing
// experience_level column or claim success when the returned row differs.
assert(adminJs.includes('REQUIRED_JOB_COLUMNS') && adminJs.includes('"experience_level"'), 'Admin protects required job columns');
assert(adminJs.includes('010_experience_level.sql once in Supabase'), 'Admin names the pending migration');
assert(adminJs.includes('saved.experience_level !== payload.experience_level'), 'Admin verifies returned level');
const supabaseClient = fs.readFileSync(path.join(root, 'assets/supabase-client.js'), 'utf8');
assert(supabaseClient.includes("experienceLevel: row.experience_level || ''"), 'public mapping keeps only stored level');
const seoJs = fs.readFileSync(path.join(root, 'api/_lib/seo.js'), 'utf8');
assert(seoJs.includes("experienceLevel:row.experience_level||row.experienceLevel||''"), 'SSR mapping keeps only stored level');
const sql011 = fs.readFileSync(path.join(root, 'supabase/011_experience_level_persistence.sql'), 'utf8');
assert(sql011.includes('logistics-manager-macarios-group-limited-x2j574') && sql011.includes("experience_level = 'mid'"), '011 records Macarios Mid level');
assert(sql011.includes('missing_level'), '011 verifies no published job lacks a level');
// SSR detail: stored Mid level and honest experience both display.
const macariosDetail = renderJob({ ...jobs[0], slug: 'logistics-manager-macarios-group-limited-x2j574', title: 'Logistics Manager', company: 'Macarios Group Limited', experience: '1 to 3 years', experienceLevel: 'mid', requirements: macarios.requirements, summary: 'Summary', education: '', licence: '', posted: '2026-12-22', salary: 0, salaryMax: 0 }, jobs);
assert(macariosDetail.includes('<dt>Level</dt><dd>Mid level</dd>'), 'Macarios detail shows Mid level');
assert(macariosDetail.includes('<dt>Experience</dt><dd>1 to 3 years</dd>'), 'Macarios detail shows 1 to 3 years');
const roadmap = fs.readFileSync(path.join(root, 'assets/roadmap.js'), 'utf8');
assert(roadmap.includes("['entry','experienced-junior','mid','senior'].includes(x)"), 'exact level filter');

// Homepage All levels pill: third visible filter (salary pill is hidden),
// live counts, green selection, synced both ways with the All filters sheet.
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const order = ['categoryFilter', 'typeFilter', 'levelFilter', 'salaryFilter', 'licenceFilter'].map(id => home.indexOf('id="' + id + '"'));
assert(order.every((v, i) => v > -1 && (i === 0 || v > order[i - 1])), 'homepage level pill third, before licence');
assert(home.includes('<option value="">All levels</option>') && home.includes('value="Entry level"') && home.includes('value="Experienced junior"') && home.includes('value="Mid level"') && home.includes('value="Senior"'), 'homepage level options');
const adv = fs.readFileSync(path.join(root, 'assets/advanced-ui.js'), 'utf8');
assert(adv.includes('WN_REFRESH_LEVEL_COUNTS') && adv.includes("window.WN_FILTERS.experience=levelEl.value"), 'pill counts and state wiring');
assert(adv.includes('syncLevelPill();\n if(!chipRow)return;'), 'sheet and chip changes sync pill');
const appJs = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
assert(appJs.includes('window.WN_JOBS=()=>jobs') && appJs.includes('WN_REFRESH_LEVEL_COUNTS'), 'counts refresh from live jobs');
const chipsCss = fs.readFileSync(path.join(root, 'assets/filter-chips-compact.css'), 'utf8');
assert(chipsCss.includes('select.levelActive'), 'green selected pill');
assert(!home.includes('rmLevel'), 'no level pill on homepage cards');

console.log('Experience level tests passed: Entry/Experienced junior/Mid/Senior, 57 audit, filter counts, pills, detail, Admin');
