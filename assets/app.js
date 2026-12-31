const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const staticJobs = window.WORKNAIJA_JOBS || [], cats = window.WORKNAIJA_CATEGORIES || [];
const isExpired=j=>Boolean(j.deadline&&new Date(String(j.deadline).slice(0,10)+'T23:59:59+01:00')<new Date());
let jobs = staticJobs.filter(j=>!isExpired(j));
let usingDatabase = false;
const db = window.WorkNaijaSupabase || null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const salaryText = j => j.salaryDisplay || (j.salary ? '₦' + Number(j.salary).toLocaleString('en-NG') + ' per month' : 'Salary not stated');
const niceDate = v => {
  if (!v) return '';
  const d = new Date(String(v).slice(0, 10) + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-NG', {day:'numeric', month:'short', year:'numeric'});
};
const deadlineText = j => j.deadline ? 'Closes ' + niceDate(j.deadline) : 'Deadline not stated';
const sourceHost = j => { try { return new URL(j.sourceUrl || j.applyUrl).hostname.replace(/^www\./,''); } catch(e) { return 'Source not confirmed'; } };
const evidenceHtml = j => `<div class="evidenceLine"><span><b>${j.verifiedDate ? 'Checked ' + esc(niceDate(j.verifiedDate)) : 'Checked date not recorded'}</b></span></div>`;
const cardSalaryText = j => /salary not stated/i.test(j.salaryDisplay || '') ? 'Pay not stated' : salaryText(j);
const postedText = j => j.posted ? 'Posted ' + niceDate(j.posted) : (j.verifiedDate ? 'Checked ' + niceDate(j.verifiedDate) : 'Checked date not recorded');
const cardStatusLine=j=>{const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'').toLowerCase()}catch(e){return ''}};const boards=['myjobmag.com','hotnigerianjobs.com','jobzilla.ng','linkedin.com','indeed.com','glassdoor.com','jobberman.com','ngcareers.com','reliefweb.int','hembarecruiter.com','myngojobs.com','entrylevel.ng'];const ats=['workable.com','greenhouse.io','lever.co','ashbyhq.com','smartrecruiters.com','bamboohr.com','zohorecruit.com','recruitee.com','breezy.hr','workdayjobs.com','avature.net','flair.hr','applytojob.com','simplicant.com','pageuppeople.com','icims.com','jobvite.com','teamtailor.com'];const root=h=>{const p=String(h||'').split('.').filter(Boolean);return p.length<=2?p.join('.'):(p[p.length-1].length===2&&['co','com','org','net','gov','ac','edu'].includes(p[p.length-2])?p.slice(-3).join('.'):p.slice(-2).join('.'))};const inList=(h,l)=>l.some(x=>root(h)===root(x));const src=host(j.sourceUrl||j.applyUrl),app=host(j.applyUrl),found=host(j.foundOnUrl);const paused=j.feePosition==='requested_held'||(j.employer&&['recheck','scam_warning'].includes(j.employer.profileStatus));const c=paused?['Do not apply yet','warn']:(j.applyRouteType==='third_party_listing'||inList(src,boards)||inList(found,boards))?['Third-party listing checked','third']:(j.applyRouteType==='official_portal'||inList(app,ats)||/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$|(^|\.)nhs\.uk$/.test(app))?['Official portal checked','ok']:['Employer website checked','ok'];const d=j.verifiedDate?' · '+niceDate(j.verifiedDate).replace(/ \d{4}$/,''):'';return `<p class="cardStatus cardStatus-${c[1]}"><span class="cardStatusDot" aria-hidden="true"></span>${esc(c[0])}${esc(d)}</p>`;};
const jobHref = j => j.slug ? `/jobs/${encodeURIComponent(j.slug)}` : `/job?id=${encodeURIComponent(j.id)}`;


