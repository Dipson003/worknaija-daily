'use strict';
const {SITE,esc,fetchJobs,jobUrl,groups,expired,employerProfiles}=require('./_lib/seo');
const {fetchEmployers}=require('./_lib/employers');
const {fetchLabourNews,storyUrl}=require('./_lib/labour-news');
const pages=['/','/jobs','/categories','/tools','/graduate-nysc','/government-tracker','/job-match','/salary-intelligence','/scam-checker','/employers','/verification','/cv-studio','/prepare-interview','/post-job','/privacy','/labour-news'];
module.exports=async(req,res)=>{
 res.setHeader('Content-Type','application/xml; charset=utf-8');
 res.setHeader('Cache-Control','public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
 if(req.method&&req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
 const jobs=await fetchJobs(), live=jobs.filter(j=>!expired(j)), g=groups(jobs), today=new Date().toISOString().slice(0,10);
 const urls=[];
 pages.forEach(p=>urls.push({loc:SITE+p,lastmod:today}));
 for(const group of g.cats.values())if(group.jobs.length>=3)urls.push({loc:`${SITE}/category/${group.slug}`,lastmod:today});
 for(const group of g.locs.values())if(group.jobs.length>=3)urls.push({loc:`${SITE}/location/${group.slug}`,lastmod:today});
 live.forEach(j=>urls.push({loc:jobUrl(j),lastmod:String(j.updatedAt||j.verifiedDate||today).slice(0,10)}));
 const {employers,history}=await fetchEmployers(); employerProfiles(jobs,employers,history).filter(p=>p.openCount>0||p.profileStatus!=='active').forEach(p=>urls.push({loc:`${SITE}/employers/${encodeURIComponent(p.slug)}`,lastmod:String(p.updatedAt||p.lastChecked||today).slice(0,10)}));
 const stories=await fetchLabourNews(); stories.forEach(st=>urls.push({loc:storyUrl(st),lastmod:String(st.updatedAt||st.publishedAt||today).slice(0,10)}));
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>`  <url><loc>${esc(u.loc)}</loc><lastmod>${esc(u.lastmod)}</lastmod></url>`).join('\n')+'\n</urlset>\n';
 if(req.method==='HEAD')return res.status(200).end();
 return res.status(200).send(xml);
};
