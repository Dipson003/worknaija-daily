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
fillSelect($('#postCategory'), cats.map(c => c.name));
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

function selectCategory(name) {
  $('#categoryFilter').value = name;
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
  $('#categoryGrid').innerHTML = `<button class="cat catAll${selectedCategory ? '' : ' active'}" type="button" data-cat="" aria-pressed="${String(!selectedCategory)}"><b class="catShort">All jobs</b><span class="catCount">${jobs.length} live</span></button>` + cats.map(c => {
    const n = categoryCount(c.name);
    return `<article class="cat${selectedCategory === c.name ? ' active' : ''}" data-cat="${esc(c.name)}" tabindex="0" role="button" aria-label="Show ${esc(c.name)} jobs"><b class="catFull">${esc(c.name)}</b><b class="catShort">${esc(shortCategory(c.name))}</b><span class="catDesc">${esc(c.desc)}</span><span class="catCount">${n ? n + ' live job' + (n === 1 ? '' : 's') : 'New jobs daily'}</span></article>`;
  }).join('');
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

function render() {
  const out = filtered();
  $('#resultCount').textContent = `${out.length} verified job${out.length === 1 ? '' : 's'} found`;
  $('#jobGrid').innerHTML = out.map(j => `<article class="job">
    <div class="tags">${j.featured ? '<span class="tag featuredTag">Featured</span>' : ''}<span class="tag" title="${esc(j.category)}">${esc(shortCategory(j.category))}</span><span class="tag verifiedTag">✓ Verified</span></div>
    <h3><a href="${jobHref(j)}">${esc(j.title)}</a></h3>
    <div class="company">${esc(j.company)}</div>
    <div class="jobSalary">${esc(salaryText(j))}</div>
    <div class="meta"><span class="jobPlace">${esc(j.location)}${j.type ? ' • ' + esc(j.type) : ''}${j.workMode && j.workMode !== j.type ? ' • ' + esc(j.workMode) : ''}</span><span class="jobDates"><span class="jobPosted">${esc(postedText(j))} • </span><span class="jobDeadline">${esc(deadlineText(j))}</span></span>${j.licence ? `<span class="jobLicence">Licence: ${esc(j.licence)}</span>` : ''}</div>
    <p class="jobSummary">${esc(j.summary || j.description)}</p>
    <a class="btn" href="${jobHref(j)}" aria-label="View job: ${esc(j.title)} at ${esc(j.company)}">View job →</a>
  </article>`).join('') || '<p>No jobs match. Try another category, or check back tomorrow for fresh verified jobs.</p>';
}
['q','location','categoryFilter','typeFilter','salaryFilter','licenceFilter','sort'].forEach(id => $('#' + id).addEventListener('input', render));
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

$('#postForm').onsubmit = async e => {
  e.preventDefault();
  const msg = $('#postMsg'), button = $('#postSubmit');
  const data = Object.fromEntries(new FormData(e.target));
  const input = {
    company: (data.company || '').trim(),
    contactName: (data.contactName || '').trim(),
    contactEmail: (data.contactEmail || '').trim(),
    contactPhone: (data.contactPhone || '').trim(),
    title: (data.title || '').trim(),
    category: data.category || '',
    location: (data.location || '').trim(),
    workType: data.workType || 'Full time',
    salaryText: (data.salary || '').trim(),
    deadline: data.deadline || '',
    applyUrl: (data.applyUrl || '').trim(),
    packageKey: data.package || 'free',
    description: (data.description || '').trim()
  };
  const configured = db ? await db.isConfigured() : false;
  if (!configured) {
    localStorage.setItem('worknaijaEmployerDraft', JSON.stringify({ ...input, savedAt: new Date().toISOString(), localDraftOnly: true }));
    msg.textContent = 'Setup required: employer submissions are not open yet, so this job has NOT been submitted for review. Your draft is saved on this browser only. Please check back soon.';
    return;
  }
  button.disabled = true;
  msg.textContent = 'Submitting your job for editorial review…';
  try {
    const result = await db.submitEmployerJob(input);
    localStorage.removeItem('worknaijaEmployerDraft');
    if (result.payment) {
      msg.textContent = `Job submitted for editorial review. A manual payment record of ₦${(result.payment.amountKobo / 100).toLocaleString('en-NG')} is pending with reference ${result.payment.reference}. We will email ${input.contactEmail} bank transfer instructions; ${result.packageLabel} placement starts after payment is confirmed and the listing is approved. Applicants must never be charged a fee.`;
    } else if (result.paymentError) {
      msg.textContent = `Job submitted for editorial review, but the manual payment record could not be created (${result.paymentError}). Please contact WorkNaija Daily before making any payment. Do not pay anyone claiming a different reference.`;
    } else {
      msg.textContent = 'Job submitted for editorial review. It will be published only after the vacancy and official apply route are verified. We will email ' + input.contactEmail + ' with the outcome.';
    }
    e.target.reset();
  } catch (err) {
    localStorage.setItem('worknaijaEmployerDraft', JSON.stringify({ ...input, savedAt: new Date().toISOString(), localDraftOnly: true }));
    msg.textContent = `Your job could not be submitted (${err.message || 'network error'}). Nothing entered review. A local draft is saved on this browser only, please try again.`;
  } finally {
    button.disabled = false;
  }
};
