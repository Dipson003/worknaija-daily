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
  'Matches official website', 'Checked 29 Dec 2026', 'Pay</dt><dd>₦400,000 monthly', 'Read check details', 'receiptSummary', 'receiptDetails',
  '15 Jan 2099', 'What we checked', 'Fee position: no fee',
  'no fee, BVN, OTP or bank detail was requested',
  '/employers/example-employer-limited',
  '/scam-checker?job=operations-manager-example#report',
  'Apply on employer site'
]) assert(html.includes(needle), 'official receipt missing: ' + needle);
assert(html.indexOf('applyCard') < html.indexOf('verificationReceipt'), 'receipt under Apply card');
assert(html.indexOf('verificationReceipt') < html.indexOf('About the role'), 'receipt before About on phone DOM order');
assert(!html.includes('Verification report'), 'old verification fold replaced');

const board = { ...base, slug: 'board-job', sourceUrl: 'https://www.myjobmag.com/job/example', applyUrl: 'https://www.myjobmag.com/job/example', sourceType: '', feePosition: '', salaryDisplay: 'Salary not stated', deadline: '', verificationNote: '' };
html = seo.renderJob(board, [board], { employer: { ...employer, website: '', careersUrl: '' } });
for (const needle of ['SOURCE RECORDED', 'Job board listing', 'No official employer website recorded yet', 'Pay</dt><dd>Not stated', 'Deadline</dt><dd>Not stated', 'not recorded on this older listing', 'Read check details']) {
  assert(html.includes(needle), 'honest board receipt missing: ' + needle);
}
assert(!html.includes('SOURCE CHECKED'), 'job board must not claim official checked stamp');
assert(!html.includes('receiptSafety') && !html.includes('Applying is free; never send BVN or OTP.'), 'no receipt safety line on normal listings');
assert(html.split('receiptDetails')[1].includes('No official employer website recorded yet'), 'no-official fact kept in Read check details');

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

const waiter = { ...base, slug:'waiter-waitress-winnys-meal-limited-5g0k2u', title:'Waiter / Waitress', company:'Winnys Meal Limited', salaryDisplay:'₦80,000 to ₦100,000 per month plus other benefits', deadline:'2027-01-08', posted:'2026-12-28', sourceUrl:'https://www.myjobmag.com/job/waiter-waitress-winnys-meal-limited-1', applyUrl:'https://www.myjobmag.com/job/waiter-waitress-winnys-meal-limited-1', sourceType:'job_board', feePosition:'none_requested', verificationNote:'Checked 29 Dec 2026 on MyJobMag (posted 28 Dec 2026, expires 8 Jan 2027). Application via winnys.recruit@gmail.com. No fee, BVN or OTP requested.' };
html = seo.renderJob(waiter, [waiter], { employer:{...employer,slug:'winnys-meal-limited',website:'',careersUrl:''} });
for (const needle of ['Found on <b>MyJobMag</b>, posted 28 Dec', 'Pay and deadline are stated in the advert', 'Gmail apply address recorded.', 'Source</dt>', 'Pay</dt>', 'Deadline</dt>', '<details class="receiptDetails">', 'winnys.recruit@gmail.com']) assert(html.includes(needle), 'compact waiter receipt missing: '+needle);
assert(!html.includes('<details class="receiptDetails" open'), 'full note collapsed by default');
assert(html.indexOf('receiptSummary') < html.indexOf('receiptRows'), 'summary before short rows');
assert(html.indexOf('receiptRows') < html.indexOf('Read check details'), 'full note after short rows');
const receiptCss = fs.readFileSync(path.join(root,'assets/job-editorial.css'),'utf8');
for (const needle of ['.receiptTop','.receiptSummary','.receiptDetails summary','@media(max-width:1023px)','@media(max-width:640px)','@media(max-width:360px)','overflow-wrap:anywhere']) assert(receiptCss.includes(needle), 'responsive receipt css missing: '+needle);
assert(jobJs.includes('Read check details') && jobJs.includes('receiptSummary'), 'legacy compact receipt');

assert(!html.includes('receiptSafety'), 'waiter receipt has no safety line');
assert.strictEqual((html.match(/class="jobDisclaimer"/g)||[]).length,1,'one bottom disclaimer');
assert(!html.includes('Compare the apply route with the source'), 'no mid-page disclaimer in check details');
