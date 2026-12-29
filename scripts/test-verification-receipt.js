'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const seo = require('../api/_lib/seo');
const receipt = require('../api/_lib/verification-receipt');

const base = {
  id: 'job-1', slug: 'operations-manager-example', title: 'Operations Manager',
  company: 'Example Employer Limited', location: 'Ikeja, Lagos', category: 'Operations',
  salaryDisplay: '₦400,000 monthly', deadline: '2099-01-15', posted: '2026-12-28',
  verifiedDate: '2026-12-29', sourceUrl: 'https://example.com/careers/operations',
  applyUrl: 'https://example.com/careers/operations/apply', employerId: 'emp-1',
  sourceType: 'employer_careers', feePosition: 'none_requested',
  verificationNote: 'Role, location, deadline and apply route were open on the employer page.',
  summary: 'Summary', description: 'Description '.repeat(20),
  responsibilities: ['a', 'b', 'c'], requirements: ['a', 'b', 'c'],
  qualifications: ['q'], benefits: ['b'], type: 'Full-time', workMode: 'On site',
  experience: '3 to 5 years', experienceLevel: 'mid', licence: '', education: ''
};
const employer = {
  id: 'emp-1', name: base.company, slug: 'example-employer-limited',
  website: 'https://example.com', careersUrl: 'https://example.com/careers',
  profileStatus: 'active', warningNote: ''
};

let html = seo.renderJob(base, [base], { employer });
for (const needle of [
  'Verification receipt', 'SOURCE CHECKED', 'Employer careers page',
  'Matches official website', '29 Dec 2026', 'Stated by employer',
  '15 Jan 2099', 'What we checked', 'Do not pay to apply',
  'No fee, BVN, OTP or bank detail was requested',
  '/employers/example-employer-limited',
  '/scam-checker?job=operations-manager-example#report',
  'Apply on employer site'
]) assert(html.includes(needle), 'official receipt missing: ' + needle);
assert(html.indexOf('applyCard') < html.indexOf('verificationReceipt'), 'receipt under Apply card');
assert(html.indexOf('verificationReceipt') < html.indexOf('About the role'), 'receipt before About on phone DOM order');
assert(!html.includes('Verification report'), 'old verification fold replaced');

const board = { ...base, slug: 'board-job', sourceUrl: 'https://www.myjobmag.com/job/example', applyUrl: 'https://www.myjobmag.com/job/example', sourceType: '', feePosition: '', salaryDisplay: 'Salary not stated', deadline: '', verificationNote: '' };
html = seo.renderJob(board, [board], { employer: { ...employer, website: '', careersUrl: '' } });
for (const needle of ['SOURCE RECORDED', 'Job board listing', 'No official employer website recorded yet', 'Not stated by employer', 'Deadline</dt><dd>Not stated', 'not recorded on this older listing']) {
  assert(html.includes(needle), 'honest board receipt missing: ' + needle);
}
assert(!html.includes('SOURCE CHECKED'), 'job board must not claim official checked stamp');

const mismatch = receipt.buildReceipt(
  { ...base, sourceUrl: 'https://www.myjobmag.com/job/example', domainMismatchReason: 'Employer confirmed the board advert by email.' },
  employer
);
assert.strictEqual(mismatch.domainState, 'mismatch');
assert.strictEqual(mismatch.mismatchReason, 'Employer confirmed the board advert by email.');

html = seo.renderJob(base, [base], { employer: { ...employer, profileStatus: 'recheck', warningNote: 'Fee reports received.' } });
assert(html.includes('DO NOT APPLY YET'), 'recheck stamp');
assert(html.includes('Under recheck: do not apply yet'), 'recheck warning');
assert(html.includes('Fee reports received.'), 'recheck note');
assert(!html.includes('applyLink'), 'recheck pauses every Apply link');

html = seo.renderJob({ ...base, feePosition: 'requested_held' }, [base], { employer });
assert(html.includes('Listing held: do not apply'), 'fee request held');
assert(!html.includes('applyLink'), 'fee request pauses Apply');

const root = path.join(__dirname, '..');
const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
const adminJs = fs.readFileSync(path.join(root, 'assets/admin.js'), 'utf8');
for (const needle of ['jf_source_type', 'jf_fee_position', 'jf_domain_match', 'jf_domain_mismatch_reason']) {
  assert(adminHtml.includes(needle), 'Admin field missing: ' + needle);
}
for (const needle of ['source_type', 'fee_position', 'domain_mismatch_reason', 'receiptDomainState', '013_verification_receipt.sql']) {
  assert(adminJs.includes(needle), 'Admin gate missing: ' + needle);
}
const sql = fs.readFileSync(path.join(root, 'supabase/013_verification_receipt.sql'), 'utf8');
for (const needle of ['source_type', 'fee_position', 'domain_mismatch_reason', 'guard_job_publish_gate', 'requested_held']) {
  assert(sql.includes(needle), 'SQL missing: ' + needle);
}
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(!home.includes('verificationReceipt'), 'homepage unchanged by receipt');
const jobJs = fs.readFileSync(path.join(root, 'assets/job.js'), 'utf8');
assert(jobJs.includes('renderReceipt') && jobJs.includes('jobRail'), 'legacy job page receipt');
console.log('Verification receipt checks passed');
