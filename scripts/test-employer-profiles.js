'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const seo = require('../api/_lib/seo');
const employers = require('../api/_lib/employers');

const job = (over) => ({
  id: over.slug, slug: over.slug, title: over.title, company: over.company,
  location: over.location || 'Ogba, Lagos', category: over.category || 'Engineering',
  salaryDisplay: over.salaryDisplay || 'Salary not stated',
  deadline: over.deadline || '', posted: over.posted || '2026-12-28',
  verifiedDate: over.verifiedDate || '2026-12-28',
  sourceUrl: over.sourceUrl || 'https://mikano.example/careers',
  applyUrl: over.applyUrl || 'https://mikano.example/apply',
  employerId: over.employerId || null,
  summary: 'Summary', description: 'Description '.repeat(20),
  responsibilities: ['a', 'b', 'c'], requirements: ['a', 'b', 'c'],
  qualifications: ['q'], benefits: ['b'], type: 'Full-time', workMode: 'On site',
  experience: '2 years', experienceLevel: 'mid', licence: '', education: ''
});

const jobs = [
  job({ slug: 'generator-operator', title: 'Generator Operator', company: 'Mikano International Limited', salaryDisplay: '₦172,000 – ₦250,000 monthly', deadline: '2099-01-30' }),
  job({ slug: 'service-technician', title: 'Service Technician', company: 'Mikano International Limited', deadline: '2099-01-12' }),
  job({ slug: 'store-keeper', title: 'Store Keeper', company: 'Mikano International Limited', salaryDisplay: '₦120,000 monthly', deadline: '2020-12-16', posted: '2020-12-02' }),
  job({ slug: 'cleaner', title: 'Cleaner', company: 'Toasties Limited', salaryDisplay: '₦80,000 monthly', deadline: '2099-01-10', sourceUrl: 'https://example.com/jobs', applyUrl: 'https://example.com/apply' })
];
const records = [employers.normalizeEmployer({
  id: 'emp-1', name: 'Mikano International Limited', slug: 'mikano-international-limited',
  sector: 'Power generation', location: 'Ogba, Lagos', website: 'https://mikano.example',
  profile_status: 'active', verification_status: 'verified'
})];
const history = [{
  employer_slug: 'mikano-international-limited', company: 'Mikano International Limited',
  job_slug: 'old-driver', title: 'Driver', salary_display: '₦100,000 monthly',
  pay_stated: true, posted_at: '2026-11-01', deadline: '2026-11-20',
  deadline_outcome: 'extended'
}];

const profiles = seo.employerProfiles(jobs, records, history);
const mikano = profiles.find(p => p.slug === 'mikano-international-limited');
assert(mikano, 'mikano profile exists from company slug backfill');
assert.strictEqual(mikano.openCount, 2, 'open jobs counted, expired excluded');
assert.strictEqual(mikano.checkedCount, 4, 'checked = 3 job rows + 1 history row');
assert.strictEqual(mikano.payStatedCount, 3, 'pay stated counted, not estimated');
assert.strictEqual(mikano.closedTotal, 2, 'closed = expired row + history row');
assert.strictEqual(mikano.closedOnTime, 1, 'extended history not counted as on time');
assert.strictEqual(mikano.domainMatch, true, 'apply domain matches official website');

const html = seo.renderEmployer(mikano);
for (const needle of ['Mikano International Limited', 'Open jobs now', 'Pay stated', '3 of 4',
  'How WorkNaija checked this employer', 'Salary stated history', 'Not stated',
  'Deadline behaviour', 'Stay safe with this employer name', 'Open jobs at',
  '/jobs/generator-operator', 'employer-profile.css']) {
  assert(html.includes(needle), 'profile missing: ' + needle);
}
assert(!/★|star rating|top employer/i.test(html), 'no invented ratings or badges');
assert(html.includes('application/ld+json') && html.includes('Organization'), 'Organization schema');

const warn = seo.renderEmployer({ ...mikano, profileStatus: 'recheck', warningNote: 'Fee reports received 27 Dec 2026.' });
assert(warn.includes('Under recheck: do not apply yet'), 'recheck warning shown');
assert(warn.includes('Fee reports received'), 'warning note shown');
assert(warn.includes('paused'), 'open listings paused under recheck');

const index = seo.renderEmployersIndex(profiles);
assert(index.includes('/employers/mikano-international-limited'), 'index links to profile');
assert(index.includes('/employers/toasties-limited'), 'index links unlinked company profile');

const jobHtml = seo.renderJob(jobs[0], jobs);
assert(jobHtml.includes('href="/employers/mikano-international-limited"'), 'company name links to profile on job detail');
assert(jobHtml.includes('Employer profile'), 'employer card links to profile');

const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'), 'utf8'));
assert(vercel.rewrites.some(r => r.source === '/employers/:slug'), 'profile rewrite exists');
assert(vercel.rewrites.some(r => r.source === '/employers'), 'index rewrite exists');

const admin = fs.readFileSync(path.join(__dirname, '../assets/admin.js'), 'utf8');
assert(admin.includes('Publish gate: link an employer record'), 'admin publish gate');
assert(admin.includes('renderEmployers'), 'admin employers tab logic');
const adminHtml = fs.readFileSync(path.join(__dirname, '../admin.html'), 'utf8');
assert(adminHtml.includes('data-tab="employers"'), 'admin employers tab');
assert(adminHtml.includes('jf_verification_note'), 'job verification note field');

const sql = fs.readFileSync(path.join(__dirname, '../supabase/012_employer_profiles.sql'), 'utf8');
for (const needle of ['profile_status', 'employer_listing_history', 'guard_job_publish_gate', 'unlinked_published']) {
  assert(sql.includes(needle), 'SQL 012 missing: ' + needle);
}

// Thin-profile index guard
assert.strictEqual(employers.isIndexableProfile(mikano), true, '2+ open jobs indexable');
const toasties = profiles.find(p => p.slug === 'toasties-limited');
assert.strictEqual(employers.isIndexableProfile(toasties), false, 'one-job no-website profile not indexable');
assert(seo.renderEmployer(toasties).includes('noindex,follow'), 'thin profile renders noindex');
assert(seo.renderEmployer(mikano).includes('index,follow'), 'strong profile renders index');
assert.strictEqual(employers.isIndexableProfile({ ...toasties, website: 'https://toasties.example' }), true, 'complete profile indexable');
assert.strictEqual(employers.isIndexableProfile({ ...toasties, profileStatus: 'scam_warning' }), true, 'warning profile stays indexable');
const sm = fs.readFileSync(path.join(__dirname, '../api/sitemap.js'), 'utf8');
assert(sm.includes('isIndexableProfile'), 'sitemap uses thin-profile guard');
console.log('Employer profile tests passed: backfill grouping, pay history, deadline behaviour, warning state, index, job link, admin gate, SQL');
