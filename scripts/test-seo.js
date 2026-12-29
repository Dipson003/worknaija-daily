'use strict';
const assert=require('assert');const fs=require('fs');const path=require('path');
const seo=require('../api/_lib/seo');
(async()=>{
 const jobs=await seo.fetchJobs(); assert.strictEqual(jobs.length,47,'expected 47 jobs');
 assert.strictEqual(jobs.filter(j=>!j.posted).length,0,'posted dates missing');
 for(const j of jobs){const h=seo.renderJob(j,jobs);assert(h.includes(j.title));assert(h.includes('/'+j.slug+'.jpg')&&h.includes('/og/job/'),j.title+' dynamic OG jpg');assert(h.includes('twitter:image'));assert(seo.expired(j)?h.includes('noindex,follow'):h.includes('application/ld+json'),j.title+' schema/expired rule');assert(h.includes('/jobs/'+j.slug));assert(!/See the official employer advert/i.test(h),j.title+' placeholder');assert(h.includes('Key responsibilities')&&h.includes('Requirements')&&h.includes('Qualifications')&&h.includes('Benefits'),j.title+' sections');}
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
 console.log('SEO tests passed: 47 jobs, landing index rules, bundles exact order, clean links, PNG OG');
})().catch(e=>{console.error(e);process.exit(1)});
