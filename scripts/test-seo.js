'use strict';
const assert=require('assert');const fs=require('fs');const path=require('path');
const seo=require('../api/_lib/seo');
(async()=>{
 const jobs=await seo.fetchJobs(); assert.strictEqual(jobs.length,47,'expected 47 jobs');
 assert.strictEqual(jobs.filter(j=>!j.posted).length,0,'posted dates missing');
 for(const j of jobs){const h=seo.renderJob(j,jobs);assert(h.includes(j.title));assert(h.includes('/'+j.slug+'.jpg')&&h.includes('/og/job/'),j.title+' dynamic OG jpg');assert(h.includes('twitter:image'));assert(seo.expired(j)?h.includes('noindex,follow'):h.includes('application/ld+json'),j.title+' schema/expired rule');assert(h.includes('/jobs/'+j.slug));assert(!/See the official employer advert/i.test(h),j.title+' placeholder');assert(h.includes('Responsibilities')&&h.includes('Requirements')&&h.includes('Qualifications')&&h.includes('Benefits'),j.title+' sections');}
 const g=seo.groups(jobs);
 for(const [kind,map] of [['category',g.cats],['location',g.locs]])for(const group of map.values()){const h=seo.renderLanding(kind,group);assert.strictEqual(h.includes('noindex,follow'),group.jobs.length<3,`${kind}/${group.slug} index rule`);}
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../assets/bundles/manifest.json'),'utf8'));
 for(const [page,v] of Object.entries(manifest))for(const kind of ['css','js']){const b=v[kind];if(!b)continue;const content=fs.readFileSync(path.join(__dirname,'../assets/bundles',b.name),'utf8');const expected=b.files.map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join(kind==='css'?'\n':'\n;\n')+'\n';assert.strictEqual(content,expected,`${page} ${kind} cascade/order`);}
 for(const page of Object.keys(manifest)){const html=fs.readFileSync(path.join(__dirname,'..',page),'utf8');assert(!/href="[^"]*\.html/.test(html),`${page} has .html internal link`);assert(html.includes('/og.png'),`${page} missing PNG OG`);}
 const png=Buffer.from(require('../api/_lib/og-png'),'base64');assert.strictEqual(png.slice(1,4).toString(),'PNG');
 assert(!fs.existsSync(path.join(__dirname,'../sitemap.xml')),'static sitemap.xml shadows dynamic /api/sitemap');
 const cat=[...g.cats.values()].find(x=>x.jobs.length>=3); const ch=seo.renderLanding('category',cat);
 assert(ch.includes(cat.name+' jobs in Nigeria'),'category heading carries jobs in Nigeria');
 assert(ch.includes('BreadcrumbList')&&ch.includes('/employers/'),'landing breadcrumb + employer links');
 const jh=seo.renderJob(jobs.find(j=>!seo.expired(j)),jobs);
 assert(jh.includes('BreadcrumbList')&&jh.includes('/labour-news'),'job breadcrumb + footer labour link');
 assert(!jh.includes('"value":"undefined"'),'schema identifier never undefined');
 const sm=fs.readFileSync(path.join(__dirname,'../api/sitemap.js'),'utf8');
 assert(!sm.includes('lastmod:today'),'sitemap lastmod is real change date, not today');
 // Salary schema parsing, addressRegion, dedupe, /job redirect, footer hubs
 assert.deepStrictEqual(seo.parseSalary({salary:0,salaryDisplay:'₦300,000 – ₦500,000+ per month negotiable'}),{min:300000,max:500000,currency:'NGN',unit:'MONTH'});
 assert.deepStrictEqual(seo.parseSalary({salary:0,salaryDisplay:'₦250k monthly'}),{min:250000,max:250000,currency:'NGN',unit:'MONTH'});
 assert.strictEqual(seo.parseSalary({salary:0,salaryDisplay:'Salary not stated'}),null);
 assert.strictEqual(seo.addressRegion('Ibadan, Oyo State'),'Oyo');
 assert.strictEqual(seo.addressRegion('Sagamu Interchange, Ogun'),'Ogun');
 assert.strictEqual(seo.addressRegion('Abuja'),'Federal Capital Territory');
 const schemaJob={...jobs.find(j=>!seo.expired(j)),salary:0,salaryMax:0,salaryDisplay:'₦800,000–₦1,000,000/month',location:'Sagamu, Ogun',summary:'Same opening line.',description:'Same opening line. Full description here.'};
 const schema=seo.jobSchema(schemaJob);
 assert.strictEqual(schema.baseSalary.value.minValue,800000,'text salary parsed into schema');
 assert.strictEqual(schema.jobLocation.address.addressRegion,'Ogun','addressRegion in schema');
 assert.strictEqual((schema.description.match(/Same opening line/g)||[]).length,1,'schema description deduped');
 const vercel=JSON.parse(fs.readFileSync(path.join(__dirname,'../vercel.json'),'utf8'));
 assert(vercel.redirects.some(r=>r.source==='/job'&&r.destination==='/jobs'&&r.permanent),'legacy /job 301 to /jobs');
 for(const page of fs.readdirSync(path.join(__dirname,'..')).filter(f=>f.endsWith('.html'))){
   const html=fs.readFileSync(path.join(__dirname,'..',page),'utf8');
   for(const bad of ['/category/medicine-healthcare-nursing-pharmacy','/category/law-legal','/category/remote-worldwide','/category/relocation-sponsorship'])
     assert(!html.includes('href="'+bad+'"'),page+' footer links only live hubs, found '+bad);
 }
 const landing=seo.renderLanding('category',cat,g);
 assert(landing.includes('More places to look')&&landing.includes('Pay is stated on'),'hub copy and cross-links');
 console.log('SEO tests passed: 47 jobs, landing index rules, bundles exact order, clean links, PNG OG');
})().catch(e=>{console.error(e);process.exit(1)});
