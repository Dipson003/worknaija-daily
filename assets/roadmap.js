(function(){
const jobs=window.WORKNAIJA_JOBS||[], $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nice=v=>v?new Date(v+'T00:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}) :'Deadline not stated';
const status=j=>{if(j.deadline&&new Date(j.deadline+'T23:59:59')<new Date())return['🔴 Expired','rmRed'];return j.sourceUrl&&j.verifiedDate?['🟢 Checked listing','rmGreen']:['🟡 Check incomplete','rmAmber']};
const href=j=>'job.html?id='+encodeURIComponent(j.id);
const host=j=>{try{return new URL(j.sourceUrl||j.applyUrl).hostname.replace(/^www\./,'')}catch(e){return 'Source not confirmed'}};const card=j=>{const s=status(j);return `<article class="rmJob"><span class="rmStatus ${s[1]}">${s[0]}</span><h3><a href="${href(j)}">${esc(j.title)}</a></h3><p><b>${esc(j.company)}</b></p><p>${esc(j.location)} · ${esc(j.type)} · ${esc(j.workMode)}</p><p>${esc(/salary not stated/i.test(j.salaryDisplay||'')?'Pay not stated':(j.salaryDisplay||'Pay not stated'))}</p><div class="evidenceLine"><span><b>${j.verifiedDate?'Checked '+esc(nice(j.verifiedDate)):'Checked date not recorded'}</b> · ${j.deadline?'Closes '+esc(nice(j.deadline)):'Deadline not stated'}</span></div><a class="btn" href="${href(j)}">View job →</a></article>`};
const text=j=>[j.title,j.company,j.location,j.category,j.type,j.workMode,j.experience,j.education,j.licence,(j.requirements||[]).join(' '),(j.qualifications||[]).join(' ')].join(' ').toLowerCase();
/* Filters */
const locSel=$('#rmLocation'),catSel=$('#rmCategory');
if(locSel){[...new Set(jobs.map(j=>j.location.split(',')[0].trim()))].sort().forEach(v=>locSel.insertAdjacentHTML('beforeend',`<option>${esc(v)}</option>`))}
if(catSel){const all=(window.WORKNAIJA_CATEGORIES||[]).map(c=>c.name);const extra=[...new Set(jobs.map(j=>j.category))].filter(v=>!all.includes(v));[...all,...extra].forEach(v=>{const n=jobs.filter(j=>j.category===v).length;catSel.insertAdjacentHTML('beforeend',`<option value="${esc(v)}">${esc(v)} (${n})</option>`)})}
function salaryBand(j,band){const numeric=jobs.filter(x=>Number(x.salary)>0).length;if(!(numeric>=10&&numeric/jobs.length>=0.25))return true;if(!band)return true;if(band==='stated')return !/not stated/i.test(j.salaryDisplay||'');if(band==='unstated')return /not stated/i.test(j.salaryDisplay||'');const n=Number(j.salary||0);if(!n)return false;const[a,b]=band.split('-').map(Number);return n>=a&&(!b||n<=b)}
function runFilters(){const out=$('#rmFilterResults');if(!out)return;const loc=locSel.value,cat=catSel.value,sal=$('#rmSalary').value,qual=$('#rmQual').value,exp=$('#rmExp').value,mode=$('#rmMode').value,dead=$('#rmDeadline').value,nysc=$('#rmNysc').value;
 const list=jobs.filter(j=>(!loc||j.location.includes(loc))&&(!cat||j.category===cat)&&salaryBand(j,sal)&&(!qual||text(j).includes(qual))&&(!exp||text(j).includes(exp))&&(!mode||j.workMode.toLowerCase().includes(mode)||j.type.toLowerCase().includes(mode))&&(!dead||(j.deadline&&new Date(j.deadline)<=new Date(Date.now()+Number(dead)*864e5)))&&(!nysc||(nysc==='mentioned'?/nysc/.test(text(j)):/graduate|trainee|entry|junior|associate/.test(text(j)))));
 $('#rmFilterCount').textContent=list.length+' of '+jobs.length+' current listings match.';
 out.innerHTML=list.length?list.map(card).join(''):'<p class="rmNote">No current listing matches all those filters. Remove one filter and try again.</p>'}
['rmLocation','rmCategory','rmSalary','rmQual','rmExp','rmMode','rmDeadline','rmNysc'].forEach(id=>document.getElementById(id)?.addEventListener('change',runFilters));runFilters();
/* Graduate NYSC */
const grad=jobs.filter(j=>j.category==='Internships Graduate Trainee'||/graduate trainee|management trainee|entry.level|junior|intern/i.test(j.title+' '+j.experience)||/^associate\b/i.test(j.title));
const gn=$('#rmGraduate');if(gn)gn.innerHTML=grad.length?grad.map(card).join(''):'<p class="rmNote">No graduate listing in the current checked set.</p>';
const gc=$('#rmGraduateCount');if(gc)gc.textContent=grad.length+' current listings look graduate, trainee, entry-level, junior, associate or intern from the employer wording. NYSC is shown only where the employer mentions it; WorkNaija does not invent NYSC eligibility.';
/* Government tracker */
const gov=jobs.filter(j=>j.category==='Government Public Service'||/kaduna state|zamfara state|federal|state government/i.test(j.company+' '+j.location));
const gv=$('#rmGov');if(gv)gv.innerHTML=gov.length?gov.map(card).join(''):'<p class="rmNote">No government listing in the current set.</p>';
/* Saved jobs, device only */
const savedWrap=$('#rmSaved');
if(savedWrap){let savedIds=[];try{savedIds=JSON.parse(localStorage.getItem('worknaijaSavedJobs')||'[]').map(String)}catch(e){}
 const saved=jobs.filter(j=>savedIds.includes(String(j.id)));
 savedWrap.innerHTML=saved.length?saved.map(card).join(''):'<p class="rmNote">No jobs saved in this browser yet. Open a listing and tap Save job. Saved jobs are not synced to an account.</p>';}
/* Job match */
$('#rmMatchForm')?.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const skills=String(f.skills||'').toLowerCase().split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
 const scored=jobs.map(j=>{const t=text(j);let score=35;const why=[],gap=[];
  const m=window.WN_SKILL_MATCH?window.WN_SKILL_MATCH.matchSkills(skills,t):{exact:skills.filter(s=>t.includes(s)),related:[]};const hits=m.exact;if(hits.length){score+=Math.min(30,hits.length*10);why.push('Your stated skills appear in the advert: '+hits.join(', '))}if(m.related.length){score+=Math.min(18,m.related.length*6);why.push('Related wording in the advert: '+m.related.map(r=>r.skill+' / '+r.advertTerm).join(', ')+'. Related wording is not proof of the same skill')}if(skills.length&&!hits.length&&!m.related.length)gap.push('None of your listed skills or named related terms appear in the advert');
  if(f.location&&j.location.toLowerCase().includes(String(f.location).toLowerCase())){score+=10;why.push('Location matches '+f.location)}else if(f.location)gap.push('Location is '+j.location+', not '+f.location);
  if(f.qualification&&t.includes(String(f.qualification).toLowerCase())){score+=10;why.push('Qualification wording matches: '+f.qualification)}else if(f.qualification)gap.push('Advert asks: '+(j.education||'qualification not stated'));
  if(/nysc/.test(t))why.push('NYSC is mentioned by the employer; read the exact requirement');else gap.push('NYSC not mentioned in the advert, so eligibility is unconfirmed, not guaranteed');
  if(f.salary){if(Number(j.salary)>=Number(f.salary)){score+=10;why.push('Stated salary meets your minimum')}else gap.push('Salary is “'+(j.salaryDisplay||'not stated')+'”, so your minimum cannot be confirmed')}
  if(j.licence)gap.push('Licence gate: '+j.licence);
  return{j,score:Math.max(5,Math.min(97,score)),why,gap}}).sort((a,b)=>b.score-a.score).slice(0,5);
 $('#rmMatchResults').innerHTML=scored.map(x=>`<article class="rmJob rmMatch"><div class="rmMatchScore">${x.score}%</div><h3><a href="${href(x.j)}">${esc(x.j.title)}</a></h3><p><b>${esc(x.j.company)}</b> · ${esc(x.j.location)}</p><p>${esc(x.j.salaryDisplay||'Salary not stated')} · ${x.j.deadline?'Deadline '+esc(nice(x.j.deadline)):'Deadline not stated'}</p><b>Why</b><ul>${x.why.map(v=>`<li>${esc(v)}</li>`).join('')||'<li>Base relevance only</li>'}</ul><b>Check or missing</b><ul>${x.gap.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><a class="btn" href="${href(x.j)}">View job →</a></article>`).join('')+'<p class="rmNote rmWide">Score method: base relevance, exact skill words, named related terms at lower weight, location, qualification wording, stated salary and licence/NYSC checks. Related wording is not proof of the same skill. The score is not a promise of shortlisting.</p>'});
})();
