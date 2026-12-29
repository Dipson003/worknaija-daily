'use strict';
const {SITE,esc,fetchJobs,jobUrl,groups,expired,employerProfiles}=require('./_lib/seo');
const {fetchEmployers}=require('./_lib/employers');
const {fetchLabourNews,storyUrl}=require('./_lib/labour-news');
const pages=['/','/jobs','/categories','/tools','/graduate-nysc','/government-tracker','/job-match','/salary-intelligence','/scam-checker','/employers','/verification','/cv-studio','/prepare-interview','/post-job','/privacy','/labour-news'];
module.exports=async(req,res)=>{
 res.setHeader('Content-Type','application/xml; charset=utf-8');
 res.setHeader('Cache-Control','public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
 if(req.method&&req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
 const jobs=await fetchJobs(), live=jobs.filter(j=>!expired(j)), g=groups(jobs);
 const dateOf=v=>String(v||'').slice(0,10), newest=rows=>rows.map(r=>dateOf(r.updatedAt||r.verifiedDate||r.publishedAt)).filter(Boolean).sort().pop();
 const urls=[];
 const stories=await fetchLabourNews();
 pages.forEach(p=>urls.push({loc:SITE+p,lastmod:p==='/'||p==='/jobs'||p==='/employers'?newest(live):p==='/labour-news'?newest(stories):undefined}));
 for(const group of g.cats.values())if(group.jobs.length>=3)urls.push({loc:`${SITE}/category/${group.slug}`,lastmod:newest(group.jobs)});
 for(const group of g.locs.values())if(group.jobs.length>=3)urls.push({loc:`${SITE}/location/${group.slug}`,lastmod:newest(group.jobs)});
 live.forEach(j=>urls.push({loc:jobUrl(j),lastmod:dateOf(j.updatedAt||j.verifiedDate)}));
 const {employers,history}=await fetchEmployers(); employerProfiles(jobs,employers,history).filter(p=>p.openCount>0||p.profileStatus!=='active').forEach(p=>urls.push({loc:`${SITE}/employers/${encodeURIComponent(p.slug)}`,lastmod:dateOf(p.updatedAt||p.lastChecked)}));
 stories.forEach(st=>urls.push({loc:storyUrl(st),lastmod:dateOf(st.updatedAt||st.publishedAt)}));
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...new Map(urls.map(u=>[u.loc,u])).values()].map(u=>`  <url><loc>${esc(u.loc)}</loc>${u.lastmod?`<lastmod>${esc(u.lastmod)}</lastmod>`:''}</url>`).join('\n')+'\n</urlset>\n';
 if(req.method==='HEAD')return res.status(200).end();
 return res.status(200).send(xml);
};
