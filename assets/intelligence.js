
(function(){
 const jobs=(window.WORKNAIJA_JOBS||[]).filter(j=>!(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date()));
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const numeric=j=>/\d/.test(j.salaryDisplay||'')&&!/grade level/i.test(j.salaryDisplay||'');
 const stated=jobs.filter(numeric);
 const notStated=jobs.filter(j=>/salary not stated/i.test(j.salaryDisplay||''));
 const qualitative=jobs.length-stated.length-notStated.length;
 const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
 set('salaryTotal',jobs.length);set('salaryNumeric',stated.length);set('salaryNotStated',notStated.length);set('salaryQualitative',qualitative);
 const body=document.getElementById('salaryRows');
 if(body){body.innerHTML=stated.map(j=>`<tr><td><a href="${j.slug?'/jobs/'+encodeURIComponent(j.slug):'/job?id='+encodeURIComponent(j.id)}">${esc(j.title)}</a><br><small>${esc(j.company)}</small></td><td>${esc(j.location)}</td><td>${esc(j.category)}</td><td><b>${esc(j.salaryDisplay)}</b></td><td>${j.deadline?esc(j.deadline):'Deadline not stated'}</td><td>${esc((()=>{try{return new URL(j.sourceUrl||j.applyUrl).hostname.replace(/^www\./,'')}catch(e){return 'Not confirmed'}})())}</td></tr>`).join('')||'<tr><td colspan="6">No numeric salary is stated in the current checked listings.</td></tr>';}
 const cats=document.getElementById('salaryCategories');
 if(cats){const map={};jobs.forEach(j=>{map[j.category]=map[j.category]||{total:0,stated:0};map[j.category].total++;if(numeric(j))map[j.category].stated++});
 cats.innerHTML=Object.entries(map).sort((a,b)=>b[1].total-a[1].total).map(([name,v])=>`<article class="intelCard"><h3>${esc(name)}</h3><div class="transBar"><i style="width:${v.total?Math.round(v.stated/v.total*100):0}%"></i></div><b>${v.stated} of ${v.total}</b> listings state a numeric amount.</article>`).join('');}
 // Scam checker
 const checks=[...document.querySelectorAll('[data-risk-points]')];
 const box=document.getElementById('riskBox');
 function renderRisk(){
  if(!box)return;
  let score=checks.filter(c=>c.checked).reduce((n,c)=>n+Number(c.dataset.riskPoints||0),0);
  const hard=checks.some(c=>c.checked&&c.dataset.hard==='1');
  const any=checks.some(c=>c.checked);let level=!any?'neutral':hard||score>=6?'high':score>=3?'caution':'low';
  box.dataset.risk=level;
  const title=level==='neutral'?'Tick anything they asked for.':level==='high'?'High risk. Stop and verify independently.':level==='caution'?'Caution. Verify before you apply.':'No major red flag selected.';
  const text=level==='neutral'?'Nothing is checked yet, so this is not an all-clear. The checker runs on this device; only the separate report form sends a report.':level==='high'?'Do not pay any fee and do not send BVN, OTP, bank details or ID copies. Find the employer official careers page yourself and confirm the vacancy there. If it is not there, treat the offer as unsafe.':level==='caution'?'Open the employer official website yourself, compare the vacancy, domain, deadline and application route, and ask for salary and process in writing before sharing documents.':'Still apply only through the official employer route and keep checking salary, deadline and licence requirements on the vacancy page.';
  box.innerHTML=`<h3>${title}</h3><p>${text}</p><p><b>Red flag score:</b> ${score}. This checker is guidance only. It cannot prove an employer is genuine.</p>`;
 }
 checks.forEach(c=>c.addEventListener('change',renderRisk));renderRisk();
 const btn=document.getElementById('urlCheckBtn'),input=document.getElementById('urlCheckInput'),out=document.getElementById('urlCheckOut');
 const domainInput=document.getElementById('employerDomainInput');
 const knownHosts=[...new Set(jobs.map(j=>{try{return new URL(j.sourceUrl).hostname.replace(/^www\./,'')}catch(e){return ''}}).filter(Boolean))];
 const hostList=document.getElementById('knownSourceDomains');
 if(hostList)hostList.innerHTML=knownHosts.map(h=>'<option value="'+esc(h)+'"></option>').join('');
 if(btn&&input&&out){btn.addEventListener('click',()=>{
  const raw=input.value.trim();
  if(!raw){out.innerHTML='<li>Paste the application link or recruiter email first.</li>';return;}
  const notes=[];
  const low=raw.toLowerCase();
  if(/(fee|payment|deposit|training|medical|visa|slot|guaranteed)/.test(low))notes.push('Money or guaranteed-slot language. Do not pay to apply.');
  const result=window.WN_SCAM_DOMAIN?window.WN_SCAM_DOMAIN.compareRoute(raw,domainInput?domainInput.value:'',knownHosts):{notes:['Domain checker could not load. Compare the domain with the employer website yourself.']};
  out.innerHTML=notes.concat(result.notes).map(n=>'<li>'+esc(n)+'</li>').join('');
 });}
 // Report a WorkNaija listing: real form backed by Supabase reports table.
 const reportForm=document.getElementById('listingReportForm');
 if(reportForm){
  const select=document.getElementById('reportJobSelect'),msg=document.getElementById('reportFormMsg');
  let reportJobs=jobs;
  const wantedSlug=new URLSearchParams(location.search).get('job')||'';
  const fillReportJobs=list=>{
    reportJobs=list;
    if(select){select.innerHTML='<option value="">Choose the listing</option>'+list.map(j=>'<option value="'+esc(j.slug||j.id)+'">'+esc(j.title)+' at '+esc(j.company)+' ('+esc(j.location)+')</option>').join('');
      if(wantedSlug&&list.some(j=>j.slug===wantedSlug))select.value=wantedSlug;}
  };
  fillReportJobs(jobs);
  if(window.WorkNaijaSupabase&&window.WorkNaijaSupabase.fetchPublishedJobs){
    window.WorkNaijaSupabase.fetchPublishedJobs().then(list=>{if(list&&list.length)fillReportJobs(list);}).catch(()=>{});
  }
  reportForm.addEventListener('submit',async e=>{
   e.preventDefault();
   const job=reportJobs.find(j=>String(j.slug||j.id)===String(select.value));
   const reason=document.getElementById('reportReason').value;
   const details=document.getElementById('reportDetails').value.trim();
   const email=document.getElementById('reportEmail').value.trim();
   if(!job){msg.textContent='Choose the WorkNaija listing you are reporting.';select.focus();return;}
   if(!reason){msg.textContent='Choose what is wrong with the listing.';return;}
   if(details.length<10){msg.textContent='Add a short detail, at least 10 characters. Say what they asked for or what looks wrong. Do not paste BVN, OTP, bank details or ID numbers.';return;}
   if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.textContent='That email address does not look complete. Correct it or leave it blank.';return;}
   const db=window.WorkNaijaSupabase;
   if(!db){msg.textContent='Report sending is not available on this page right now. Use the email report option below.';return;}
   const button=reportForm.querySelector('button[type="submit"]');button.disabled=true;msg.textContent='Sending report…';
   try{
    const configured=await db.isConfigured();
    if(!configured)throw new Error('reports are not switched on yet');
    const result=await db.reportScam(job,details,{reason:reason,reporterEmail:email||null});
    msg.textContent='Report sent for review. Reference '+String(result.id).slice(0,8).toUpperCase()+'. Do not pay any fee or send sensitive details.';
    reportForm.reset();
   }catch(err){
    msg.textContent='Your report could not be sent ('+(err.message||'network error')+'). Nothing was submitted. Use the email report option below, and do not pay any fee or send sensitive details.';
   }finally{button.disabled=false;}
  });
 }
})();
