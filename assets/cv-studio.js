const $ = s => document.querySelector(s);
const cats = window.WORKNAIJA_CATEGORIES || [];
const db = window.WorkNaijaSupabase || null;

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; o.value = x; el.appendChild(o); });
}
fillSelect($('#cvProfession'), cats.map(c => c.name));

$('#menu').onclick = () => document.querySelector('nav').classList.toggle('open');

const CV_PACKAGES = { free: 'Free Basic review', premium: 'Premium tailored CV \u20a63,000', pack: 'Application pack \u20a65,000', interview: 'Interview prep \u20a67,500' };

/* Package preselect, e.g. cv-studio.html?package=premium */
const requestedPackage = new URLSearchParams(location.search).get('package');
if (requestedPackage && CV_PACKAGES[requestedPackage]) $('#cvPackage').value = requestedPackage;

/* Job-detail "Tailor my CV" hands the target job over through localStorage. */
try {
  const target = JSON.parse(localStorage.getItem('worknaijaCvTarget') || 'null');
  if (target) {
    if (target.category && [...$('#cvProfession').options].some(o => o.value === target.category)) $('#cvProfession').value = target.category;
    $('#jobDesc').value = `${target.title} at ${target.company}\n\n${target.description}`;
    $('#cvForm').dataset.targetJobId = target.jobId || '';
    $('#cvMsg').textContent = `Muse CV Studio is set for ${target.title}. Add your name, email and CV, confirm consent, then request help.`;
  }
} catch (e) {}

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
  msg.textContent = file ? 'Uploading your CV to private storage\u2026' : 'Sending your CV request\u2026';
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
