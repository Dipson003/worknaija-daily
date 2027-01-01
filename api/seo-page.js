'use strict';
const {fetchJobs,renderJob,renderLanding,renderFindJobs,groups,slugify,expired,jobUrl,employerProfiles,renderEmployer,renderEmployersIndex}=require('./_lib/seo');
const {fetchEmployers,fetchEmployerForJob}=require('./_lib/employers');
const {fetchLabourNews,renderIndex,renderStory}=require('./_lib/labour-news');
module.exports=async(req,res)=>{
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Cache-Control','public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
 if(req.method&&req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
 const kind=String(req.query.kind||''),slug=slugify(req.query.slug||'');
 let html=null;
 if(kind==='labour-index'||kind==='labour-story'){
  const stories=await fetchLabourNews();
  if(kind==='labour-index')html=renderIndex(stories);
  else{const story=stories.find(x=>x.slug===slug); if(story){const jobs=(await fetchJobs()).filter(j=>!expired(j)); html=renderStory(story,stories,jobs);}}
 } else {
 const jobs=await fetchJobs();
 if(kind==='findjobs'){html=renderFindJobs(jobs,req.query||{});}
 else if(kind==='jobs'){const job=jobs.find(j=>j.slug===slug); if(job){const sv=String(req.query.s||'');const ogUrl=/^[a-z0-9-]{1,20}$/i.test(sv)?jobUrl(job)+'?s='+sv:undefined;const employer=await fetchEmployerForJob(job);html=renderJob(job,jobs,{ogUrl,employer});}}
 else if(kind==='employers-index'||kind==='employer'){const {employers,history}=await fetchEmployers();const profiles=employerProfiles(jobs,employers,history);if(kind==='employers-index')html=renderEmployersIndex(profiles);else{const profile=profiles.find(x=>x.slug===slug);if(profile)html=renderEmployer(profile);}}
 else if(kind==='category'||kind==='location'){const g=groups(jobs);const group=(kind==='category'?g.cats:g.locs).get(slug); if(group)html=renderLanding(kind,group,g);}
 }
 if(!html)return res.status(404).send('<!doctype html><title>Not found | WorkNaija Daily</title><meta name="robots" content="noindex,follow"><h1>Page not found</h1><p><a href="/jobs">Browse current jobs</a></p>');
 if(req.method==='HEAD')return res.status(200).end();
 return res.status(200).send(html);
};
