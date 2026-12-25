/* Advanced UI V2 preview layer: language, typeahead, filter sheet/chips, saved jobs.
   Job descriptions stay in the employer's original language; only site chrome translates. */
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- Language switch ---------- */
const LANGS={en:'English',pcm:'Pidgin',yo:'Yorùbá',ha:'Hausa',ig:'Igbo'};
const T={
 en:{eyebrow:'Checked on employer websites',h1:'Jobs checked on employer websites. <em>Free to apply.</em>',quote:'',copy:'Nigerian, remote and relocation listings with checked date and deadline shown where stated. Source is inside each job page.',ph:'Title, company or keyword',search:'Search jobs',popular:'Popular:',latest:'Latest jobs',rec:'Latest checked listings',load:'Load more jobs',view:'View job →',allFilters:'⚙ All filters',saved:'♥ Saved',recent:'Recent:',clear:'Clear all',verified:'Checked listings',noJobs:'No jobs match these filters',noJobsP:'Try removing one filter, or save this search on this device.',saveAlert:'Save this search',showJobs:n=>'Show '+n+' job'+(n===1?'':'s')},
 pcm:{eyebrow:'Checked for employer website',h1:'Jobs wey we check for employer website. <em>Apply free.</em>',quote:'',copy:'Nigeria, remote and relocation jobs wey we check for official employer page. No application fee.',ph:'Job title, company or keyword',search:'Search jobs',popular:'People dey search:',latest:'Latest jobs',rec:'Latest checked listings',load:'Load more jobs',view:'See job →',allFilters:'⚙ All filters',saved:'♥ Saved',recent:'Recent:',clear:'Clear all',verified:'Checked listings',noJobs:'No job match these filters',noJobsP:'Remove one filter try again, or save this search for this device.',saveAlert:'Save this search',showJobs:n=>'Show '+n+' job'+(n===1?'':'s')},
 yo:{eyebrow:'Iṣẹ́ tí a ṣàyẹ̀wò lórí ojú-ewé agbanisíṣẹ́',h1:'Iṣẹ́ tí a ṣàyẹ̀wò lórí ojú-ewé agbanisíṣẹ́. <em>Kò sí owó ìforúkọsílẹ̀.</em>',quote:'',copy:'Iṣẹ́ Nàìjíríà, remote àti relocation tí a ṣàyẹ̀wò lórí ojú-ewé agbanisíṣẹ́. Kò sí owó ìforúkọsílẹ̀.',ph:'Orúkọ iṣẹ́, ilé-iṣẹ́ tàbí ọ̀rọ̀',search:'Wá iṣẹ́',popular:'Èyí tí wọ́n ń wá:',latest:'Iṣẹ́ tuntun',rec:'Àwọn iṣẹ́ tó wà lọ́wọ́lọ́wọ́',load:'Fi iṣẹ́ mìíràn hàn',view:'Wo iṣẹ́ →',allFilters:'⚙ Gbogbo àyẹ̀wò',saved:'♥ Tí a fipamọ́',recent:'Èyí tó ṣẹ̀ṣẹ̀:',clear:'Pa gbogbo rẹ́',verified:'Àwọn iṣẹ́ tí a ṣàyẹ̀wò',noJobs:'Kò sí iṣẹ́ tó bá àyẹ̀wò yìí mu',noJobsP:'Yọ àyẹ̀wò kan kúrò, tàbí fipamọ́ ìwádìí yìí sí ẹ̀rọ yìí.',saveAlert:'Fipamọ́ ìwádìí yìí',showJobs:n=>'Fi iṣẹ́ '+n+' hàn'},
 ha:{eyebrow:'Ayyukan da aka tantance a shafukan ma’aikata',h1:'Ayyukan da aka tantance a shafukan ma’aikata. <em>Babu kuɗin nema.</em>',quote:'',copy:'Ayyukan Najeriya, na nesa da na ƙaura da aka tantance a shafukan ma’aikata na hukuma. Babu kuɗin nema.',ph:'Sunan aiki, kamfani ko kalma',search:'Nemo ayyuka',popular:'Ana nema:',latest:'Sabbin ayyuka',rec:'Ayyukan da suke akwai yanzu',load:'Ƙara ayyuka',view:'Duba aiki →',allFilters:'⚙ Duk tacewa',saved:'♥ An ajiye',recent:'Na baya-bayan nan:',clear:'Share duka',verified:'Ayyukan da aka tantance',noJobs:'Babu aikin da ya dace',noJobsP:'Cire tacewa ɗaya, ko ajiye wannan bincike a wannan na’ura.',saveAlert:'Ajiye wannan bincike',showJobs:n=>'Nuna ayyuka '+n},
 ig:{eyebrow:'Ọrụ a kwadoro na peeji onye ọrụ',h1:'Ọrụ a kwadoro na peeji onye ọrụ. <em>Enweghị ụgwọ itinye akwụkwọ.</em>',quote:'',copy:'Ọrụ Naịjirịa, remote na relocation a kwadoro na peeji onye ọrụ gọọmentị. Enweghị ụgwọ itinye akwụkwọ.',ph:'Aha ọrụ, ụlọ ọrụ ma ọ bụ okwu',search:'Chọọ ọrụ',popular:'Ihe a na-achọ:',latest:'Ọrụ ọhụrụ',rec:'Ọrụ dị ugbu a',load:'Budata ọrụ ọzọ',view:'Lee ọrụ →',allFilters:'⚙ Nzacha niile',saved:'♥ Echekwara',recent:'Nke ọhụrụ:',clear:'Hichapụ niile',verified:'Ọrụ a kwadoro',noJobs:'Ọ dịghị ọrụ dabara',noJobsP:'Wepụ otu nzacha, ma ọ bụ chekwaa ọchụchọ a na ngwaọrụ a.',saveAlert:'Chekwaa ọchụchọ a',showJobs:n=>'Gosi ọrụ '+n}
};
let lang=store.get('wn-lang','en'); if(!T[lang])lang='en';
window.WN_T=()=>T[lang];
function applyLang(){
 const t=T[lang]; document.documentElement.lang=lang==='pcm'?'en':lang;
 const set=(sel,html)=>{const el=$(sel); if(el)el.innerHTML=html};
 set('.hero .eyebrow',t.eyebrow); set('.hero h1',t.h1); set('.heroQuote',t.quote); set('.heroCopy',t.copy);
 const q=$('#q'); if(q)q.placeholder=t.ph;
 set('#searchForm .btn',t.search);
 const pop=$('.popularSearches span'); if(pop)pop.textContent=t.popular;
 set('#jobs h2',t.latest); set('#jobs .head .eyebrow',t.rec);
 const lm=$('#loadMoreJobs'); if(lm)lm.textContent=t.load;
 set('.heroBadge',t.verified);
 $$('.langMenu button').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-checked',b.dataset.lang===lang)}); const lc=$('.langCurrent'); if(lc)lc.textContent=LANGS[lang];
 buildChips(); renderRecent();
 if(window.WN_RENDER)window.WN_RENDER();
}
const nav=$('header.top nav');
if(nav){const sw=document.createElement('div');sw.className='langSwitch';
 sw.innerHTML=`<button type="button" class="langToggle" aria-haspopup="menu" aria-expanded="false" aria-label="Language / Èdè / Harshe"><span class="langCurrent">${LANGS[lang]}</span><span class="langArrow" aria-hidden="true">▾</span></button><div class="langMenu" role="menu" hidden>${Object.entries(LANGS).map(([k,v])=>`<button type="button" role="menuitemradio" data-lang="${k}"><span>${v}</span><span class="langCheck" aria-hidden="true">✓</span></button>`).join('')}</div>`;
 nav.after(sw);
 const toggle=sw.querySelector('.langToggle'),menu=sw.querySelector('.langMenu');
 const close=()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false');sw.classList.remove('open')};
 toggle.addEventListener('click',e=>{e.stopPropagation();const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));sw.classList.toggle('open',open);});
 menu.addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(!b)return;lang=b.dataset.lang;store.set('wn-lang',lang);applyLang();close();toggle.focus();});
 document.addEventListener('click',e=>{if(!sw.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();toggle.focus()}});}

