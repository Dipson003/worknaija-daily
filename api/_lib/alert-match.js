'use strict';
const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function matchJobs(jobs,pref={},now=new Date()){
 const loc=norm(pref.location),cat=norm(pref.category),closing=pref.frequency==='closing-3';
 return jobs.filter(j=>{
  if(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<now)return false;
  if(loc&&!norm(j.location).includes(loc))return false;
  if(cat&&!norm(j.category).includes(cat)&&!cat.includes(norm(j.category)))return false;
  if(closing){if(!j.deadline)return false;const days=Math.round((new Date(j.deadline+'T12:00:00Z')-new Date(now.toISOString().slice(0,10)+'T12:00:00Z'))/864e5);if(days<0||days>3)return false;}
  else{const t=new Date(j.created_at||j.posted_at||j.verified_at||0);if(!(t>new Date(now-864e5)))return false;}
  return true;
 }).slice(0,10);
}
module.exports={matchJobs};
