const $ = s => document.querySelector(s);
const cats = window.WORKNAIJA_CATEGORIES || [];
const db = window.WorkNaijaSupabase || null;

const categorySelect = $('#postCategory');
cats.forEach(category => {
  const option = document.createElement('option');
  option.textContent = category.name;
  option.value = category.name;
  categorySelect.appendChild(option);
});

const requestedPackage = new URLSearchParams(location.search).get('package');
const packageSelect = document.querySelector('select[name="package"]');
if (requestedPackage && [...packageSelect.options].some(option => option.value === requestedPackage)) {
  packageSelect.value = requestedPackage;
}

$('#menu').onclick = () => {
  const nav = document.querySelector('header nav');
  const open = nav.classList.toggle('open');
  $('#menu').setAttribute('aria-expanded', String(open));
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
    if (requestedPackage && [...packageSelect.options].some(option => option.value === requestedPackage)) {
      packageSelect.value = requestedPackage;
    }
  } catch (err) {
    localStorage.setItem('worknaijaEmployerDraft', JSON.stringify({ ...input, savedAt: new Date().toISOString(), localDraftOnly: true }));
    msg.textContent = `Your job could not be submitted (${err.message || 'network error'}). Nothing entered review. A local draft is saved on this browser only, please try again.`;
  } finally {
    button.disabled = false;
  }
};