/* Advanced UI V2 helpers */
const industryOf=j=>({
 'Medicine Healthcare Nursing Pharmacy':'Healthcare','Law Legal':'Law & Compliance',
 'Engineering Construction':'Engineering & Energy','Energy Oil Gas':'Engineering & Energy',
 'Finance Accounting Banking':'Finance & Banking','Tech Software Data AI':'Tech, Data & AI',
 'Education':'Education & NGO','NGO Development':'Education & NGO',
 'Government Public Service':'Government & Public Service',
 'Remote Worldwide':'Remote & Relocation','Relocation Sponsorship':'Remote & Relocation',
 'Hospitality Tourism':'Hospitality & Customer Service','Customer Service':'Hospitality & Customer Service'
}[j.category]||'Business, Sales & Operations');
const expLevel=j=>window.WN_LEVEL?window.WN_LEVEL.label(j):'Mid level';
const refDate=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const daysUntil=v=>v?Math.round((new Date(String(v).slice(0,10)+'T00:00:00')-refDate())/864e5):null;
const daysSince=v=>v?Math.round((refDate()-new Date(String(v).slice(0,10)+'T00:00:00'))/864e5):null;
const monogram=c=>String(c||'W').replace(/[^A-Za-z ]/g,' ').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'W';
const urgencyHtml=j=>{const d=daysUntil(j.deadline);if(d===null||d>7||d<0)return '';
 const label=d===0?'Closes today':d===1?'1 day left':d+' days left';
 return `<span class="urgency${d<=3?' hot':''}">⏰ ${label}</span>`;};
const integrityHtml=j=>{
 const bits=[j.sourceUrl?'Source recorded':'Source not recorded'];
 if(/nigeria eligible|nigeria/i.test(j.location)&&/remote/i.test(j.type+j.location))bits.push('Nigeria eligible');
 else if(j.licence)bits.push('Licence stated');
 else bits.push(j.deadline?'Deadline stated':'Deadline not stated');
 return `<div class="integrityLine">${bits.map(b=>`<span>${b}</span>`).join('')}</div>`;};

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; o.value = x; el.appendChild(o); });
}

const shortCategory = name => ({
  'Medicine Healthcare Nursing Pharmacy':'Medicine',
  'Law Legal':'Law',
  'Engineering Construction':'Engineering',
  'Finance Accounting Banking':'Finance',
  'Tech Software Data AI':'Tech & AI',
  'Government Public Service':'Government',
  'NGO Development':'NGO',
  'Creative Media Design':'Creative',
  'Sales Marketing':'Sales',
  'HR Admin':'HR & Admin',
  'Logistics Procurement Supply Chain':'Logistics',
  'Hospitality Tourism':'Hospitality',
  'Energy Oil Gas':'Energy',
  'Remote Worldwide':'Remote',
  'Relocation Sponsorship':'Relocation',
  'Internships Graduate Trainee':'Internships',
  'Freelance Contract':'Freelance',
  'Executive Leadership':'Executive'
}[name] || name);


