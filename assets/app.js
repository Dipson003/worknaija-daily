const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const staticJobs = window.WORKNAIJA_JOBS || [], cats = window.WORKNAIJA_CATEGORIES || [];
let jobs = staticJobs;
let usingDatabase = false;
const db = window.WorkNaijaSupabase || null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const salaryText = j => j.salaryDisplay || (j.salary ? '₦' + Number(j.salary).toLocaleString('en-NG') + ' per month' : 'Salary not stated');
const niceDate = v => {
  if (!v) return '';
  const d = new Date(String(v).slice(0, 10) + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-NG', {day:'numeric', month:'short', year:'numeric'});
};
const deadlineText = j => j.deadline ? 'Closes ' + niceDate(j.deadline) : 'Open until filled';
const postedText = j => j.posted ? 'Posted ' + niceDate(j.posted) : 'Verified ' + niceDate(j.verifiedDate);
const jobHref = j => `job.html?id=${encodeURIComponent(j.id)}${j.slug ? '&slug=' + encodeURIComponent(j.slug) : ''}`;

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; o.value = x; el.appendChild(o); });
}
fillSelect($('#cvProfession'), cats.map(c => c.name));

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
const featuredCategories = ['Medicine Healthcare Nursing Pharmacy','Law Legal','Engineering Construction','Finance Accounting Banking','Tech Software Data AI','Education','Government Public Service','NGO Development','Sales Marketing','HR Admin','Logistics Procurement Supply Chain','Remote Worldwide'];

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

