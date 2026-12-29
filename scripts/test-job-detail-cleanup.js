'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const receipt = require('../api/_lib/verification-receipt');
const seo = require('../api/_lib/seo');

// Card status variant A wording by source.
assert.strictEqual(receipt.cardStatus({ applyUrl: 'https://www.myjobmag.com/job/x', sourceUrl: 'https://www.myjobmag.com/job/x' }).label, 'Third-party listing checked');
assert.strictEqual(receipt.cardStatus({ applyUrl: 'https://apply.workable.com/x/j/1' }).label, 'Official portal checked');
assert.strictEqual(receipt.cardStatus({ applyUrl: 'https://careers.example.com/job/1' }).label, 'Employer website checked');
assert.strictEqual(receipt.cardStatus({ applyUrl: 'https://careers.example.com/job/1', feePosition: 'requested_held' }).label, 'Do not apply yet');

const job = {
  id: 'j1', slug: 'ops-associate-letsgosolar', title: 'Business Operations Associate',
  company: 'LetsGoSolar Limited', location: 'Remote, Lagos', category: 'Operations',
  type: 'Full-time', workMode: 'Remote', salaryDisplay: '₦200,000 per month',
  salary: 200000, salaryMax: 200000, deadline: '2027-01-09', posted: '2026-12-28',
  verifiedDate: '2026-12-29', summary: 'Operations role.',
  description: 'Run daily orders and supplier records. Apply by email to hello@letsgosolar.co with your CV. Run daily orders and supplier records.',
  responsibilities: ['Track orders'], requirements: ['Careful records'],
  benefits: ['Performance bonusApproved transport and errand expensesOpportunities to learn and grow'],
  education: 'Bachelor degree', experience: '1 to 2 years', experienceLevel: 'entry',
  licence: '', qualifications: [],
  applyUrl: 'mailto:hello@letsgosolar.co', sourceUrl: 'https://www.myjobmag.com/job/x',
  sourceType: 'job_board', feePosition: 'none_requested',
  verificationNote: 'Checked 29 Dec 2026.'
};
const similar = { ...job, id: 'j2', slug: 'other-role', title: 'Other Role' };
const html = seo.renderJob(job, [job, similar], {});

// Familiar headings, no rejected headings.
assert(html.includes('<h2>About the role</h2>'));
assert(html.includes('<h2>Responsibilities</h2>'));
assert(html.includes('<h2>Requirements</h2>'));
assert(!html.includes('What you will do') && !html.includes('What you need'));

// About deduped: how-to-apply sentence and repeat removed.
const about = html.slice(html.indexOf('<h2>About the role</h2>'), html.indexOf('<h2>Responsibilities</h2>'));
assert.strictEqual((about.match(/Run daily orders and supplier records/g) || []).length, 1, 'about dedupe');
assert(!about.includes('Apply by email to hello@letsgosolar.co with your CV'), 'apply instructions out of About');

// Benefits separated.
assert(html.includes('<li>Performance bonus</li>'), 'benefit 1');
assert(html.includes('<li>Approved transport and errand expenses</li>'), 'benefit 2');
assert(html.includes('<li>Opportunities to learn and grow</li>'), 'benefit 3');

// Disclaimer: no receipt safety line on normal listings, full note once after Similar jobs.
assert.strictEqual((html.match(/class="receiptSafety"/g) || []).length, 0, 'no receipt safety line');
assert(!html.includes('Applying is free; never send BVN or OTP.'), 'no mid-page safety sentence');
assert(!html.includes('safetyMini') && !html.includes('receiptWarning'), 'scattered warnings removed');
assert.strictEqual((html.match(/class="jobDisclaimer"/g) || []).length, 1, 'one bottom disclaimer');
assert(html.indexOf('jobDisclaimer') > html.indexOf('similarJobs'), 'disclaimer after similar jobs');
assert(!/WorkNaija does not receive your application, and applying is free/.test(html), 'no free repetition in how to apply');
// BVN warning appears only in bottom disclaimer (+ fee fact in check details).
assert((html.match(/BVN/g) || []).length <= 2, 'BVN mentions decluttered: ' + (html.match(/BVN/g) || []).length);

// Similar card carries source status under location.
assert(html.includes('cardStatus cardStatus-third'), 'similar card status');
assert(html.includes('Third-party listing checked · 29 Dec'), 'card status date');

// Employer careers link renders alongside website.
const profile = {
  name: 'Example Ltd', slug: 'example-ltd', website: 'https://example.com',
  careersUrl: 'https://example.com/careers', officialHost: 'example.com',
  domainMatch: true, sector: 'Energy', location: 'Lagos', description: '',
  profileStatus: 'active', openCount: 1, checkedCount: 1, payStatedCount: 1,
  closedTotal: 0, closedOnTime: 0, extended: 0, removedEarly: 0, leftOpen: 0,
  lastChecked: '2026-12-29', sourceHosts: ['example.com'], categories: ['Operations'],
  locations: ['Lagos'], jobs: [], openJobs: [], pastListings: [], verificationNote: ''
};
const emp = seo.renderEmployer(profile);
assert(emp.includes('Official website:'), 'website link');
assert(emp.includes('Official careers:'), 'careers link');
assert(emp.includes('href="https://example.com/careers"'), 'careers href');

// Client mirrors + smaller headings.
const jobJs = fs.readFileSync(path.join(root, 'assets/job.js'), 'utf8');
assert(!jobJs.includes('safetyMini') && !jobJs.includes('receiptSafety') && jobJs.includes('jobDisclaimer') && jobJs.includes('cardStatusLine'));
assert(!jobJs.includes('What you will do') && !jobJs.includes('What you need'));
const appJs = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
assert(appJs.includes('cardStatusLine(j)'), 'homepage card status');
const roadmapJs = fs.readFileSync(path.join(root, 'assets/roadmap.js'), 'utf8');
assert(roadmapJs.includes('Third-party listing checked'), 'jobs card status');
const css = fs.readFileSync(path.join(root, 'assets/job-editorial.css'), 'utf8');
assert(css.includes('.jobArticle h2{color:#16233c;font-size:17px!important'), '17px headings');
assert(css.includes('.contentBasis{font-size:12px'), 'quiet content basis');

console.log('job detail cleanup checks passed');
