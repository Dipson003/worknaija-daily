'use strict';const {clean,configured,mode,sb,sendEmail,site,token,hash}=require('../_lib/email-alerts');const {matchJobs}=require('../_lib/alert-match');
const esc=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pay=j=>j.salary_display||j.salary_text||(j.salary_min?'₦'+Number(j.salary_min).toLocaleString('en-NG')+(j.salary_max&&j.salary_max!==j.salary_min?' to ₦'+Number(j.salary_max).toLocaleString('en-NG'):'')+' monthly':'Pay not stated');
module.exports=async(req,res)=>{const secret=clean(process.env.CRON_SECRET);if(!secret||req.headers.authorization!=='Bearer '+secret)return res.status(401).json({error:'Unauthorized'});
if(!configured())return res.status(503).json({error:'Alerts are not switched on yet.'});
const jobs=await sb('jobs?status=eq.published&select=id,slug,title,company,location,category,salary_display,salary_text,salary_min,salary_max,deadline,created_at,posted_at,verified_at&order=created_at.desc&limit=200');
const subs=await sb('email_subscribers?status=eq.active&select=id,email,preferences,last_sent_at');
let sent=0,dry=0,skipped=0;const now=new Date();
for(const s of subs){
 if(s.last_sent_at&&new Date(s.last_sent_at)>new Date(now-20*36e5)){skipped++;continue}
 const pref=s.preferences||{};const matched=matchJobs(jobs,pref,now);
 if(!matched.length){skipped++;continue}
 const unsub=token();
 await sb('email_subscribers?id=eq.'+s.id,{method:'PATCH',body:JSON.stringify({unsubscribe_token_hash:hash(unsub),last_sent_at:now.toISOString()})});
 const pick=[pref.location,pref.category].filter(Boolean).join(' ')||'Nigeria';
 const lines=matched.map(j=>j.title+', '+j.company+'\n'+j.location+'\n'+pay(j)+' · '+(j.deadline?'Closes '+j.deadline:'Closing date not stated')+'\n'+site()+'/jobs/'+encodeURIComponent(j.slug||j.id)+'?ref=email-alert');
 const html=matched.map(j=>'<p><b>'+esc(j.title)+', '+esc(j.company)+'</b><br>'+esc(j.location)+'<br>'+esc(pay(j))+' · '+(j.deadline?'Closes '+esc(j.deadline):'Closing date not stated')+'<br><a href="'+site()+'/jobs/'+encodeURIComponent(j.slug||j.id)+'?ref=email-alert">View job</a></p>').join('');
 const foot='You picked '+pick+'. Change choices: '+site()+'/jobs#job-alerts · Unsubscribe: '+site()+'/api/unsubscribe?token='+unsub;
 const out=await sendEmail({to:s.email,subject:matched.length+' '+pick+' jobs '+(pref.frequency==='closing-3'?'closing in 3 days':'today'),text:lines.join('\n\n')+'\n\n'+foot,html:'<h2>'+matched.length+' '+esc(pick)+' jobs</h2>'+html+'<p>You picked '+esc(pick)+'. <a href="'+site()+'/jobs#job-alerts">Change choices</a> · <a href="'+site()+'/api/unsubscribe?token='+unsub+'">Unsubscribe</a></p>'});
 await sb('email_alert_deliveries',{method:'POST',body:JSON.stringify({subscriber_id:s.id,job_ids:matched.map(j=>j.id),provider_message_id:out.id||null,status:out.dryRun?'dry_run':'sent'})});
 out.dryRun?dry++:sent++;
}
return res.status(200).json({ok:true,mode:mode(),subscribers:subs.length,sent,dryRun:dry,skipped})};
