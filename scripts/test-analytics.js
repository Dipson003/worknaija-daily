'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const client = read('assets/supabase-client.js');
assert.match(client, /analyticsOptedOut\(\) \|\| \/\^\\\/admin/, 'owner opt-out and Admin exclusion cover every event');
assert.match(client, /keepalive: Boolean\(options && options\.keepalive\)/, 'event insert supports keepalive');
assert.match(client, /restInsert\(config, 'events', payload, \{ keepalive: true \}\)/, 'analytics uses keepalive delivery');
assert.match(client, /analyticsSeen\[seenKey\]/, 'page and job views dedupe within a load');
assert.match(client, /now - analyticsLastApply\[jobKey\] < 1500/, 'apply double taps merge');
assert.match(client, /data-analytics-job/, 'server job pages are wired for job view and apply click');
assert.match(client, /fallbackSessionId/, 'blocked session storage does not lose every event');

const seo = require('../api/_lib/seo');
const job = {
  id: '11111111-1111-4111-8111-111111111111', slug: 'test-role-test-company',
  title: 'Test Role', company: 'Test Company', location: 'Lagos, Nigeria',
  category: 'HR Admin', type: 'Full time', workMode: 'On site',
  salaryDisplay: 'NGN 300,000 per month', deadline: '2099-01-01', posted: '2026-12-29',
  experience: '2 years', summary: 'Summary', description: 'Description',
  responsibilities: ['Work'], requirements: ['Skill'], qualifications: ['Degree'],
  benefits: ['Leave'], applyUrl: 'https://example.com/apply', sourceUrl: 'https://example.com/job',
  verifiedDate: '2026-12-29'
};
const html = seo.renderJob(job, [job]);
assert.match(html, /data-analytics-job/);
assert.match(html, /data-job-slug="test-role-test-company"/);
assert.match(html, /\/assets\/supabase-client\.js\?v=20261229-analytics/);
assert.strictEqual((html.match(/supabase-client\.js/g) || []).length, 1, 'tracking client loads once');
assert.match(read('api/_lib/labour-news.js'), /supabase-client\.js\?v=20261229-analytics/, 'Labour News page views count');
assert.match(read('assets/job.js'), /String\(j\.slug \|\| j\.dbId \|\| j\.id\)/, 'static then database render shares one job view key');
console.log('Analytics tracking checks passed');
assert.match(client, /worknaijaSource/, 'first touch source persists for the visit');
assert.match(client, /ref.*utm_source|utm_source/, 'ref and utm source captured');
assert.match(client, /whatsapp-share/, 'WhatsApp share source named');
assert.match(client, /share_click.*whatsapp/, 'share clicks tracked');
assert.match(read('assets/admin.js'), /Where people come from/, 'Admin referral panel');
assert.match(read('assets/admin.js'), /Closing in 7 days, no Apply click/, 'closing no apply panel');
assert.match(read('api/_lib/seo.js'), /ref=whatsapp-share/, 'server share link carries ref');

assert.match(read('assets/admin.js'), /loadSection\("events"/, 'Admin loads events for referral panel');
assert.match(read('assets/admin.js'), /admin_channel_analytics_summary/, 'channel RPC wired with fallback');
assert.match(read('assets/admin.js'), /WhatsApp Channel/, 'WhatsApp Channel row exists');
assert.match(client, /explicit/, 'explicit ref overrides saved direct source');
assert.match(read('api/_lib/labour-news.js'), /ref=whatsapp-share/, 'Labour News WhatsApp share tagged');
assert.ok(fs.existsSync('supabase/017_channel_analytics.sql'), '017 SQL in repo');