const categoryIcons = {
  'Medicine Healthcare Nursing Pharmacy':'<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9"/>',
  'Law Legal':'<path d="M12 4v16M6 20h12M12 7l-5 0M12 7l5 0M7 7l-2.5 5a3.5 3.5 0 0 0 5 0L7 7zm10 0l-2.5 5a3.5 3.5 0 0 0 5 0L17 7z"/>',
  'Engineering Construction':'<path d="M4 20h16M6 20V9l6-4 6 4v11M10 20v-5h4v5"/>',
  'Finance Accounting Banking':'<path d="M4 19V9M10 19V5M16 19v-8M21 19H3"/>',
  'Tech Software Data AI':'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/>',
  'Education':'<path d="M3 9l9-5 9 5-9 5-9-5zM7 11v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5M21 9v6"/>',
  'Government Public Service':'<path d="M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10l9-6 9 6H3z"/>',
  'NGO Development':'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>',
  'Creative Media Design':'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="15.5" cy="10" r="1"/>',
  'Sales Marketing':'<path d="M4 11l14-6v14L4 13v-2zM7 13v6h3v-5"/>',
  'HR Admin':'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.7.8 2.5 2.5 2.5 5.2"/>',
  'Logistics Procurement Supply Chain':'<path d="M3 8h11v9H3zM14 11h4l3 3v3h-7z"/><circle cx="7" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/>',
  'Hospitality Tourism':'<path d="M4 20V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v14M3 20h18M8 8h2M8 12h2M13 8h1M13 12h1M10 20v-3h4v3"/>',
  'Agriculture':'<path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7zm0-2c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  'Energy Oil Gas':'<path d="M13 3L5 13h5l-1 8 8-10h-5l1-8z"/>',
  'Real Estate':'<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  'Customer Service':'<path d="M5 13a7 7 0 0 1 14 0M5 13v4a2 2 0 0 0 2 2h1v-7H7a2 2 0 0 0-2 1zm14 0v4a2 2 0 0 1-2 2h-1v-7h1a2 2 0 0 1 2 1zM16 19a4 4 0 0 1-4 2"/>',
  'Operations':'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
  'Remote Worldwide':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3z"/>',
  'Relocation Sponsorship':'<path d="M3 12l18-7-6 16-3-6-9-3zM12 15l9-10"/>',
  'Internships Graduate Trainee':'<path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h4"/>',
  'Freelance Contract':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  'Executive Leadership':'<path d="M4 18l-1-9 5 4 4-7 4 7 5-4-1 9H4zM5 21h14"/>'
};
const categoryIcon = name => `<span class="catIcon" aria-hidden="true"><svg viewBox="0 0 24 24">${categoryIcons[name] || '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>'}</svg></span>`;
const featuredCategories = ['NGO Development','Government Public Service','Education','Finance Accounting Banking','Engineering Construction','Medicine Healthcare Nursing Pharmacy','Tech Software Data AI','Logistics Procurement Supply Chain','Sales Marketing','HR Admin','Internships Graduate Trainee','Remote Worldwide','Law Legal','Operations','Customer Service','Creative Media Design','Agriculture','Energy Oil Gas','Hospitality Tourism','Relocation Sponsorship','Real Estate','Freelance Contract','Executive Leadership'];

function selectCategory(name) {
  $('#categoryFilter').value = name;
  if (!name) showAllJobs = true; /* explicit "All jobs" in the drawer shows every job */
  render();
  document.querySelectorAll('[data-cat]').forEach(el => {
    const active = el.dataset.cat === name;
    el.classList.toggle('active', active);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(active));
  });
  closeCategoryDrawer();
  document.querySelector('#jobs').scrollIntoView({ behavior:'smooth', block:'start' });
}

function openCategoryDrawer() {
  const drawer = $('#categoryDrawer'), overlay = $('#drawerOverlay');
  if (!drawer || !overlay) return;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  overlay.hidden = false;
  document.body.classList.add('drawerOpen');
  $('#closeCategoryDrawer').focus();
}

function closeCategoryDrawer() {
  const drawer = $('#categoryDrawer'), overlay = $('#drawerOverlay');
  if (!drawer || !overlay || !drawer.classList.contains('open')) return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  overlay.hidden = true;
  document.body.classList.remove('drawerOpen');
}

