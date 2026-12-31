const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const {fetchJobs,renderFindJobs}=require('../api/_lib/seo');
(async()=>{
 const jobs=await fetchJobs(); const html=renderFindJobs(jobs,{});
 assert(html.includes('Find jobs')&&!html.includes('Welcome to WorkNaija'),'jobs page not homepage');
 assert((html.match(/class="rmJob[ "]/g)||[]).length>=10,'SSR job cards in initial HTML');
 assert(html.includes('/jobs/'),'real job links');
 assert(html.includes('Newest checked')&&html.includes('Closing soon')&&html.includes('Salary stated only'),'sort/salary controls');
 const facet=renderFindJobs(jobs,{q:'customer care'});
 assert(facet.includes('noindex,follow')&&facet.includes('rel="canonical" href="https://worknaija-daily.vercel.app/jobs"'),'facet noindex canonical /jobs');
 const roadmap=fs.readFileSync(path.join(root,'assets/roadmap.js'),'utf8');
 ['customer care','remote nigeria','awaiting-nysc','didYouMean','data-rm-clear','fetchPublishedJobs','edition'].forEach(s=>assert(roadmap.includes(s),'roadmap '+s));
 const find=fs.readFileSync(path.join(root,'find-jobs.html'),'utf8');
 ['rmSort','rmLicence','rmActiveFilters','SSR_RESULTS'].forEach(s=>assert(find.includes(s),'find-jobs '+s));
 const vercel=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));
 assert(vercel.rewrites.some(r=>r.source==='/jobs'&&r.destination.includes('kind=findjobs')),'vercel /jobs SSR rewrite');
 console.log('Find-faster tests passed: SSR cards, synonyms, sort, zero-result wiring, facet SEO');
})();
