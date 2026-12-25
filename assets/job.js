const staticJobs = window.WORKNAIJA_JOBS || [];
let jobs = staticJobs;
const db = window.WorkNaijaSupabase || null;
const main = document.querySelector('#jobMain');
const params = new URLSearchParams(location.search);
const requestedId = params.get('id');
const requestedSlug = params.get('slug');
const findStatic = () => staticJobs.find(j => String(j.id) === String(requestedId)) ||
  staticJobs.find(j => j.slug === requestedSlug) || null;
let currentJob = null;
let viewedJobKey = '';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '₦' + Number(n || 0).toLocaleString('en-NG');
const salaryText = j => j.salaryDisplay || (j.salary ? money(j.salary) + ' per month' : 'Salary not stated');
const niceDate = value => {
  const d = new Date(value + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-NG', {day:'numeric', month:'short', year:'numeric'});
};
const daysLeft = value => {
  const today = new Date(); today.setHours(0,0,0,0);
  const deadline = new Date(value + 'T00:00:00');
  return Math.ceil((deadline - today) / 86400000);
};
const list = items => `<ul class="detailList">${(items || []).map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
const detailUrl = j => `job.html?id=${encodeURIComponent(j.id)}${j.slug ? '&slug=' + encodeURIComponent(j.slug) : ''}`;
const isExternalApply = j => /^https?:\/\//i.test(j.applyUrl || '') && j.verifiedEmployer !== false;

function setMeta(j) {
  const title = `${j.title} at ${j.company} in ${j.location} | WorkNaija Daily`;
  const description = `${j.title} job in ${j.location}. ${salaryText(j)}, ${j.type}, ${j.deadline ? 'deadline ' + niceDate(j.deadline) : 'deadline not stated'}. View responsibilities, requirements${j.licence ? ', licence gate' : ''} and the official application route.`;
  document.title = title;
  const set = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
  set('meta[name="description"]', 'content', description);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', description); set('meta[property="og:url"]','content',new URL(detailUrl(j),location.href).href); set('meta[name="twitter:card"]','content','summary'); set('meta[name="twitter:title"]','content',title); set('meta[name="twitter:description"]','content',description);
  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
  robots.content = 'index,follow';

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
  canonical.href = new URL(detailUrl(j), location.href).href;

  const schema = {
    '@context':'https://schema.org',
    '@type':'JobPosting',
    title:j.title,
    description:[j.summary, ...(j.responsibilities || []), ...(j.requirements || [])].join(' '),
    datePosted:j.posted || undefined,
    employmentType:String(j.employmentType || j.type).toUpperCase().replace(' ', '_'),
    hiringOrganization:{'@type':'Organization', name:j.company},
    jobLocation:{'@type':'Place', address:{'@type':'PostalAddress', addressLocality:j.location, addressCountry:/Nigeria/i.test(j.location)?'NG':undefined}},
    qualifications:(j.qualifications || []).join('; '),
    responsibilities:(j.responsibilities || []).join('; '),
    url:canonical.href
  };
  if (j.deadline) schema.validThrough = j.deadline;
  if (j.salary) schema.baseSalary = {'@type':'MonetaryAmount', currency:'NGN', value:{'@type':'QuantitativeValue', value:j.salary, unitText:'MONTH'}};
  if (j.workMode === 'Remote') schema.jobLocationType = 'TELECOMMUTE';
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

function similarJobs(j) {
  const sameCategory = jobs.filter(x => String(x.id) !== String(j.id) && x.category === j.category);
  const fallback = jobs.filter(x => String(x.id) !== String(j.id) && x.category !== j.category);
  return [...sameCategory, ...fallback].slice(0, 3);
}

function render(j) {
  currentJob = j || null;
  if (!j) {
    main.innerHTML = `<section class="jobEmpty"><p class="eyebrow">Job not found</p><h1>This job is no longer available.</h1><p>Browse current listings, or search by category and location.</p><a class="btn" href="index.html#jobs">Browse latest jobs</a></section>`;
    return;
  }

  setMeta(j);
  const left = j.deadline ? daysLeft(j.deadline) : null;
  const deadlineText = left === null ? 'Deadline not stated' : left < 0 ? 'Deadline passed' : left === 0 ? 'Closes today' : `${left} day${left === 1 ? '' : 's'} left`;
  const saved = JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]').map(String).includes(String(j.id));
  const applyButton = isExternalApply(j)
    ? `<a class="btn accent applyPrimary applyLink" href="${esc(j.applyUrl)}" target="_blank" rel="noopener noreferrer">Apply on employer site ↗</a>`
    : `<button class="btn accent applyPrimary" type="button" disabled>Apply link being verified</button>`;

  main.innerHTML = `
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <a href="index.html">Home</a><span aria-hidden="true">›</span>
    <a href="index.html#jobs">Jobs</a><span aria-hidden="true">›</span>
    <a href="index.html?category=${encodeURIComponent(j.category)}#jobs">${esc(j.category)}</a><span aria-hidden="true">›</span>
    <span aria-current="page">${esc(j.title)}</span>
  </nav>

  <a class="backLink" href="index.html#jobs">← Back to latest jobs</a>

  <section class="jobHero">
    <div class="jobHeroText">
      <div class="jobBadges">
        <span class="tag">${esc(j.category)}</span>
        ${j.featured ? '<span class="tag featuredTag">Featured</span>' : ''}
        ${j.sourceUrl&&j.verifiedDate?'<span class="tag verifiedTag">Source checked '+esc(niceDate(j.verifiedDate))+'</span>':'<span class="tag">Source incomplete</span>'}
      </div>
      <h1>${esc(j.title)}</h1>
      <p class="jobCompany">${esc(j.company)} <span>• ${esc(j.location)}</span></p>
      <p class="jobSummary">${esc(j.summary)}</p>
      <div class="jobFacts" aria-label="Job facts">
        <span><b>${esc(salaryText(j))}</b><small>salary</small></span>
        <span><b>${esc(j.type)}</b><small>${esc(j.workMode)}</small></span>
        <span><b>${j.deadline ? esc(niceDate(j.deadline)) : 'Not stated'}</b><small>${esc(deadlineText)}</small></span>
        <span><b>${j.posted ? esc(niceDate(j.posted)) : esc(niceDate(j.verifiedDate))}</b><small>${j.posted ? 'date posted' : 'checked date'}</small></span>
      </div>
    </div>
    <aside class="applyCard" aria-label="Apply for this job">
      <p class="eyebrow darkEyebrow">Apply</p>
      <h2>${esc(salaryText(j))}</h2>
      <dl>
        <div><dt>Location</dt><dd>${esc(j.location)}</dd></div>
        <div><dt>Job type</dt><dd>${esc(j.type)} • ${esc(j.workMode)}</dd></div>
        <div><dt>Deadline</dt><dd>${j.deadline ? esc(niceDate(j.deadline)) + ' (' + esc(deadlineText) + ')' : 'Deadline not stated by employer'}</dd></div>
        <div><dt>Experience</dt><dd>${esc(j.experience)}</dd></div>
        ${j.licence ? `<div><dt>Licence gate</dt><dd>${esc(j.licence)}</dd></div>` : ''}
      </dl>
      ${applyButton}
      <p class="applyNote">You will continue on the employer application page. ${j.verifiedDate?'Source checked '+esc(niceDate(j.verifiedDate))+'.':'Checked date not recorded.'}</p>
      <button class="btn ghost tailorBtn" type="button" id="tailorCv">Tailor my CV with Muse</button>
      <div class="jobActions">
        <button type="button" id="saveJob" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save job'}</button>
        <button type="button" id="shareJob">Share</button>
        <button type="button" id="reportJob">Report scam</button>
      </div>
      <p id="jobActionMsg" class="jobActionMsg" role="status"></p>
      <p class="safetyMini">Never pay an application fee. Never send BVN, OTP or bank details.</p>
    </aside>
  </section>

  <div class="jobLayout">
    <article class="jobArticle">

      <section class="rmCard" aria-label="Verification report">
        <p class="eyebrow darkEyebrow">Verification evidence</p>
        <h2>Verification report</h2>
        <table class="rmTable">
          <tr><th>Employer</th><td>${esc(j.company)}</td></tr>
          <tr><th>Vacancy</th><td>${esc(j.title)}</td></tr>
          <tr><th>Location</th><td>${esc(j.location)}</td></tr>
          <tr><th>Salary</th><td>${esc(salaryText(j))}</td></tr>
          <tr><th>Employment</th><td>${esc(j.type)} · ${esc(j.workMode)}</td></tr>
          <tr><th>Published</th><td>${j.posted ? esc(niceDate(j.posted)) : 'Date not stated by employer'}</td></tr>
          <tr><th>Deadline</th><td>${j.deadline ? esc(niceDate(j.deadline)) : 'Deadline not stated'}</td></tr>
          <tr><th>Source</th><td>${j.sourceUrl ? `<a href="${esc(j.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc((()=>{try{return new URL(j.sourceUrl).hostname.replace(/^www\./,'')}catch(e){return 'Employer source'}})())} ↗</a>` : 'Source not recorded'}</td></tr>
          <tr><th>Verification</th><td>${left !== null && left < 0 ? '🔴 Expired' : j.sourceUrl && j.verifiedDate ? '🟢 Source checked' : '🟡 Source incomplete'}</td></tr>
          <tr><th>Last checked</th><td>${j.verifiedDate?esc(niceDate(j.verifiedDate)):'Not recorded'}</td></tr>
          <tr><th>NYSC</th><td>${/nysc/i.test(JSON.stringify(j)) ? 'Mentioned by employer, read requirements carefully' : 'Not mentioned by employer, eligibility unconfirmed'}</td></tr>
        </table>
        <p>Report suspicious or expired vacancies. Never pay an application, training, medical or visa fee to apply.</p><button class="reportJobBtn" type="button">🚩 Report this listing</button>
      </section>

      <section class="eligCard" aria-label="Eligibility checker">
        <p class="eyebrow darkEyebrow">Am I eligible?</p>
        <h2>Check yourself against the published requirements</h2>
        <p>Answer five quick questions. The result uses only what this advert actually states. Anything the employer did not state is shown as unconfirmed, never invented. Nothing you enter is sent or stored.</p>
        <form id="eligForm" class="eligGrid">
          <label>Highest qualification
            <select id="eligQual" required>
              <option value="">Choose</option>
              <option value="1">SSCE / WAEC / NECO</option>
              <option value="2">OND / NCE / Diploma</option>
              <option value="3">HND</option>
              <option value="4">Bachelor degree</option>
              <option value="5">Master degree</option>
              <option value="6">PhD / Doctorate</option>
            </select></label>
          <label>Graduation year
            <input id="eligYear" type="number" min="1970" max="2035" placeholder="e.g. 2024"></label>
          <label>NYSC status
            <select id="eligNysc" required>
              <option value="">Choose</option>
              <option value="completed">Completed NYSC</option>
              <option value="serving">Currently serving</option>
              <option value="yet">Yet to serve</option>
              <option value="exempt">Exempted</option>
              <option value="na">Not applicable</option>
            </select></label>
          <label>Years of relevant experience
            <input id="eligExp" type="number" min="0" max="60" step="0.5" required placeholder="e.g. 2"></label>
          <label>Your location
            <input id="eligLoc" type="text" placeholder="e.g. Lagos, Abeokuta, Remote"></label>
          <label>Professional licence (if any)
            <input id="eligLic" type="text" placeholder="e.g. MBBS, Call to Bar, ICAN, none"></label>
        </form>
        <button class="btn" type="button" id="eligCheck">Am I eligible?</button>
        <div class="eligResult" id="eligResult" role="status" aria-live="polite"></div>
      </section>
      <section>
        <p class="eyebrow darkEyebrow">About the role</p>
        <h2>Job description</h2>
        <p>${esc(j.description)}</p>
      </section>

      <section>
        <h2>Key responsibilities</h2>
        ${list(j.responsibilities)}
      </section>

      <section>
        <h2>Requirements</h2>
        ${list(j.requirements)}
      </section>

      <section>
        <h2>Qualifications</h2>
        ${list(j.qualifications)}
        ${j.licence ? `<div class="licenceCallout"><b>Licence requirement</b><span>${esc(j.licence)}. Apply only if you meet this requirement or the employer confirms an accepted alternative.</span></div>` : ''}
      </section>

      <section>
        <h2>Benefits</h2>
        ${list(j.benefits)}
      </section>

      <section class="howApply">
        <p class="eyebrow darkEyebrow">Application route</p>
        <h2>How to apply</h2>
        <ol>${(j.howToApply || []).map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        ${applyButton}
      </section>
    </article>

    <aside class="jobSide">
      <section class="sideCard employerCard">
        <div class="employerMark" aria-hidden="true">${esc(j.company.charAt(0) || 'W')}</div>
        <h2>${esc(j.company)}</h2>
        <p>${esc(j.verificationNote)}</p>
        <dl>
          <div><dt>Listing source</dt><dd>${j.sourceUrl ? 'Employer source recorded' : 'Source not recorded'}</dd></div>
          <div><dt>Category</dt><dd>${esc(j.category)}</dd></div>
          <div><dt>Location</dt><dd>${esc(j.location)}</dd></div>
        </dl>
      </section>

      <section class="sideCard museCard">
        <p class="eyebrow">Muse CV Studio</p>
        <h2>Make your CV match this job</h2>
        <p>The review marks missing keywords and weak bullets for ${esc(j.title)}. It does not add qualifications you do not have.</p>
        <button class="btn accent" type="button" id="tailorCvSide">Tailor my CV</button>
        <small>Free Basic review • Premium CV rewrite ₦3,000</small>
      </section>

      <section class="sideCard safetyCard">
        <h2>Stay safe</h2>
        <p>WorkNaija Daily never charges job seekers to apply. Report any employer asking for recruitment fees, BVN, OTP, bank details or ID copies before a proper written offer.</p>
        <button class="btn ghost" type="button" id="reportJobSide">Report this listing</button>
      </section>
    </aside>
  </div>

  <section class="similarJobs">
    <div class="head"><div><p class="eyebrow darkEyebrow">Same category first</p><h2>Similar jobs</h2></div><a class="btn ghost" href="index.html#jobs">View all jobs</a></div>
    <div class="jobGrid">
      ${similarJobs(j).map(x => `
        <article class="job">
          <h3><a href="${detailUrl(x)}">${esc(x.title)}</a></h3>
          <div class="company">${esc(x.company)}</div>
          <div class="meta"><span class="jobPlace">${esc(x.location)}</span><span class="jobDeadline">${x.deadline ? 'Closes ' + esc(niceDate(x.deadline)) : 'Deadline not stated'}</span></div>
          <div class="evidenceLine"><span><b>${x.verifiedDate?'Checked '+esc(niceDate(x.verifiedDate)):'Checked date not recorded'}</b></span></div><a class="btn" href="${detailUrl(x)}">View job →</a>
        </article>`).join('')}
    </div>
  </section>

  <div class="mobileApplyBar">
    <div><b>${esc(salaryText(j))}</b><span>${esc(deadlineText)}</span></div>
    ${isExternalApply(j)
      ? `<a class="btn accent applyLink" href="${esc(j.applyUrl)}" target="_blank" rel="noopener noreferrer">Apply now ↗</a>`
      : '<button class="btn accent" type="button" id="mobileTailor">Tailor CV</button>'}
  </div>`;

  const msg = document.querySelector('#jobActionMsg');
  const tailor = () => {
    localStorage.setItem('worknaijaCvTarget', JSON.stringify({
      jobId:j.id,
      title:j.title,
      company:j.company,
      category:j.category,
      description:[j.summary, 'Responsibilities:', ...(j.responsibilities || []), 'Requirements:', ...(j.requirements || [])].join('\n')
    }));
    location.href = 'cv-studio.html';
  };
  document.querySelector('#tailorCv')?.addEventListener('click', tailor);
  document.querySelector('#tailorCvSide')?.addEventListener('click', tailor);
  document.querySelector('#mobileTailor')?.addEventListener('click', tailor);

  document.querySelector('#saveJob')?.addEventListener('click', event => {
    const savedJobs = new Set(JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]').map(String));
    if (savedJobs.has(String(j.id))) savedJobs.delete(String(j.id)); else savedJobs.add(String(j.id));
    localStorage.setItem('worknaijaSavedJobs', JSON.stringify([...savedJobs]));
    const isSaved = savedJobs.has(String(j.id));
    event.currentTarget.textContent = isSaved ? '♥ Saved' : '♡ Save job';
    event.currentTarget.setAttribute('aria-pressed', String(isSaved));
    msg.textContent = isSaved ? 'Job saved on this device.' : 'Job removed from saved jobs.';
  });

  document.querySelector('#shareJob')?.addEventListener('click', async () => {
    const shareData = {title:`${j.title} at ${j.company}`, text:`${j.title} in ${j.location}, ${salaryText(j)}. View full details on WorkNaija Daily.`, url:location.href};
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(location.href); msg.textContent = 'Job link copied.'; }
    } catch (error) {
      if (error?.name !== 'AbortError') msg.textContent = 'Copy this page link from your browser to share the job.';
    }
  });

  const report = async () => {
    msg.textContent = 'Sending your report…';
    const configured = db ? await db.isConfigured() : false;
    if (configured) {
      try {
        await db.reportScam(j);
        msg.textContent = 'Report sent to WorkNaija Daily for review. Do not pay any fee or send sensitive details.';
      } catch (err) {
        msg.textContent = `Your report could not be sent (${err.message || 'network error'}). Do not pay any fee or send sensitive details, and please try again.`;
      }
    } else {
      const reports = JSON.parse(localStorage.getItem('worknaijaReports') || '[]');
      reports.push({jobId:j.id, title:j.title, company:j.company, reportedAt:new Date().toISOString(), localOnly:true});
      localStorage.setItem('worknaijaReports', JSON.stringify(reports));
      msg.textContent = 'Setup required: scam reports are not open yet, so this report was saved on this browser only and NOT sent. Do not pay any fee or send sensitive details.';
    }
    document.querySelector('.safetyCard')?.scrollIntoView({behavior:'smooth', block:'center'});
  };
  document.querySelector('#reportJob')?.addEventListener('click', report);
  document.querySelector('#reportJobSide')?.addEventListener('click', report);
  document.querySelectorAll('.reportJobBtn').forEach(b => b.addEventListener('click', report));
  const eligBtn = document.querySelector('#eligCheck');
  if (eligBtn) eligBtn.addEventListener('click', () => {
    const out = document.querySelector('#eligResult');
    const qual = +document.querySelector('#eligQual').value;
    const year = +document.querySelector('#eligYear').value || 0;
    const nysc = document.querySelector('#eligNysc').value;
    const exp = parseFloat(document.querySelector('#eligExp').value);
    const loc = document.querySelector('#eligLoc').value.trim().toLowerCase();
    const lic = document.querySelector('#eligLic').value.trim().toLowerCase();
    if (!qual || !nysc || Number.isNaN(exp)) {
      out.className = 'eligResult show maybe';
      out.innerHTML = '<b>Answer qualification, NYSC status and years of experience first.</b>';
      return;
    }
    const text = [j.education, j.experience, j.licence, ...(j.requirements || []), ...(j.qualifications || [])].join(' ');
    const low = text.toLowerCase();
    const hard = [], soft = [], good = [];
    /* Qualification: only gates the advert states. */
    let need = 0, needLabel = '';
    if (/phd|doctorate/.test(low)) { need = 6; needLabel = 'a PhD or doctorate'; }
    else if (/master|advanced (university )?degree|msc|mba|mph/.test(low)) { need = 5; needLabel = 'a master or advanced degree'; }
    else if (/bachelor|b\.sc|b\.a\b|degree in|university degree|first degree/.test(low)) { need = 4; needLabel = 'a bachelor degree'; }
    else if (/\bhnd\b/.test(low)) { need = 3; needLabel = 'an HND'; }
    else if (/\bond\b|\bnce\b|national diploma|\bdiploma\b/.test(low)) { need = 2; needLabel = 'an OND, NCE or diploma'; }
    else if (/\bssce\b|\bwaec\b|\bneco\b/.test(low)) { need = 1; needLabel = 'SSCE, WAEC or NECO'; }
    if (/degree-level|or equivalent experience|equivalent developer experience/.test(low) && need <= 4) { need = 0; soft.push('The advert accepts a degree-level qualification or equivalent experience, so qualification is judged by the employer, not a hard gate here.'); }
    if (need && qual < need) hard.push('The advert asks for ' + needLabel + '; your stated qualification is below that.');
    else if (need) good.push('Your qualification meets the stated level (' + needLabel + '). Field of study still matters; read the requirements.');
    else soft.push('The advert does not state a minimum qualification level clearly, so this is unconfirmed.');
    /* Experience years stated in the advert. */
    const expMatch = String(j.experience || '').match(/(\d+(?:\.\d+)?)\s*(?:\+|to|-|years|yrs)/i) || low.match(/(?:minimum|at least)\s*(\d+(?:\.\d+)?)\s*years/);
    const needExp = expMatch ? parseFloat(expMatch[1]) : null;
    if (needExp !== null && exp < needExp) hard.push('The advert asks for at least ' + needExp + ' years of experience; you entered ' + exp + '.');
    else if (needExp !== null) good.push('Your ' + exp + ' years meets the stated ' + needExp + ' years minimum.');
    else soft.push('No clear years-of-experience minimum is stated, so experience fit is unconfirmed.');
    /* NYSC: only what the employer mentions. */
    if (/completed nysc|nysc discharge|post[- ]?nysc|finished nysc/.test(low)) {
      if (nysc === 'completed' || nysc === 'exempt') good.push('NYSC completed or exempted, as the advert requires.');
      else hard.push('The advert requires completed NYSC; your status does not meet that yet.');
    } else if (/nysc/.test(low)) {
      soft.push('The advert mentions NYSC without a clear completed-versus-yet-to-serve rule. Read that line carefully or ask the employer.');
    } else {
      soft.push('The employer does not mention NYSC, so NYSC eligibility is unconfirmed. Do not assume either way.');
    }
    /* Licence gate. */
    if (j.licence) {
      const licLow = String(j.licence).toLowerCase();
      const hardLicence = /mbbs|call to bar|coren|ican|trcn|cips|registration with|practising|practicing|licensed|licence required|license required/.test(licLow)
        && !/advantage|preferred|welcome/.test(licLow);
      if (!hardLicence) soft.push('Gate or note stated by employer: ' + j.licence + '. Read it as written; it is not treated here as a hard licence block.');
      else if (lic && lic !== 'none' && lic !== 'no') soft.push('Licence gate stated: ' + j.licence + '. You entered "' + lic + '"; the employer decides if it matches.');
      else hard.push('Licence gate stated: ' + j.licence + '. Without that licence or an employer-confirmed alternative, do not apply as if qualified.');
    }
    /* Graduation year sanity and stated windows. */
    const nowYear = new Date().getFullYear();
    if (year && year > nowYear) soft.push('Graduation year ' + year + ' is in the future. If you are still in school, entry-level and internship roles fit better.');
    const win = low.match(/graduat\w*[^.]{0,60}?(\d+)\s*years/);
    if (win && year && nowYear - year > +win[1]) hard.push('The advert limits graduation to within ' + win[1] + ' years; ' + year + ' falls outside that.');
    /* Location: never a hard fail unless the advert demands residence. */
    const jobLoc = String(j.location || '').toLowerCase();
    if (/remote/.test(jobLoc + ' ' + String(j.type || '').toLowerCase())) good.push('Remote role, so your location is not a stated barrier. Nigeria eligibility is shown in the verification report.');
    else if (loc && jobLoc.includes(loc)) good.push('You are already in the job location (' + j.location + ').');
    else if (/must (reside|live)|resident in|based in/.test(low) && loc && !jobLoc.includes(loc)) hard.push('The advert asks for someone based in ' + j.location + '; you entered a different location.');
    else if (loc) soft.push('Job is in ' + j.location + '. Relocation or commuting is your decision; the advert does not state a residence rule.');
    else soft.push('Location not entered. The job is in ' + j.location + '.');
    /* Deadline. */
    const dl = j.deadline ? Math.round((new Date(String(j.deadline).slice(0,10) + 'T00:00:00') - new Date()) / 864e5) : null;
    if (dl !== null && dl < 0) hard.push('The stated deadline has passed. Treat this listing as expired.');
    const verdict = hard.length ? ['no', '🔴 Not eligible on the published requirements']
      : soft.length ? ['maybe', '🟡 Potentially eligible, with unconfirmed points']
      : ['ok', '🟢 Eligible on the published requirements'];
    const items = [...hard.map(x => '✗ ' + x), ...good.map(x => '✓ ' + x), ...soft.map(x => '? ' + x)];
    out.className = 'eligResult show ' + verdict[0];
    out.innerHTML = '<b>' + verdict[1] + '</b><ul>' + items.map(x => '<li>' + esc(x) + '</li>').join('') +
      '</ul><p>This checker reads only the published advert. It is not a shortlisting promise and the employer makes the final decision.</p>';
  });

}

/* Apply clicks are recorded as analytics events without delaying the
   employer application page opening in a new tab. */
main.addEventListener('click', event => {
  if (event.target.closest('.applyLink') && currentJob && db) {
    db.trackEvent('apply_click', currentJob, { apply_url: currentJob.applyUrl });
  }
});

function showJob(j) {
  render(j);
  const key = j ? String(j.dbId || j.id) : '';
  if (j && db && key !== viewedJobKey) {
    viewedJobKey = key;
    db.trackEvent('job_view', j, {});
  }
}

/* Static verified listing renders instantly when it matches. When Supabase is
   configured, the published database version (and database similar jobs)
   replaces it; database-only jobs load straight from the database. */
const staticJob = findStatic();
if (staticJob) showJob(staticJob);
if (db && (requestedId || requestedSlug)) {
  db.fetchPublishedJob(requestedId && db.isUuid(requestedId) ? requestedId : (requestedSlug || requestedId))
    .then(async dbJob => {
      if (dbJob) {
        try {
          const dbJobs = await db.fetchPublishedJobs();
          if (dbJobs.length) jobs = dbJobs;
        } catch (e) { /* similar jobs stay static */ }
        showJob(dbJob);
      } else if (!staticJob) {
        showJob(null);
      }
    })
    .catch(() => { if (!staticJob) showJob(null); });
} else if (!staticJob) {
  showJob(null);
}

const menu = document.querySelector('#menu');
menu?.addEventListener('click', () => {
  const nav = document.querySelector('nav');
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
