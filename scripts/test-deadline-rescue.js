const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const seo=require('../api/_lib/seo');
const tracker=require('../assets/tracker.js');
// Nigeria calendar: fixed now 28 Dec 2026 06:31 WAT = 05:31 UTC
const now=new Date('2026-12-28T05:31:00Z');
assert.strictEqual(tracker.deadlineDiffDays('2026-12-28',now),0);
assert.strictEqual(tracker.deadlineDiffDays('2026-12-29',now),1);
assert.strictEqual(tracker.deadlineDiffDays('2026-12-30',now),2);
assert.strictEqual(tracker.deadlineDiffDays('2026-12-27',now),-1);
assert.strictEqual(tracker.isClosing48('2026-12-28',now),true);
assert.strictEqual(tracker.isClosing48('2026-12-29',now),true);
assert.strictEqual(tracker.isClosing48('2026-12-30',now),false);
assert.strictEqual(tracker.isClosing48('2026-12-27',now),false);
assert.strictEqual(tracker.isClosing48('',now),false);
assert.strictEqual(tracker.isClosing48(null,now),false);
// Share text honesty: salary only if stated, deadline only if stated, clean URL, encoded
const base={title:'Cleaner & Helper',company:'Toasties Limited',location:'Ikoyi, Lagos',slug:'cleaner-toasties',salaryDisplay:'Salary not stated',deadline:'2026-12-29',verifiedDate:'2026-12-28'};
let href=seo.whatsappShare(base);
assert.ok(href.startsWith('https://wa.me/?text='));
let text=decodeURIComponent(href.split('?text=')[1]);
assert.ok(text.includes('Cleaner & Helper at Toasties Limited'));
assert.ok(text.includes('Location: Ikoyi, Lagos'));
assert.ok(!/Pay:/.test(text),'no invented salary');
assert.ok(text.includes('Deadline: 29 Dec 2026'));
assert.ok(text.includes('Checked on WorkNaija Daily: 28 Dec 2026'));
assert.ok(text.startsWith('https://worknaija-daily.vercel.app/jobs/cleaner-toasties?s='+seo.SHARE_VERSION+'\n'),'versioned link first for WhatsApp preview');
assert.ok(!href.includes(' '),'share href encoded');
const paid=seo.whatsappShare({...base,salaryDisplay:'₦80,000 per month',deadline:''});
text=decodeURIComponent(paid.split('?text=')[1]);
assert.ok(text.includes('Pay: ₦80,000 per month'));
assert.ok(!/Deadline:/.test(text),'no invented deadline');
// Wiring on all three surfaces
const job=fs.readFileSync(path.join(root,'assets/job.js'),'utf8');
assert.ok(job.includes('wa.me/?text=')&&job.includes('mobileApplyBar')&&job.includes('waShareBar'));
const roadmap=fs.readFileSync(path.join(root,'assets/roadmap.js'),'utf8');
assert.ok(roadmap.includes("edition==='48h'")&&roadmap.includes('rmClosing48'));
assert.ok(roadmap.includes('WorkNaijaSupabase.fetchPublishedJobs'),'DB refresh global');
const find=fs.readFileSync(path.join(root,'find-jobs.html'),'utf8');
assert.ok(find.includes('data-rm-edition="48h"')&&find.includes('Closing in 48 hours'));
const tpl=require('../api/_lib/find-jobs-template');
assert.ok(tpl.includes('data-rm-edition="48h"'),'SSR template in sync');
const trackerJs=fs.readFileSync(path.join(root,'assets/tracker.js'),'utf8');
assert.ok(trackerJs.includes('trkClosing')&&trackerJs.includes('Saved jobs closing in 48 hours'));
const seoJs=fs.readFileSync(path.join(root,'api/_lib/seo.js'),'utf8');
assert.ok(seoJs.includes('Share on WhatsApp')&&seoJs.includes('mobileApplyBar'));
// Sticky bar regression: short Apply label, grid row, no width:100% crush
assert.ok(seoJs.includes('mobileApplyMeta')&&seoJs.includes('mobileApplyBtn')&&seoJs.includes('>Apply ↗</a>'),'SSR sticky bar short apply');
assert.ok(job.includes('mobileApplyMeta')&&job.includes('mobileApplyBtn'),'client sticky bar classes');
const jobCss=fs.readFileSync(path.join(root,'assets/job-editorial.css'),'utf8');
assert.ok(jobCss.includes('grid-template-columns:minmax(0,1fr) auto auto'),'sticky grid');
assert.ok(jobCss.includes('.mobileApplyBar .mobileApplyBtn')&&jobCss.includes('width:auto!important'),'apply not full width in bar');
assert.ok(jobCss.includes('text-overflow:ellipsis')&&jobCss.includes('min-height:44px'),'ellipsis and 44px targets');
assert.ok(jobCss.includes('bottom:calc(86px + env(safe-area-inset-bottom))'),'above dock');
// Homepage untouched by this step
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.ok(!index.includes('waShare')&&!index.includes('trkClosing'));
console.log('Deadline rescue tests passed: Lagos 48h logic, honest WhatsApp text, /jobs chip, tracker strip, homepage untouched');