let heroRotateTimer=null,heroRotateIndex=0,heroRotateJobs=[];
function heroRotateShow(i){
  const slides=[...document.querySelectorAll('.heroSlide')];
  if(slides.length){heroRotateIndex=((i%slides.length)+slides.length)%slides.length;slides.forEach((img,n)=>img.classList.toggle('active',n===heroRotateIndex));}
  const el=$('#heroClosing'); if(!el||!heroRotateJobs.length)return;
  const job=heroRotateJobs[heroRotateIndex%heroRotateJobs.length];
  const link=el.querySelector('.closingJob');
  const paint=()=>{
    el.querySelector('.closingTitle').textContent=job.title;
    el.querySelector('.closingDate').textContent='· '+niceDate(job.deadline);
    link.href=jobHref(job);
    link.setAttribute('aria-label','Closing soon: '+job.title+', closes '+niceDate(job.deadline)+'. View job');
    link.classList.remove('fading');
  };
  if(link.textContent.trim()){link.classList.add('fading');setTimeout(paint,180);}else paint();
}
function renderHeroClosing(){
  const el=$('#heroClosing'); if(!el)return;
  heroRotateJobs=jobs.filter(j=>{const d=daysUntil(j.deadline);return d!==null&&d>=0;}).sort((x,y)=>String(x.deadline).localeCompare(String(y.deadline))).slice(0,4);
  if(!heroRotateJobs.length){el.hidden=true;return;}
  if(!el.dataset.ready){
    el.innerHTML='<a class="closingJob" href="#"><span class="closingDot"></span><span class="closingLabel">Closing soon</span><span class="closingTitle"></span><span class="closingDate"></span><span class="closingArrow" aria-hidden="true">→</span></a>';
    el.dataset.ready='1';
  }
  el.hidden=false; heroRotateShow(heroRotateIndex);
  if(heroRotateTimer)clearInterval(heroRotateTimer);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    heroRotateTimer=setInterval(()=>{if(!document.hidden)heroRotateShow(heroRotateIndex+1);},3500);
  }
}

function renderCategories() {
  renderHeroClosing();
  const filter = $('#categoryFilter');
  const selected = filter.value;
  const extra = [...new Set(jobs.map(j => j.category))].filter(name => name && !cats.some(c => c.name === name));
  filter.innerHTML = '<option value="">All categories</option>';
  fillSelect(filter, [...cats.map(c => c.name), ...extra]);
  filter.value = [...filter.options].some(o => o.value === selected) ? selected : '';

  const liveCount = $('#liveJobCount'); if (liveCount) liveCount.textContent = jobs.length;
  const catCount = $('#categoryCount'); if (catCount) catCount.textContent = cats.length;
  const latest = jobs.map(j => j.verifiedDate || j.posted || '').filter(Boolean).sort().pop();
  const updatedEl = $('#updatedDate');
  if (updatedEl) updatedEl.textContent = niceDate(usingDatabase && latest ? latest : window.WORKNAIJA_UPDATED);

  const selectedCategory = $('#categoryFilter').value;
  const categoryCount = name => jobs.filter(j => j.category === name).length;
  const priority = name => { const i = featuredCategories.indexOf(name); return i === -1 ? featuredCategories.length : i; };
  const shownCats = cats
    .map(c => ({ ...c, liveJobs: categoryCount(c.name) }))
    .filter(c => c.liveJobs > 0)
    .sort((a, b) => b.liveJobs - a.liveJobs || priority(a.name) - priority(b.name))
    .slice(0, 8)
    .sort((a, b) => priority(a.name) - priority(b.name));
  $('#categoryGrid').innerHTML = shownCats.map(c => {
    const n = categoryCount(c.name);
    return `<article class="cat${selectedCategory === c.name ? ' active' : ''}" data-cat="${esc(c.name)}" tabindex="0" role="button" aria-label="Show ${esc(c.name)} jobs">${categoryIcon(c.name)}<span class="catText"><b>${esc(shortCategory(c.name))}</b><span class="catCount">${n ? n + ' checked listing' + (n === 1 ? '' : 's') : 'No live listing yet'}</span></span></article>`;
  }).join('');
  const allCatBtn = $('#openCategoryDrawer'); if (allCatBtn) allCatBtn.textContent = 'All ' + cats.length + ' categories';
  const statJobs = $('#statJobs'); if (statJobs) statJobs.textContent = jobs.length;
  const statCats = $('#statCategories'); if (statCats) statCats.textContent = cats.length;
  const statEmployers = $('#statEmployers'); if (statEmployers) statEmployers.textContent = new Set(jobs.map(j => j.company).filter(Boolean)).size;
  const drawerGrid = $('#categoryDrawerGrid');
  if (drawerGrid) {
    drawerGrid.innerHTML = `<button class="drawerCat${selectedCategory ? '' : ' active'}" type="button" data-cat="" aria-pressed="${String(!selectedCategory)}"><b>All jobs</b><span>${jobs.length} checked</span></button>` + cats.map(c => {
      const n = categoryCount(c.name);
      return `<button class="drawerCat${selectedCategory === c.name ? ' active' : ''}" type="button" data-cat="${esc(c.name)}" aria-pressed="${String(selectedCategory === c.name)}"><b>${esc(shortCategory(c.name))}</b><span>${n ? n + ' checked' : 'none checked yet'}</span></button>`;
    }).join('');
  }
  $$('[data-cat]').forEach(el => {
    el.onclick = () => selectCategory(el.dataset.cat);
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectCategory(el.dataset.cat); } };
  });
}

