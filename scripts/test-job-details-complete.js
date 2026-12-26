const assert=require('assert'); const fs=require('fs');
global.window={}; require('../assets/data.js');
const jobs=window.WORKNAIJA_JOBS; const fallback=require('../api/_lib/fallback-jobs.json').jobs;
for(const [name,list] of [['data',jobs],['fallback',fallback]]){
 assert.strictEqual(list.length,47,name+' count');
 for(const j of list){
  assert.ok(j.description && j.description.length>=100,`${name} ${j.title} description`);
  assert.ok(j.responsibilities.length>=3,`${name} ${j.title} responsibilities`);
  assert.ok(j.requirements.length>=3,`${name} ${j.title} requirements`);
  assert.ok(j.qualifications.length>=1,`${name} ${j.title} qualifications`);
  assert.ok(j.benefits.length>=1,`${name} ${j.title} benefits`);
  assert.ok(!/see the official employer advert/i.test(JSON.stringify(j)),`${name} ${j.title} placeholder`);
 }
}
for(const f of ['api/_lib/seo.js','assets/supabase-client.js','assets/job.js']) assert.ok(!/See the official employer advert/i.test(fs.readFileSync(f,'utf8')),f);
const admin=fs.readFileSync('assets/admin.js','utf8');
assert.ok(admin.includes('Complete the listing before review or publishing'));
assert.ok(admin.includes('at least 3 key responsibilities'));
const sql=fs.readFileSync('supabase/008_fill_job_details.sql','utf8');
assert.ok(sql.includes('incomplete_published_jobs'));
console.log('Job details complete tests passed: 47 jobs, no placeholder');
