(function(){
const jobs=window.WORKNAIJA_JOBS||[], $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nice=v=>v?new Date(v+'T00:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}):'Open until filled';
const days=j=>j.deadline?Math.ceil((new Date(j.deadline+'T23:59:59')-new Date())/864e5):null;
const isGov=j=>j.category==='Government Public Service'||/state government|state universal|federal|local government|\blga\b|ministry|commission|teaching hospital|federal university/i.test(j.company+' '+j.location+' '+j.title);
function lane(j){const t=(j.company+' '+j.location+' '+j.title).toLowerCase();
 if(/local government|\blga\b|local council/.test(t))return'Local';
 if(/federal|abuja.*federal|federal capital/.test(t)&&!/state/.test(t))return'Federal';
 return'State';}
const gov=jobs.filter(isGov).map(j=>({...j,_lane:lane(j)}));
const stateOf=j=>(j.location||'').split(',')[0].replace(/\s+State$/i,'').trim();
function status(j){const d=days(j);if(d!==null&&d<0)return['🔴 Expired','expired'];
 if(d!==null&&d<=14)return['⏰ Closing in '+d+(d===1?' day':' days'),'soon'];
 return j.verifiedEmployer&&j.sourceUrl?['🟢 Verified official route','verified']:['🟡 Unconfirmed','soon'];}
function card(j){const s=status(j),req=(j.requirements||[]).join(' ');
 const gate=/nysc/i.test(req)?'NYSC mentioned by employer':(j.licence||'See advert');
 return `<article class="govCard"><div class="govBadges"><span class="govBadge">${esc(j._lane)} lane</span><span class="govBadge ${s[1]}">${esc(s[0])}</span><span class="govBadge">${esc(j.category)}</span></div>
 <h4><a href="job.html?id=${encodeURIComponent(j.id)}">${esc(j.title)}</a></h4><p class="govEmployer">${esc(j.company)}</p>
 <p class="govSummary">${esc(j.summary||'')}</p>
 <dl class="govMeta"><div><dt>Location</dt><dd>${esc(j.location)}</dd></div><div><dt>Deadline</dt><dd><b>${esc(nice(j.deadline))}</b></dd></div>
 <div><dt>Pay / grade</dt><dd>${esc(j.salaryDisplay||'Salary not stated')}</dd></div><div><dt>Qualification</dt><dd>${esc(j.education||'See advert')}</dd></div>
 <div><dt>NYSC / licence</dt><dd>${esc(gate)}</dd></div><div><dt>Last checked</dt><dd>${esc(nice(j.verifiedDate))}</dd></div></dl>
 <div class="govActions"><a class="primary" href="job.html?id=${encodeURIComponent(j.id)}">View job and verification →</a>${j.applyUrl?`<a class="ghost" href="${esc(j.applyUrl)}" target="_blank" rel="noopener">Official portal ↗</a>`:''}${j.sourceUrl&&j.sourceUrl!==j.applyUrl?`<a class="ghost" href="${esc(j.sourceUrl)}" target="_blank" rel="noopener">Official source ↗</a>`:''}</div></article>`;}
const lanes={
 Federal:{desc:'Federal Civil Service Commission, federal agencies, federal universities and teaching hospitals. Only listed when an official federal source confirms the vacancy is open.',watch:['Federal Civil Service Commission','Federal agencies','Federal universities','Teaching hospitals','Paramilitary and uniformed services']},
 State:{desc:'State civil service commissions, state agencies, SUBEBs, state universities and hospitals. Lagos, Ogun and Oyo are watched closely, with every other state included when verified.',watch:['Lagos State','Ogun State','Oyo State','Kaduna State','Zamfara State','All 36 states + FCT']},
 Local:{desc:'Local government and LGA recruitment only through official state or LGA routes. This is the lane scammers abuse most, so the bar is highest here.',watch:['LGA service commissions','Primary healthcare','Basic education','Never pay for a slot']}};
let activeLane='All';
const stateSel=$('#govState');[...new Set(gov.map(stateOf))].sort().forEach(v=>stateSel?.insertAdjacentHTML('beforeend',`<option>${esc(v)}</option>`));
function filtered(){const q=($('#govSearch')?.value||'').toLowerCase(),st=stateSel?.value||'',win=$('#govDeadline')?.value||'',sort=$('#govSort')?.value||'deadline';
 let list=gov.filter(j=>(activeLane==='All'||j._lane===activeLane)&&(!st||stateOf(j)===st)&&(!q||(j.title+' '+j.company+' '+j.location+' '+j.category).toLowerCase().includes(q))&&(!win||(days(j)!==null&&days(j)>=0&&days(j)<=Number(win))));
 list.sort((a,b)=>sort==='newest'?String(b.posted||'').localeCompare(String(a.posted||'')):String(a.deadline||'9999').localeCompare(String(b.deadline||'9999')));
 return list;}
function render(){const list=filtered(),wrap=$('#govLanes');if(!wrap)return;
 $('#govCount').textContent=list.length+' verified government listing'+(list.length===1?'':'s')+' shown from the current checked set. Empty lanes stay empty until an official source confirms an opening.';
 wrap.innerHTML=Object.keys(lanes).filter(l=>activeLane==='All'||l===activeLane).map(l=>{const items=list.filter(j=>j._lane===l);
  return `<section class="govLane" aria-label="${l} government recruitment"><div class="govLaneHead"><div><h3>${l} Government</h3><p>${lanes[l].desc}</p></div><span class="govLaneCount ${items.length?'':'empty'}">${items.length?items.length+' open':'No verified opening'}</span></div>
  <div class="govWatch">${lanes[l].watch.map(w=>`<span>${esc(w)}</span>`).join('')}</div>
  ${items.length?`<div class="govCards">${items.map(card).join('')}</div>`:`<div class="govEmpty"><b>No verified ${l.toLowerCase()} opening in the current checked set.</b><br>WorkNaija will not copy rumours or WhatsApp flyers into this lane. When an official ${l.toLowerCase()} portal confirms a vacancy, it will appear here with its deadline and source. <a href="/scam-checker#report">Report a suspicious ${l.toLowerCase()} advert →</a></div>`}</section>`;}).join('');}
$$('.govChip').forEach(b=>b.addEventListener('click',()=>{activeLane=b.dataset.lane;$$('.govChip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();}));
['govSearch','govState','govDeadline','govSort'].forEach(id=>document.getElementById(id)?.addEventListener('input',render));
/* Dynamic stats, counted from real listings only */
const open=gov.filter(j=>days(j)===null||days(j)>=0),soon=open.filter(j=>days(j)!==null&&days(j)<=14);
const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
set('#govStatOpen',open.length);set('#govStatSoon',soon.length);
set('#govStatStates',new Set(gov.map(stateOf)).size);
set('#govStatChecked',nice(window.WORKNAIJA_UPDATED));
/* Official portals currently tracked, from verified listing data only */
const portals=[...new Map(gov.filter(j=>j.applyUrl).map(j=>[j.applyUrl,j])).values()];
const pw=$('#govPortals');if(pw)pw.innerHTML=portals.length?portals.map(j=>`<div class="govPortal"><div><b>${esc(j.company)}</b><span>${esc(j.applyUrl)} · deadline ${esc(nice(j.deadline))} · last checked ${esc(nice(j.verifiedDate))}</span></div><a href="${esc(j.applyUrl)}" target="_blank" rel="noopener">Open portal ↗</a></div>`).join(''):'<p class="govEmpty">No official government portal is being tracked in the current checked set.</p>';
render();
})();