function filtered() {
  const q = $('#q').value.toLowerCase(), loc = $('#location').value, cat = $('#categoryFilter').value,
        type = $('#typeFilter').value, sal = +$('#salaryFilter').value, lic = $('#licenceFilter').value;
  const F = window.WN_FILTERS || {};
  const out = jobs.filter(j => {
    const du = daysUntil(j.deadline), ds = daysSince(j.posted || j.verifiedDate);
    return (!q || `${j.title} ${j.company} ${j.category} ${j.location}`.toLowerCase().includes(q)) &&
    (!loc || j.location.includes(loc) || j.type === loc || j.category.includes(loc)) &&
    (!cat || j.category === cat) &&
    (!type || j.type === type) &&
    (sal === 0 || (j.salary || 0) >= sal) &&
    (!lic || (lic === 'required' ? j.licence : !j.licence)) &&
    (!F.industry || industryOf(j) === F.industry) &&
    (!F.nature || j.type === F.nature || String(j.workMode||'').includes(F.nature)) &&
    (!F.experience || expLevel(j) === F.experience) &&
    (!F.posted || (ds !== null && ds <= parseInt(F.posted.replace(/\D/g,''),10))) &&
    (!F.deadline || (F.deadline==='Closing in 3 days' ? (du!==null&&du>=0&&du<=3) :
                      F.deadline==='Closing in 7 days' ? (du!==null&&du>=0&&du<=7) :
                      F.deadline==='Has deadline' ? Boolean(j.deadline) : !j.deadline)) &&
    (!F.closingSoon || (du !== null && du >= 0 && du <= 7)) &&
    (!F.salaryStated || (j.salaryDisplay && !/not stated/i.test(j.salaryDisplay))) &&
    (!F.savedOnly || (window.WN_SAVED && window.WN_SAVED.has(String(j.id))));
  });
  const sort = $('#sort').value;
  out.sort((a, b) =>
    sort === 'salary' ? (b.salary || 0) - (a.salary || 0) :
    sort === 'deadline' ? String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')) :
    String(b.posted || b.verifiedDate || '').localeCompare(String(a.posted || a.verifiedDate || '')));
  return out;
}

/* Homepage stays short: latest recommended jobs are capped at 6 until the
   visitor taps Load more / View all jobs. Any active search, category or
   filter shows its full result set straight away, so picking a category or
   searching never hides matching jobs behind the cap. */
const homeJobLimit = () => window.matchMedia('(max-width:680px)').matches ? 6 : 8;
let visibleJobCount = homeJobLimit();
let showAllJobs = false;
const filtersActive = () => { const F = window.WN_FILTERS || {}; return Boolean(
  $('#q').value.trim() || $('#location').value || $('#categoryFilter').value ||
  $('#typeFilter').value || +$('#salaryFilter').value > 0 || $('#licenceFilter').value ||
  F.industry || F.nature || F.experience || F.posted || F.deadline || F.closingSoon || F.salaryStated || F.savedOnly
); };

