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

/* Free-first: a URL parameter never preselects the paid featured option. */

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
    description: [(data.description || '').trim(), data.qualification?'Qualification: '+data.qualification:'', data.experience?'Experience: '+data.experience:'', data.nysc?'NYSC wording: '+data.nysc:'', data.licence?'Licence: '+data.licence:''].filter(Boolean).join('\n')
  };
  if(input.deadline&&new Date(input.deadline+'T23:59:59')<new Date()){msg.textContent='That deadline has already passed. Correct it before submitting.';return;}
  try{const u=new URL(input.applyUrl);if(!/^https?:$/.test(u.protocol))throw 0}catch(e){msg.textContent='Add the official apply URL beginning https://.';return;}
  const configured = db ? await db.isConfigured() : false;
  if (!configured) {
    localStorage.setItem('worknaijaEmployerDraft', JSON.stringify({ ...input, savedAt: new Date().toISOString(), localDraftOnly: true }));
    msg.textContent = 'Setup required: employer submissions are not open yet, so this job has NOT been submitted for review. Your draft is saved on this browser only. Please check back soon.';
    return;
  }
  button.disabled = true;
  msg.textContent = 'Submitting the vacancy for review…';
  try {
    const result = await db.submitEmployerJob(input);
    localStorage.removeItem('worknaijaEmployerDraft');
    if (result.payment) {
      msg.textContent = `Vacancy submitted for review. Do not pay yet. A pending featured record of ₦${(result.payment.amountKobo / 100).toLocaleString('en-NG')} has reference ${result.payment.reference}; WorkNaija will first approve or reject the listing, then email ${input.contactEmail} the duration, payment instructions and refund terms. Placement starts only after approval and confirmed payment.`;
    } else if (result.paymentError) {
      msg.textContent = `Job submitted for editorial review, but the manual payment record could not be created (${result.paymentError}). Please contact WorkNaija Daily before making any payment. Do not pay anyone claiming a different reference.`;
    } else {
      msg.textContent = 'Vacancy submitted for review. It will be published only after the vacancy and official application route are checked. We will email ' + input.contactEmail + ' with the outcome.';
    }
    e.target.reset();
    packageSelect.value='free';
  } catch (err) {
    localStorage.setItem('worknaijaEmployerDraft', JSON.stringify({ ...input, savedAt: new Date().toISOString(), localDraftOnly: true }));
    msg.textContent = `Your job could not be submitted (${err.message || 'network error'}). Nothing entered review. A local draft is saved on this browser only, please try again.`;
  } finally {
    button.disabled = false;
  }
};

if(db){db.isConfigured().then(ok=>{if(!ok)$('#postMsg').textContent='Employer submissions are not open yet. This form will not submit a vacancy until submissions are switched on.'}).catch(()=>{})}
