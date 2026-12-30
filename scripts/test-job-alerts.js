const assert=require('assert'),fs=require('fs');const {matchJobs}=require('../api/_lib/alert-match');
const now=new Date('2026-12-30T08:00:00Z');
const jobs=[{title:'Sales',location:'Lekki, Lagos',category:'Sales Marketing',deadline:'2027-01-02',created_at:'2026-12-30T07:00:00Z'},{title:'Driver',location:'Ibadan',category:'Logistics',deadline:'2027-01-20',created_at:'2026-12-30T07:00:00Z'},{title:'Old',location:'Lagos',category:'Sales Marketing',deadline:'2027-01-02',created_at:'2026-12-20T07:00:00Z'}];
assert.strictEqual(matchJobs(jobs,{location:'Lagos',category:'Sales Marketing',frequency:'daily'},now).length,1);
assert.strictEqual(matchJobs(jobs,{location:'Lagos',category:'Sales Marketing',frequency:'closing-3'},now).length,2);
const html=fs.readFileSync(__dirname+'/../find-jobs.html','utf8');
['job-alerts','Send me jobs','Closing in 3 days','Pay. Closing date. Apply link.'].forEach(s=>assert(html.includes(s),s));
console.log('Job alerts tests passed');