function render() {
  const out = filtered();
  const active = filtersActive();
  const shown = (active || showAllJobs) ? out : out.slice(0, visibleJobCount);
  $('#resultCount').textContent = active
    ? `${out.length} listing${out.length === 1 ? '' : 's'} found`
    : shown.length < out.length
      ? `Showing ${shown.length} of ${out.length} listings`
      : `Showing all ${out.length} listing${out.length === 1 ? '' : 's'}`;
  const moreWrap = $('#jobsMore');
  if (moreWrap) {
    const remaining = out.length - shown.length;
    moreWrap.hidden = active || out.length <= homeJobLimit();
    const loadBtn = $('#loadMoreJobs');
    if (loadBtn) { loadBtn.hidden = remaining <= 0; loadBtn.textContent = 'Load more jobs'; }
  }
  const t = window.WN_T ? window.WN_T() : null;
  const initials = name => { const w = String(name || 'Employer').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); return ((w[0]?.[0] || 'W') + (w[1]?.[0] || w[0]?.[1] || 'N')).toUpperCase(); };
  const ruleClass = j => ['rule-clay','rule-adire','rule-ochre',''][[...String(j.company || j.category || '')].reduce((a,c) => a + c.charCodeAt(0), 0) % 4];
  $('#jobGrid').innerHTML = shown.map(j => { const saved = window.WN_SAVED && window.WN_SAVED.has(String(j.id));
    const pay = /salary not stated/i.test(j.salaryDisplay || '') ? 'Pay not stated' : (j.salaryDisplay || 'Pay not stated');
    const meta = [j.workMode, j.type].filter((v,i,a) => v && !/not stated/i.test(v) && a.findIndex(x => String(x).toLowerCase() === String(v).toLowerCase()) === i).join(' · ');
    return `<article class="job rmJob ${ruleClass(j)}">
    <div class="rmJobTop"><span class="rmDeadline">${j.deadline ? 'Closes ' + esc(niceDate(j.deadline).replace(/ \d{4}$/, '')) : 'No closing date'}</span><button type="button" class="rmSave${saved ? ' saved' : ''}" data-save="${esc(j.id)}" aria-pressed="${String(Boolean(saved))}" aria-label="${saved ? 'Remove saved job' : 'Save job'}: ${esc(j.title)}">${saved ? '♥' : '♡'}</button></div>
    <div class="rmBrand"><span class="rmMark" aria-hidden="true">${esc(initials(j.company))}</span><p class="rmCompany">${esc(j.company)}</p></div>
    <h3><a href="${jobHref(j)}">${esc(j.title)}</a></h3>
    <p class="rmMeta"><b>${esc(expLevel(j))}</b>${meta ? ' · ' + esc(meta) : ''}</p>
    ${cardStatusLine(j)}
    <div class="rmJobFoot"><div><p class="rmPay${pay === 'Pay not stated' ? ' muted' : ''}">${esc(pay)}</p><p class="rmPlace">${esc(j.location)}</p></div><a class="btn rmView" href="${jobHref(j)}" aria-label="View job: ${esc(j.title)}">View job</a></div>
  </article>`; }).join('') || `<div class="emptyState"><h3>${t?t.noJobs:'No jobs match these filters'}</h3><p>${t?t.noJobsP:''}</p><button type="button" class="btn ghost" onclick="window.WN_CLEAR_FILTERS&&window.WN_CLEAR_FILTERS()">${t?t.clear:'Clear all'}</button> <button type="button" class="btn" onclick="window.WN_OPEN_FILTERS&&window.WN_OPEN_FILTERS()">${t?t.saveAlert:'Save this search'}</button></div>`;
  $$('#jobGrid [data-save]').forEach(b=>b.onclick=()=>{const id=String(b.dataset.save);window.WN_TOGGLE_SAVE&&window.WN_TOGGLE_SAVE(id);});
}
['q','location','categoryFilter','typeFilter','salaryFilter','licenceFilter','sort'].forEach(id => $('#' + id).addEventListener('input', render));
const loadMoreBtn = $('#loadMoreJobs');
if (loadMoreBtn) loadMoreBtn.onclick = () => { visibleJobCount += homeJobLimit(); render(); };
document.querySelectorAll('[data-salary="0"]').forEach(b => b.addEventListener('click', () => { showAllJobs = true; }));
$('#searchForm').onsubmit = e => {
  e.preventDefault(); render(); document.querySelector('#jobs').scrollIntoView({behavior:'smooth',block:'start'});
  if (db) db.trackEvent('search', null, { query: $('#q').value.trim(), location: $('#location').value, results: filtered().length });
};
window.WN_RENDER=render; window.WN_FILTERED_COUNT=()=>filtered().length; window.WN_JOBS=()=>jobs;
renderCategories();
render();

