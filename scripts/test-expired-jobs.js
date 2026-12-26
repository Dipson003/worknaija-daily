const assert=require('assert');const fs=require('fs');
const {expired,groups}=require('../api/_lib/seo');
const jobs=[
 {title:'WFP Supply Chain Officer',company:'WFP',location:'Maiduguri, Nigeria',category:'Logistics Procurement Supply Chain',deadline:'2026-12-27',slug:'wfp'},
 {title:'UNICEF Nutrition Specialist',company:'UNICEF',location:'Abuja, Nigeria',category:'NGO Development',deadline:'2026-12-28',slug:'unicef'},
 {title:'Teaching Intern',company:'Ogun State Government',location:'Ogun State, Nigeria',category:'Education',deadline:'2026-12-28',slug:'ogunteach'},
 {title:'Live',company:'Example',location:'Lagos, Nigeria',category:'Education',deadline:'2099-01-01',slug:'live'}];
// Deadline day itself is live in Nigeria time; these become expired only after 23:59:59+01:00.
for(const j of jobs.slice(0,3)) assert.strictEqual(expired(j), new Date()>new Date(j.deadline+'T23:59:59+01:00'));
const g=groups(jobs); const listed=[...g.cats.values()].flatMap(x=>x.jobs.map(j=>j.slug));
assert.ok(listed.includes('live'));
for(const j of jobs.slice(0,3)) assert.strictEqual(listed.includes(j.slug), !expired(j));
const sitemap=fs.readFileSync('api/sitemap.js','utf8'); assert.ok(sitemap.includes('jobs.filter(j=>!expired(j))'));
for(const f of ['assets/app.js','assets/job.js','assets/roadmap.js','assets/government-tracker.js','assets/intelligence.js','assets/editorial.js','assets/advanced-ui.js','assets/admin.js']) {
 const src=fs.readFileSync(f,'utf8'); assert.ok(src.includes('T23:59:59+01:00'),f+' must use Nigeria deadline time'); assert.ok(!src.includes("T23:59:59'"),f+' has local-time deadline');
}
const admin=fs.readFileSync('assets/admin.js','utf8');
for(const needle of ['archiveExpiredJobs(true)','Archive expired','needsArchive','deadlinePassed(payload)']) assert.ok(admin.includes(needle),needle);
console.log('Expired jobs tests passed: WFP 27 Dec, UNICEF/Ogun 28 Dec, sitemap/category/admin archive');
