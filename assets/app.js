const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const jobs = window.WORKNAIJA_JOBS || [], cats = window.WORKNAIJA_CATEGORIES || [];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const salaryText = j => j.salaryDisplay || (j.salary ? '₦' + Number(j.salary).toLocaleString('en-NG') + ' per month' : 'Salary not stated');
const niceDate = v => {
  if (!v) return '';
  const d = new Date(v + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-NG', {day:'numeric', month:'short', year:'numeric'});
};
const deadlineText = j => j.deadline ? 'Deadline ' + niceDate(j.deadline) : 'Open until filled';
const postedText = j => j.posted ? 'Posted ' + niceDate(j.posted) : 'Verified ' + niceDate(j.verifiedDate);

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; el.appendChild(o); });
}
fillSelect($('#categoryFilter'), cats.map(c => c.name));
fillSelect($('#postCategory'), cats.map(c => c.name));
fillSelect($('#cvProfession'), cats.map(c => c.name));

// Honest live counts from the actual verified listings.
const liveCount = $('#liveJobCount'); if (liveCount) liveCount.textContent = jobs.length;
const catCount = $('#categoryCount'); if (catCount) catCount.textContent = cats.length;
const updatedEl = $('#updatedDate'); if (updatedEl) updatedEl.textContent = niceDate(window.WORKNAIJA_UPDATED);

$('#categoryGrid').innerHTML = cats.map(c => {
  const n = jobs.filter(j => j.category === c.name).length;
  return `<article class="cat" data-cat="${esc(c.name)}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span><span class="catCount">${n ? n + ' live job' + (n === 1 ? '' : 's') : 'New jobs daily'}</span></article>`;
}).join('');
$$('.cat').forEach(el => el.onclick = () => { $('#categoryFilter').value = el.dataset.cat; render(); location.hash = 'jobs'; });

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
    <div class="tags">${j.featured ? '<span class="tag featuredTag">Featured</span>' : ''}<span class="tag">${esc(j.category)}</span><span class="tag salary">${esc(salaryText(j))}</span><span class="tag verifiedTag">✓ Verified route</span></div>
    <h3><a href="job.html?id=${j.id}">${esc(j.title)}</a></h3>
    <div class="company">${esc(j.company)}</div>
    <div class="meta">${esc(j.location)} • ${esc(j.type)} • ${esc(j.workMode || '')}<br>${esc(postedText(j))} • ${esc(deadlineText(j))}${j.licence ? `<br>Licence: ${esc(j.licence)}` : ''}</div>
    <p>${esc(j.summary || j.description)}</p>
    <a class="btn" href="job.html?id=${j.id}">View full job →</a>
  </article>`).join('') || '<p>No jobs match. Try another category, or check back tomorrow for fresh verified jobs.</p>';
}
['q','location','categoryFilter','typeFilter','salaryFilter','licenceFilter','sort'].forEach(id => $('#' + id).addEventListener('input', render));
$('#searchForm').onsubmit = e => { e.preventDefault(); render(); location.hash = 'jobs'; };
render();

try {
  const target = JSON.parse(localStorage.getItem('worknaijaCvTarget') || 'null');
  if (target) {
    if (target.category) $('#cvProfession').value = target.category;
    $('#jobDesc').value = `${target.title} at ${target.company}\n\n${target.description}`;
    $('#cvMsg').textContent = `Muse CV Studio is set for ${target.title}. Add your CV, confirm consent, then request help.`;
  }
} catch (e) {}
$('#menu').onclick = () => document.querySelector('nav').classList.toggle('open');
$('#cvForm').onsubmit = e => {
  e.preventDefault();
  const req = {profession: $('#cvProfession').value, package: $('#cvPackage').value, created: new Date().toISOString(), status: 'queued'};
  localStorage.setItem('worknaijaCvRequest', JSON.stringify(req));
  $('#cvMsg').textContent = 'CV request queued. Connect Supabase private storage before accepting real CVs.';
};
$('#deleteCv').onclick = () => { localStorage.removeItem('worknaijaCvRequest'); $('#cvMsg').textContent = 'CV request deleted from this browser.'; };
$('#postForm').onsubmit = e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const q = JSON.parse(localStorage.getItem('worknaijaQueue') || '[]');
  q.push({...data, status: 'pending review'});
  localStorage.setItem('worknaijaQueue', JSON.stringify(q));
  $('#postMsg').textContent = 'Submitted for editorial review. Connect Supabase before accepting live employer posts.';
};
