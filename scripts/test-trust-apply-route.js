'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const receipt = require('../api/_lib/verification-receipt');
const seo = require('../api/_lib/seo');

// Buried direct email outranks the board button.
let route = receipt.applyRoute({
  title: 'Retail Executive', applyUrl: 'https://www.myjobmag.com/job/retail-executive-corona-schools',
  sourceUrl: 'https://www.myjobmag.com/job/retail-executive-corona-schools',
  description: 'Apply by email to careers@coronaschools.org using Retail Executive as the subject.'
});
assert.strictEqual(route.type, 'employer_email');
assert.strictEqual(route.label, 'Apply by email');
assert.strictEqual(route.href, 'mailto:careers@coronaschools.org?subject=Retail%20Executive');
assert.strictEqual(route.foundName, 'MyJobMag');
assert(route.trustLabel.startsWith('Third-party listing checked'));

// Board only: named, never employer site.
route = receipt.applyRoute({ applyUrl: 'https://www.hotnigerianjobs.com/hotjobs/1/x.html', sourceUrl: 'https://www.hotnigerianjobs.com/hotjobs/1/x.html', description: 'Clean offices.' });
assert.strictEqual(route.type, 'third_party_listing');
assert.strictEqual(route.label, 'View original vacancy on Hot Nigerian Jobs');

// ATS and employer domain labels.
assert.strictEqual(receipt.applyRoute({ applyUrl: 'https://apply.workable.com/x/j/1' }).label, 'Apply on official portal');
assert.strictEqual(receipt.applyRoute({ applyUrl: 'https://careers.example.com/job/1' }).label, 'Apply on employer site');
assert.strictEqual(receipt.applyRoute({ applyUrl: 'mailto:careers@mikano.com', sourceUrl: 'https://www.jobzilla.ng/jobs/x' }).type, 'employer_email');

// Rendered detail: email primary, board secondary, trust line, separate
// Education/Experience rows, no merged qualification text.
const job = {
  id: 'j1', slug: 'company-cleaner-janitor-voedsel', title: 'Company Cleaner / Janitor',
  company: 'Voedsel Capital Limited', location: 'Ikeja, Lagos', category: 'Operations',
  type: 'Full-time', workMode: 'On site', salaryDisplay: '₦80,000 to ₦100,000 per month',
  salary: 80000, salaryMax: 100000, deadline: '2027-01-10', posted: '2026-12-28',
  verifiedDate: '2026-12-29', summary: 'Cleaner role.', description: 'Clean offices. '.repeat(10),
  responsibilities: ['Clean'], requirements: ['Detail'], benefits: ['Not stated'],
  education: 'Minimum SSCE', experience: '2 to 3 years cleaner or janitor experience',
  experienceLevel: 'entry', licence: '',
  qualifications: ['Minimum SSCE2 to 3 years cleaner or janitor experience'],
  applyUrl: 'https://www.hotnigerianjobs.com/hotjobs/1011850/x.html',
  sourceUrl: 'https://www.hotnigerianjobs.com/hotjobs/1011850/x.html',
  sourceType: 'job_board', feePosition: 'none_requested',
  verificationNote: 'Checked 29 Dec 2026. No fee, BVN or OTP requested.'
};
const html = seo.renderJob(job, [job], {});
assert(html.includes('View original vacancy on Hot Nigerian Jobs'), 'board label');
assert(!html.includes('Apply on employer site'), 'no false employer-site label');
assert(!html.includes('employer website not independently confirmed') && html.includes('Job board listing'), 'compact source only');
assert(html.includes('<b>Education:</b> Minimum SSCE'), 'education row');
assert(html.includes('<b>Experience:</b> 2 to 3 years cleaner or janitor experience'), 'experience row');
assert(!html.includes('Minimum SSCE2 to 3 years'), 'merged qualification removed');
assert(html.includes('<dt>Level</dt><dd>Experienced junior</dd>'), 'experienced junior level');
assert(html.includes('From the employer advert, summarised by WorkNaija'), 'content basis label');

// Homepage claim and Admin gate fields.
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(home.includes('Jobs checked against their source. Pay and deadline shown.'), 'homepage claim');
assert(!home.includes('checked on employer websites'), 'old claim gone');
const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
for (const id of ['jf_apply_route_type', 'jf_apply_email', 'jf_apply_subject', 'jf_found_on_url', 'jf_content_basis', 'jf_experience_min_years', 'jf_identity_confirmed'])
  assert(admin.includes(id), 'Admin field ' + id);
const adminJs = fs.readFileSync(path.join(root, 'assets/admin.js'), 'utf8');
assert(adminJs.includes('Promote it: set Apply route type to Employer email'), 'buried email gate');
const sql = fs.readFileSync(path.join(root, 'supabase/014_trust_apply_route.sql'), 'utf8');
assert(sql.includes('apply_route_type') && sql.includes('experienced-junior') && sql.includes('Trust apply route ready'), 'SQL 014');
console.log('Trust apply-route tests passed: email-first, board naming, trust labels, qualification rows, Admin gate, SQL');
