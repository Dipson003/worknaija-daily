'use strict';
const {fetchJobs,renderJob,renderLanding,renderFindJobs,groups,slugify}=require('./_lib/seo');
module.exports=async(req,res)=>{
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Cache-Control','public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
 if(req.method&&req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
 const kind=String(req.query.kind||''),slug=slugify(req.query.slug||'');
 const jobs=await fetchJobs();
 let html=null;
 if(kind==='findjobs'){html=renderFindJobs(jobs,req.query||{});}
 else if(kind==='jobs'){const job=jobs.find(j=>j.slug===slug); if(job)html=renderJob(job,jobs);}
 else if(kind==='category'||kind==='location'){const g=groups(jobs);const group=(kind==='category'?g.cats:g.locs).get(slug); if(group)html=renderLanding(kind,group);}
 if(!html)return res.status(404).send('<!doctype html><title>Not found | WorkNaija Daily</title><meta name="robots" content="noindex,follow"><h1>Page not found</h1><p><a href="/jobs">Browse current jobs</a></p>');
 if(req.method==='HEAD')return res.status(200).end();
 return res.status(200).send(html);
};