/* ---------- Extra filter state (read by app.js filtered()) ---------- */
window.WN_FILTERS={industry:'',nature:'',experience:'',posted:'',deadline:'',savedOnly:false,closingSoon:false};
window.WN_SAVED=new Set(store.get('wn-saved',[]));
window.WN_TOGGLE_SAVE=function(id){const s=window.WN_SAVED;s.has(id)?s.delete(id):s.add(id);store.set('wn-saved',[...s]);buildChips();if(window.WN_RENDER)window.WN_RENDER();};

/* ---------- Filter chips + active chips ---------- */
const jobsSection=$('#jobs'), filtersEl=$('.filters');
let bar,chipRow,activeRow;
function chipDefs(){const t=T[lang];return[
 {id:'all',label:t.allFilters,cls:'allFilters'},
 {id:'remote',label:'Remote',on:()=>$('#typeFilter').value==='Remote'},
 {id:'lagos',label:'Lagos',on:()=>$('#location').value==='Lagos'},
 {id:'closing',label:'⏰ Closing soon',on:()=>window.WN_FILTERS.closingSoon},
 {id:'nolicence',label:'No licence needed',on:()=>$('#licenceFilter').value==='none'},
 ((window.WORKNAIJA_JOBS||[]).filter(j=>Number(j.salary)>0).length>=10&&(window.WORKNAIJA_JOBS||[]).filter(j=>Number(j.salary)>0).length/(window.WORKNAIJA_JOBS||[1]).length>=0.25?{id:'salary',label:'Salary stated',on:()=>window.WN_FILTERS.salaryStated}:null),
 {id:'saved',label:t.saved+` <span class="savedCount">${window.WN_SAVED.size}</span>`,on:()=>window.WN_FILTERS.savedOnly}
].filter(Boolean);}
function buildChips(){
 if(!chipRow)return;
 chipRow.innerHTML=chipDefs().map(c=>`<button type="button" class="fchip ${c.cls||''} ${c.on&&c.on()?'active':''}" data-chip="${c.id}">${c.label}</button>`).join('');
 buildActive();
}
function activeList(){
 const F=window.WN_FILTERS,out=[];
 const add=(key,label)=>out.push({key,label});
 if($('#q').value.trim())add('q','“'+$('#q').value.trim()+'”');
 if($('#location').value)add('location',$('#location').value);
 if($('#categoryFilter').value)add('category',$('#categoryFilter').value);
 if($('#typeFilter').value)add('type',$('#typeFilter').value);
 if(+$('#salaryFilter').value>0)add('salary','₦'+(+$('#salaryFilter').value/1000)+'k+');
 if($('#licenceFilter').value)add('licence',$('#licenceFilter').value==='required'?'Licence required':'No licence stated');
 if(F.industry)add('industry',F.industry);
 if(F.nature)add('nature',F.nature);
 if(F.experience)add('experience',F.experience);
 if(F.posted)add('posted','Posted: '+F.posted);
 if(F.deadline)add('deadline','Deadline: '+F.deadline);
 if(F.closingSoon)add('closing','Closing soon');
 if(F.salaryStated)add('salaryStated','Salary stated');
 if(F.savedOnly)add('saved','Saved only');
 return out;
}
function buildActive(){
 if(!activeRow)return;
 const list=activeList();
 activeRow.innerHTML=list.map(a=>`<span class="achip">${a.label}<button type="button" data-clear="${a.key}" aria-label="Remove ${a.label}">×</button></span>`).join('')
  +(list.length?`<button type="button" class="clearAll" data-clear="__all">${T[lang].clear}</button>`:'');
}
function clearKey(key){
 const F=window.WN_FILTERS;
 if(key==='__all'){['q','location','categoryFilter','typeFilter','licenceFilter'].forEach(id=>$('#'+id).value='');$('#salaryFilter').value='0';
   Object.assign(F,{industry:'',nature:'',experience:'',posted:'',deadline:'',savedOnly:false,closingSoon:false,salaryStated:false});}
 else if(key==='q')$('#q').value='';
 else if(key==='location')$('#location').value='';
 else if(key==='category')$('#categoryFilter').value='';
 else if(key==='type')$('#typeFilter').value='';
 else if(key==='salary')$('#salaryFilter').value='0';
 else if(key==='licence')$('#licenceFilter').value='';
 else if(key==='closing')F.closingSoon=false;
 else if(key==='saved')F.savedOnly=false;
 else F[key]='';
 syncSheet(); buildChips(); if(window.WN_RENDER)window.WN_RENDER();
}
window.WN_CLEAR_FILTERS=()=>clearKey('__all');
if(filtersEl){
 bar=document.createElement('div');bar.className='filterBar';
 chipRow=document.createElement('div');chipRow.className='filterChips';
 activeRow=document.createElement('div');activeRow.className='activeChips';
 bar.append(chipRow,activeRow); filtersEl.before(bar);
 chipRow.addEventListener('click',e=>{
  const b=e.target.closest('[data-chip]');if(!b)return;const F=window.WN_FILTERS;
  if(b.dataset.chip==='all'){openSheet();return;}
  if(b.dataset.chip==='remote')$('#typeFilter').value=$('#typeFilter').value==='Remote'?'':'Remote';
  if(b.dataset.chip==='lagos')$('#location').value=$('#location').value==='Lagos'?'':'Lagos';
  if(b.dataset.chip==='closing')F.closingSoon=!F.closingSoon;
  if(b.dataset.chip==='nolicence')$('#licenceFilter').value=$('#licenceFilter').value==='none'?'':'none';
  if(b.dataset.chip==='salary')F.salaryStated=!F.salaryStated;
  if(b.dataset.chip==='saved')F.savedOnly=!F.savedOnly;
  syncSheet();buildChips();if(window.WN_RENDER)window.WN_RENDER();
 });
 activeRow.addEventListener('click',e=>{const b=e.target.closest('[data-clear]');if(b)clearKey(b.dataset.clear);});
 ['q','location','categoryFilter','typeFilter','salaryFilter','licenceFilter'].forEach(id=>{
  const el=document.getElementById(id); if(el)el.addEventListener('input',()=>{buildChips();syncSheet();});});
}

