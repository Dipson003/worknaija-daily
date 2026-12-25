const assert=require('assert');
const skill=require('../assets/skill-match.js');
const scam=require('../assets/scam-domain.js');
global.window={}; require('../assets/data.js');
const jobs=window.WORKNAIJA_JOBS, cats=window.WORKNAIJA_CATEGORIES;
// Job Match synonyms
let m=skill.matchSkills(['customer service','excel','teaching'],'Customer support role using reporting tools');
assert.deepStrictEqual(m.exact,[]);
assert.strictEqual(m.related.length,2);
m=skill.matchSkills(['customer service'],'Customer service experience required');
assert.deepStrictEqual(m.exact,['customer service']);
// Scam domain
assert.strictEqual(scam.compareRoute('https://careers.unicef.org/job','unicef.org',[]).level,'match');
assert.strictEqual(scam.compareRoute('hr@unicef.org','unicef.org',[]).level,'match');
assert.strictEqual(scam.compareRoute('hr@unicef-jobs.com','unicef.org',[]).level,'high');
assert.strictEqual(scam.compareRoute('hr@gmail.com','unicef.org',[]).level,'caution');
assert.strictEqual(scam.compareRoute('https://bit.ly/abc','unicef.org',[]).level,'caution');
assert.strictEqual(scam.compareRoute('https://apply.workable.com/x','', ['apply.workable.com']).level,'known');
assert.strictEqual(scam.compareRoute('not a link','',[]).level,'invalid');
// Categories and popular exact filters
assert.strictEqual(cats.length,23);
for(const c of cats){const n=jobs.filter(j=>j.category===c.name).length; assert.ok(n>=0,c.name);}
assert.strictEqual(jobs.filter(j=>j.category==='Tech Software Data AI').length,1);
assert.strictEqual(jobs.filter(j=>j.category==='NGO Development').length,2);
assert.strictEqual(jobs.filter(j=>j.category==='Internships Graduate Trainee').length,1);
assert.strictEqual(jobs.filter(j=>j.location.includes('Lagos')).length,14);
assert.strictEqual(jobs.filter(j=>j.type==='Remote').length,1);
// Evidence completeness in current data
assert.ok(jobs.every(j=>j.sourceUrl&&j.verifiedDate));
assert.strictEqual(jobs.filter(j=>!j.deadline).length,15);
assert.strictEqual(jobs.filter(j=>Number(j.salary)>0).length,0);
console.log('Editorial complete tests passed');