/* Published database jobs replace the static listings when Supabase
   is configured and returns jobs. Otherwise the checked listings in
   data.js stay on screen, labelled with their checked date. */
if (db) {
  db.fetchPublishedJobs().then(dbJobs => {
    if (dbJobs.length) {
      jobs = dbJobs.filter(j=>!isExpired(j));
      usingDatabase = true;
      const note = $('#liveNote');
      if (note) note.textContent = 'Each card shows when the listing was checked, its source and the deadline where stated. Open a job for salary, requirements and the official application route.';
      renderCategories();
      render();
      if(window.WN_REFRESH_LEVEL_COUNTS)window.WN_REFRESH_LEVEL_COUNTS();
    }
  }).catch(() => { /* keep static listings */ });
}

$('#menu').onclick = () => document.querySelector('nav').classList.toggle('open');
['openCategoryDrawer','bottomCategoryBtn'].forEach(id => { const el = document.getElementById(id); if (el) el.onclick = openCategoryDrawer; });
$('#closeCategoryDrawer').onclick = closeCategoryDrawer;
$('#drawerOverlay').onclick = closeCategoryDrawer;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCategoryDrawer(); });
$('#categoryFilter').addEventListener('change', e => {
  document.querySelectorAll('[data-cat]').forEach(el => {
    const active = el.dataset.cat === e.target.value;
    el.classList.toggle('active', active);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(active));
  });
});
if (new URLSearchParams(location.search).get('drawer') === '1') openCategoryDrawer();

document.querySelectorAll('[data-footer-category]').forEach(link => {
  link.addEventListener('click', () => selectCategory(link.dataset.footerCategory));
});
document.querySelectorAll('[data-search]').forEach(el => {
  el.addEventListener('click', event => {
    event.preventDefault();
    const term = el.dataset.search;
    $('#q').value = ''; $('#location').value = ''; $('#categoryFilter').value = '';
    $('#typeFilter').value = ''; $('#salaryFilter').value = '0'; $('#licenceFilter').value = ''; const lf=$('#levelFilter'); if(lf){lf.value='';lf.classList.remove('levelActive');}
    if (window.WN_FILTERS) Object.keys(window.WN_FILTERS).forEach(key => { window.WN_FILTERS[key] = typeof window.WN_FILTERS[key] === 'boolean' ? false : ''; });
    if (term === 'Lagos') $('#location').value = 'Lagos';
    else if (term === 'Remote') $('#typeFilter').value = 'Remote';
    else if (term === 'Graduate') $('#categoryFilter').value = 'Internships Graduate Trainee';
    else if (term === 'NGO') $('#categoryFilter').value = 'NGO Development';
    else if (term === 'AI') $('#categoryFilter').value = 'Tech Software Data AI';
    else if (term === 'Relocation') $('#categoryFilter').value = 'Relocation Sponsorship';
    else $('#q').value = term;
    showAllJobs = false; visibleJobCount = homeJobLimit();
    renderCategories(); render();
    document.querySelector('#jobs').scrollIntoView({ behavior:'smooth', block:'start' });
  });
});
const requestedFooterCategory = new URLSearchParams(location.search).get('category');
if (requestedFooterCategory && cats.some(c => c.name === requestedFooterCategory)) {
  $('#categoryFilter').value = requestedFooterCategory;
  renderCategories();
  render();
}