/* ---------- All-filters sheet ---------- */
const INDUSTRIES=['Healthcare','Law & Compliance','Engineering & Energy','Finance & Banking','Tech, Data & AI','Education & NGO','Business, Sales & Operations','Hospitality & Customer Service','Government & Public Service','Remote & Relocation'];
let sheet,overlay;
function sheetSelect(id,label,options){
 return `<label for="${id}">${label}</label><select id="${id}"><option value="">Any</option>${options.map(o=>`<option>${o}</option>`).join('')}</select>`;
}
function buildSheet(){
 overlay=document.createElement('div');overlay.className='filterSheetOverlay';overlay.hidden=true;
 sheet=document.createElement('aside');sheet.className='filterSheet';sheet.hidden=true;
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','All filters');
 sheet.innerHTML=`<button class="sheetClose" type="button" aria-label="Close filters">×</button>
 <h3>All filters</h3><p style="color:#475569;margin:0">Salary is shown on each card as stated. Use filters to narrow by industry and nature of work.</p>
 ${sheetSelect('fsIndustry','Industry',INDUSTRIES)}
 ${sheetSelect('fsNature','Nature of work',['Full time','Contract','Internship','Remote','Hybrid','On site','Relocation'])}
 ${sheetSelect('fsExperience','Experience level',['Entry / Graduate','Mid level','Senior','Executive'])}
 ${sheetSelect('fsPosted','Posted within',['Last 3 days','Last 7 days','Last 14 days'])}
 ${sheetSelect('fsDeadline','Deadline',['Closing in 3 days','Closing in 7 days','Has deadline','Open until filled'])}
 <label for="fsSalary">Minimum salary (stated pay only)</label>
 <select id="fsSalary"><option value="0">Any salary</option><option value="200000">₦200k+</option><option value="350000">₦350k+</option><option value="500000">₦500k+</option></select>
 <label for="fsLicence">Licence</label>
 <select id="fsLicence"><option value="">Licence: any</option><option value="none">No licence stated</option><option value="required">Licence required</option></select>
 <button type="button" class="btn ghost saveSearchBtn" id="saveSearchBtn">♥ Save this search on this device</button>
 <div class="sheetFoot"><button type="button" class="btn ghost" id="sheetClear">Clear all</button><button type="button" class="btn" id="sheetShow">Show jobs</button></div>`;
 document.body.append(overlay,sheet);
 overlay.onclick=closeSheet;
 sheet.querySelector('.sheetClose').onclick=closeSheet;
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
 const F=window.WN_FILTERS;
 const bind=(id,fn)=>{const el=document.getElementById(id);el.addEventListener('input',()=>{fn(el.value);buildChips();updateSheetCount();if(window.WN_RENDER)window.WN_RENDER();});};
 bind('fsIndustry',v=>F.industry=v);bind('fsNature',v=>F.nature=v);bind('fsExperience',v=>F.experience=v);
 bind('fsPosted',v=>F.posted=v);bind('fsDeadline',v=>F.deadline=v);
 bind('fsSalary',v=>{$('#salaryFilter').value=v;});
 bind('fsLicence',v=>{$('#licenceFilter').value=v;});
 document.getElementById('sheetClear').onclick=()=>clearKey('__all');
 document.getElementById('sheetShow').onclick=()=>{closeSheet();jobsSection.scrollIntoView({behavior:'smooth'});};
 document.getElementById('saveSearchBtn').onclick=function(){
   const saved=store.get('wn-saved-searches',[]);saved.push({filters:activeList().map(a=>a.label),at:new Date().toISOString()});
   store.set('wn-saved-searches',saved);this.textContent='✓ Search saved on this device.';};
}
function syncSheet(){
 if(!sheet)return;const F=window.WN_FILTERS;
 const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||'';};
 set('fsIndustry',F.industry);set('fsNature',F.nature);set('fsExperience',F.experience);
 set('fsPosted',F.posted);set('fsDeadline',F.deadline);
 set('fsSalary',$('#salaryFilter').value);set('fsLicence',$('#licenceFilter').value);
 updateSheetCount();
}
function updateSheetCount(){
 const btn=document.getElementById('sheetShow');if(!btn)return;
 const n=window.WN_FILTERED_COUNT?window.WN_FILTERED_COUNT():0;
 btn.textContent=T[lang].showJobs(n);
}
function openSheet(){if(!sheet)buildSheet();syncSheet();overlay.hidden=false;sheet.hidden=false;document.body.style.overflow='hidden';}
function closeSheet(){if(!sheet)return;overlay.hidden=true;sheet.hidden=true;document.body.style.overflow='';}
window.WN_OPEN_FILTERS=openSheet;