function renderCategories() {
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
  const shownCats = featuredCategories.map(name => cats.find(c => c.name === name)).filter(Boolean);
  $('#categoryGrid').innerHTML = shownCats.map(c => {
    const n = categoryCount(c.name);
    return `<article class="cat${selectedCategory === c.name ? ' active' : ''}" data-cat="${esc(c.name)}" tabindex="0" role="button" aria-label="Show ${esc(c.name)} jobs">${categoryIcon(c.name)}<span class="catText"><b>${esc(shortCategory(c.name))}</b><span class="catCount">${n ? n + ' live job' + (n === 1 ? '' : 's') + ' available' : 'New jobs daily'}</span></span></article>`;
  }).join('');
  const statJobs = $('#statJobs'); if (statJobs) statJobs.textContent = jobs.length;
  const statCats = $('#statCategories'); if (statCats) statCats.textContent = cats.length;
  const statEmployers = $('#statEmployers'); if (statEmployers) statEmployers.textContent = new Set(jobs.map(j => j.company).filter(Boolean)).size;
  const drawerGrid = $('#categoryDrawerGrid');
  if (drawerGrid) {
    drawerGrid.innerHTML = `<button class="drawerCat${selectedCategory ? '' : ' active'}" type="button" data-cat="" aria-pressed="${String(!selectedCategory)}"><b>All jobs</b><span>${jobs.length} live</span></button>` + cats.map(c => {
      const n = categoryCount(c.name);
      return `<button class="drawerCat${selectedCategory === c.name ? ' active' : ''}" type="button" data-cat="${esc(c.name)}" aria-pressed="${String(selectedCategory === c.name)}"><b>${esc(shortCategory(c.name))}</b><span>${n ? n + ' live' : 'Daily'}</span></button>`;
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
  const out = jobs.filter(j =>
    (!q || `${j.title} ${j.company} ${j.category} ${j.location}`.toLowerCase().includes(q)) &&
    (!loc || j.location.includes(loc) || j.type === loc || j.category.includes(loc)) &&
    (!cat || j.category === cat) &&
    (!type || j.type === type) &&
    (sal === 0 || (j.salary || 0) >= sal) &&
    (!lic || (lic === 'required' ? j.licence : !j.licence)));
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
const HOME_JOB_LIMIT = 6;
let visibleJobCount = HOME_JOB_LIMIT;
let showAllJobs = false;
const filtersActive = () => Boolean(
  $('#q').value.trim() || $('#location').value || $('#categoryFilter').value ||
  $('#typeFilter').value || +$('#salaryFilter').value > 0 || $('#licenceFilter').value
);

function render() {
  const out = filtered();
  const active = filtersActive();
  const shown = (active || showAllJobs) ? out : out.slice(0, visibleJobCount);
  $('#resultCount').textContent = active
    ? `${out.length} verified job${out.length === 1 ? '' : 's'} found`
    : shown.length < out.length
      ? `Showing ${shown.length} of ${out.length} verified jobs. View all jobs, load more, or pick a category to see the rest.`
      : `Showing all ${out.length} verified job${out.length === 1 ? '' : 's'}`;
  const moreWrap = $('#jobsMore');
  if (moreWrap) {
    const remaining = out.length - shown.length;
    moreWrap.hidden = active || out.length <= HOME_JOB_LIMIT;
    const loadBtn = $('#loadMoreJobs'), allBtn = $('#viewAllJobs'), lessBtn = $('#showLessJobs');
    if (loadBtn) { loadBtn.hidden = remaining <= 0; loadBtn.textContent = `Load more jobs (${Math.min(HOME_JOB_LIMIT, remaining)} more)`; }
    if (allBtn) { allBtn.hidden = remaining <= 0; allBtn.textContent = `View all ${out.length} jobs`; }
    if (lessBtn) lessBtn.hidden = shown.length <= HOME_JOB_LIMIT;
  }
  $('#jobGrid').innerHTML = shown.map((j,i) => `<article class="job tint${i%6}" style="animation-delay:${Math.min(i,11)*45}ms">
    <div class="tags">${j.featured ? '<span class="tag featuredTag">Featured</span>' : ''}<span class="tag" title="${esc(j.category)}">${esc(shortCategory(j.category))}</span><span class="tag verifiedTag">✓ Verified</span></div>
    <h3><a href="${jobHref(j)}">${esc(j.title)}</a></h3>
    <div class="company">${esc(j.company)}</div>
    <div class="jobSalary">${esc(salaryText(j))}</div>
    <div class="meta"><span class="jobPlace">${esc(j.location)}${j.type ? ' • ' + esc(j.type) : ''}${j.workMode && j.workMode !== j.type ? ' • ' + esc(j.workMode) : ''}</span><span class="jobDates"><span class="jobPosted">${esc(postedText(j))} • </span><span class="jobDeadline">${esc(deadlineText(j))}</span></span>${j.licence ? `<span class="jobLicence">Licence: ${esc(j.licence)}</span>` : ''}</div>
    <a class="btn" href="${jobHref(j)}" aria-label="View job: ${esc(j.title)} at ${esc(j.company)}">View job →</a>
  </article>`).join('') || '<p>No jobs match. Try another category, or check back tomorrow for fresh verified jobs.</p>';
}
['q','location','categoryFilter','typeFilter','salaryFilter','licenceFilter','sort'].forEach(id => $('#' + id).addEventListener('input', render));
const loadMoreBtn = $('#loadMoreJobs'), viewAllBtn = $('#viewAllJobs'), showLessBtn = $('#showLessJobs');
if (loadMoreBtn) loadMoreBtn.onclick = () => { visibleJobCount += HOME_JOB_LIMIT; render(); };
if (viewAllBtn) viewAllBtn.onclick = () => { showAllJobs = true; render(); };
if (showLessBtn) showLessBtn.onclick = () => {
  showAllJobs = false; visibleJobCount = HOME_JOB_LIMIT; render();
  document.querySelector('#jobs').scrollIntoView({ behavior:'smooth', block:'start' });
};
document.querySelectorAll('[data-salary="0"]').forEach(b => b.addEventListener('click', () => { showAllJobs = true; }));
$('#searchForm').onsubmit = e => {
  e.preventDefault(); render(); location.hash = 'jobs';
  if (db) db.trackEvent('search', null, { query: $('#q').value.trim(), location: $('#location').value, results: filtered().length });
};
renderCategories();
render();

/* Published database jobs replace the static verified listings when Supabase
   is configured and returns jobs. Otherwise the real verified listings in
   data.js stay on screen, labelled with their checked date. */
if (db) {
  db.fetchPublishedJobs().then(dbJobs => {
    if (dbJobs.length) {
      jobs = dbJobs;
      usingDatabase = true;
      const note = $('#liveNote');
      if (note) note.textContent = 'All listings above are published vacancies reviewed by WorkNaija Daily with official employer application routes. Where an employer did not state salary or deadline, the listing says so plainly. Apply early, roles can close once filled.';
      renderCategories();
      render();
    }
  }).catch(() => { /* keep static verified listings */ });
}

try {
  const target = JSON.parse(localStorage.getItem('worknaijaCvTarget') || 'null');
  if (target) {
    if (target.category && [...$('#cvProfession').options].some(o => o.value === target.category)) $('#cvProfession').value = target.category;
    $('#jobDesc').value = `${target.title} at ${target.company}\n\n${target.description}`;
    $('#cvForm').dataset.targetJobId = target.jobId || '';
    $('#cvMsg').textContent = `Muse CV Studio is set for ${target.title}. Add your name, email and CV, confirm consent, then request help.`;
  }
} catch (e) {}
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
const requestedFooterCategory = new URLSearchParams(location.search).get('category');
if (requestedFooterCategory && cats.some(c => c.name === requestedFooterCategory)) {
  $('#categoryFilter').value = requestedFooterCategory;
  renderCategories();
  render();
}

const CV_PACKAGES = { free: 'Free Basic review', premium: 'Premium tailored CV ₦3,000', pack: 'Application pack ₦5,000', interview: 'Interview prep ₦7,500' };

function saveCvDraft() {
  const draft = {
    fullName: $('#cvName').value.trim(), email: $('#cvEmail').value.trim(),
    profession: $('#cvProfession').value, packageKey: $('#cvPackage').value,
    cvText: $('#cvText').value, jobDescription: $('#jobDesc').value,
    savedAt: new Date().toISOString(), localDraftOnly: true
  };
  localStorage.setItem('worknaijaCvDraft', JSON.stringify(draft));
  return draft;
}

$('#cvForm').onsubmit = async e => {
  e.preventDefault();
  const msg = $('#cvMsg'), button = $('#cvSubmit');
  const file = $('#cvFile').files[0] || null;
  const input = {
    fullName: $('#cvName').value.trim(),
    email: $('#cvEmail').value.trim(),
    profession: $('#cvProfession').value,
    packageKey: $('#cvPackage').value,
    packageLabel: CV_PACKAGES[$('#cvPackage').value] || $('#cvPackage').selectedOptions[0].textContent,
    cvText: $('#cvText').value.trim(),
    jobDescription: $('#jobDesc').value.trim(),
    targetJobId: e.target.dataset.targetJobId || '',
    file
  };
  if (!input.fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    msg.textContent = 'Please add your full name and a valid email so Muse can send your tailored CV back to you.';
    return;
  }
  if (!$('#consent').checked) { msg.textContent = 'Please confirm consent so your CV can be processed privately for this request.'; return; }
  if (!file && !input.cvText) { msg.textContent = 'Please upload your CV (PDF or DOCX) or paste the CV text.'; return; }
  if (file && !/\.(pdf|doc|docx)$/i.test(file.name)) { msg.textContent = 'Please upload a PDF, DOC or DOCX file, or paste your CV text instead.'; return; }
  if (file && file.size > 5 * 1024 * 1024) { msg.textContent = 'That CV file is larger than 5MB. Please upload a smaller PDF or DOCX.'; return; }

  const configured = db ? await db.isConfigured() : false;
  if (!configured) {
    saveCvDraft();
    msg.textContent = 'Setup required: CV Studio submissions are not open yet, so your request has NOT been sent or queued. Your draft (without the uploaded file) is saved on this browser only. Please check back soon.';
    return;
  }
  button.disabled = true;
  msg.textContent = file ? 'Uploading your CV to private storage…' : 'Sending your CV request…';
  try {
    const result = await db.submitCvRequest(input);
    localStorage.removeItem('worknaijaCvDraft');
    msg.textContent = `Request received and queued. Reference ${result.id.slice(0, 8).toUpperCase()}. Muse will email ${input.email} with next steps${input.packageKey === 'free' ? '' : ', including manual payment instructions for your package'}. Your CV is stored privately and never published.`;
    e.target.reset();
  } catch (err) {
    saveCvDraft();
    msg.textContent = `Your request could not be sent (${err.message || 'network error'}). Nothing was queued. A local draft is saved on this browser only, please try again.`;
  } finally {
    button.disabled = false;
  }
};
$('#deleteCv').onclick = () => {
  localStorage.removeItem('worknaijaCvDraft');
  localStorage.removeItem('worknaijaCvRequest');
  $('#cvMsg').textContent = 'Local CV draft deleted from this browser. A request already submitted is deleted on request: reply to your confirmation email or contact WorkNaija Daily.';
};

