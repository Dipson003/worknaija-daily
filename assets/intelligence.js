
(function(){
 const jobs=window.WORKNAIJA_JOBS||[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const numeric=j=>/\d/.test(j.salaryDisplay||'')&&!/grade level/i.test(j.salaryDisplay||'');
 const stated=jobs.filter(numeric);
 const notStated=jobs.filter(j=>/salary not stated/i.test(j.salaryDisplay||''));
 const qualitative=jobs.length-stated.length-notStated.length;
 const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
 set('salaryTotal',jobs.length);set('salaryNumeric',stated.length);set('salaryNotStated',notStated.length);set('salaryQualitative',qualitative);
 const body=document.getElementById('salaryRows');
 if(body){body.innerHTML=stated.map(j=>`<tr><td><a href="job.html?id=${j.id}">${esc(j.title)}</a><br><small>${esc(j.company)}</small></td><td>${esc(j.location)}</td><td>${esc(j.category)}</td><td><b>${esc(j.salaryDisplay)}</b></td><td>${j.deadline?esc(j.deadline):'Open until filled'}</td></tr>`).join('')||'<tr><td colspan="5">No numeric salary is stated in the current checked listings.</td></tr>';}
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
  let level=hard||score>=6?'high':score>=3?'caution':'low';
  box.dataset.risk=level;
  const title=level==='high'?'🔴 High risk. Stop and verify independently.':level==='caution'?'🟡 Caution. Verify before you apply.':'🟢 No major red flag selected.';
  const text=level==='high'?'Do not pay any fee and do not send BVN, OTP, bank details or ID copies. Find the employer official careers page yourself and confirm the vacancy there. If it is not there, treat the offer as unsafe.':level==='caution'?'Open the employer official website yourself, compare the vacancy, domain, deadline and application route, and ask for salary and process in writing before sharing documents.':'Still apply only through the official employer route and keep checking salary, deadline and licence requirements on the vacancy page.';
  box.innerHTML=`<h3>${title}</h3><p>${text}</p><p><b>Red flag score:</b> ${score}. This checker is guidance only. It cannot prove an employer is genuine.</p>`;
 }
 checks.forEach(c=>c.addEventListener('change',renderRisk));renderRisk();
 const btn=document.getElementById('urlCheckBtn'),input=document.getElementById('urlCheckInput'),out=document.getElementById('urlCheckOut');
 if(btn&&input&&out){btn.addEventListener('click',()=>{const raw=input.value.trim();let notes=[];
  if(!raw){out.textContent='Paste the application link or recruiter email first.';return;}
  const low=raw.toLowerCase();
  if(/@(gmail|yahoo|hotmail|outlook)\./.test(low))notes.push('Free email address. A real employer should normally use its company domain.');
  if(/(bit\.ly|tinyurl|wa\.link|t\.me|telegram|whatsapp)/.test(low))notes.push('Shortened or chat link. It hides or replaces the official application route.');
  if(/(fee|payment|deposit|training|medical|visa|slot|guaranteed)/.test(low))notes.push('Money or guaranteed-slot language. Never pay to apply.');
  if(!notes.length)notes.push('No simple warning sign found in the text. Still compare the domain with the employer official website yourself.');
  out.innerHTML=notes.map(n=>`<li>${esc(n)}</li>`).join('');
 });}
})();