/* ---------- Search typeahead + recent searches ---------- */
const q=$('#q'),form=$('#searchForm');
let ta,recentEl,taIndex=-1,taItems=[];
function suggestions(term){
 const jobs=window.WORKNAIJA_JOBS||[],out=[],seen=new Set();
 const push=(label,kind)=>{const k=label.toLowerCase();if(label&&!seen.has(k)&&k.includes(term)){seen.add(k);out.push({label,kind});}};
 jobs.forEach(j=>{push(j.title,'Job');push(j.company,'Company');push(j.category,'Category');push(j.location,'Location');});
 return out.slice(0,7);
}
function renderRecent(){
 if(!recentEl)return;
 const recent=store.get('wn-recent',[]);
 recentEl.innerHTML=recent.length?`<span>${T[lang].recent}</span>`+recent.map(r=>`<button type="button" data-recent="${r.replace(/"/g,'&quot;')}">${r}</button>`).join(''):'';
}
if(q&&form){
 const wrap=document.createElement('div');wrap.className='searchWrap';
 form.before(wrap);wrap.append(form);
 ta=document.createElement('div');ta.className='typeahead';ta.hidden=true;ta.setAttribute('role','listbox');wrap.append(ta);
 recentEl=document.createElement('div');recentEl.className='recentSearches';wrap.after(recentEl);
 q.setAttribute('autocomplete','off');
 const hide=()=>{ta.hidden=true;taIndex=-1;};
 const show=()=>{
   const term=q.value.trim().toLowerCase();
   if(term.length<2){hide();return;}
   taItems=suggestions(term);
   if(!taItems.length){hide();return;}
   ta.innerHTML=taItems.map((s,i)=>`<button type="button" role="option" data-i="${i}" class="${i===taIndex?'active':''}"><span>${s.label}</span><small>${s.kind}</small></button>`).join('');
   ta.hidden=false;
 };
 const choose=label=>{
   q.value=label;hide();
   const recent=[label,...store.get('wn-recent',[]).filter(r=>r!==label)].slice(0,5);
   store.set('wn-recent',recent);renderRecent();
   q.dispatchEvent(new Event('input',{bubbles:true}));
   document.getElementById('jobs').scrollIntoView({behavior:'smooth'});
 };
 q.addEventListener('input',show);
 q.addEventListener('focus',show);
 q.addEventListener('keydown',e=>{
   if(ta.hidden)return;
   if(e.key==='ArrowDown'){e.preventDefault();taIndex=Math.min(taIndex+1,taItems.length-1);show();}
   else if(e.key==='ArrowUp'){e.preventDefault();taIndex=Math.max(taIndex-1,0);show();}
   else if(e.key==='Enter'&&taIndex>=0){e.preventDefault();choose(taItems[taIndex].label);}
   else if(e.key==='Escape')hide();
 });
 ta.addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();choose(taItems[+b.dataset.i].label);}});
 document.addEventListener('click',e=>{if(!wrap.contains(e.target))hide();});
 form.addEventListener('submit',()=>{
   const v=q.value.trim();if(!v)return;
   const recent=[v,...store.get('wn-recent',[]).filter(r=>r!==v)].slice(0,5);
   store.set('wn-recent',recent);renderRecent();hide();
 });
 recentEl.addEventListener('click',e=>{const b=e.target.closest('[data-recent]');if(b)choose(b.dataset.recent);});
}
buildChips();applyLang();
})();
