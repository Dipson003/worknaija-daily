const $ = s => document.querySelector(s);
const cats = window.WORKNAIJA_CATEGORIES || [];
const db = window.WorkNaijaSupabase || null;

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; o.value = x; el.appendChild(o); });
}
fillSelect($('#cvProfession'), cats.map(c => c.name));

$('#menu').onclick = () => document.querySelector('nav').classList.toggle('open');

const CV_PACKAGES = { free: 'Free Basic review', premium: 'Premium CV rewrite \u20a63,000', pack: 'Application pack \u20a65,000', interview: 'Interview prep \u20a67,500', combined: 'Application pack + Interview prep \u20a610,000' };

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
    $('#cvMsg').textContent = `CV Studio is set for ${target.title}. Add your name, email and CV, confirm consent, then send the request.`;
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
    msg.textContent = 'Add your full name and a valid email address for the reply.';
    return;
  }
  if (!$('#consent').checked) { msg.textContent = 'Please confirm consent so your CV can be processed privately for this request.'; return; }
  if (!file && !input.cvText) { msg.textContent = 'Please upload your CV (PDF, DOC or DOCX) or paste the CV text.'; $('#cvFile').focus(); return; }
  if (input.jobDescription.length < 40) { msg.textContent = 'Paste the job advert duties and requirements (at least a short paragraph). A link alone is not enough because adverts can change or close.'; $('#jobDesc').focus(); return; }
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
    if (result.payment && window.WorkNaijaPaystack) {
      msg.textContent = `Request received. Reference ${result.id.slice(0, 8).toUpperCase()}. Payment reference ${result.payment.reference} for \u20a6${(result.payment.amountKobo / 100).toLocaleString('en-NG')}. Pay through Paystack below, or wait for WorkNaija email with manual payment instructions, turnaround and refund terms. Paid work starts after payment is recorded and approved manually. Your CV is stored privately and is not published.`;
      const wrap = $('#cvPayWrap'), payButton = $('#cvPay');
      wrap.hidden = false;
      payButton.onclick = async () => {
        payButton.disabled = true;
        msg.textContent = 'Opening secure Paystack checkout\u2026';
        try { await window.WorkNaijaPaystack.start(result.payment.reference, input.email); }
        catch (err) { msg.textContent = err.message + ' Your request and payment reference are saved; WorkNaija can email manual instructions.'; payButton.disabled = false; }
      };
    } else {
      msg.textContent = `Request received. Reference ${result.id.slice(0, 8).toUpperCase()}. WorkNaija will email ${input.email}${input.packageKey === 'free' ? ' with the basic review' : ' with payment instructions, turnaround and refund terms before paid work starts'}. Your CV is stored privately and is not published.`;
    }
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

if(db){db.isConfigured().then(ok=>{if(!ok)$('#cvMsg').textContent='CV Studio submissions are not open yet. You can read the packages, but do not rely on this form sending a request.'}).catch(()=>{})}
