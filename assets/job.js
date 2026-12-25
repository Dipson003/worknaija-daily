const jobs = window.WORKNAIJA_JOBS || [];
const main = document.querySelector('#jobMain');
const params = new URLSearchParams(location.search);
const requestedId = Number(params.get('id'));
const requestedSlug = params.get('slug');
const job = jobs.find(j => j.id === requestedId) || jobs.find(j => j.slug === requestedSlug) || jobs[0];

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '₦' + Number(n || 0).toLocaleString('en-NG');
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
const detailUrl = j => `job.html?id=${encodeURIComponent(j.id)}`;
const isExternalApply = j => /^https?:\/\//i.test(j.applyUrl || '') && !j.sample && j.verifiedEmployer === true;

function setMeta(j) {
  const title = `${j.title} at ${j.company} in ${j.location} | WorkNaija Daily`;
  const description = `${j.title} job in ${j.location}. ${money(j.salary)} per month, ${j.type}, deadline ${niceDate(j.deadline)}. View responsibilities, requirements${j.licence ? ', licence gate' : ''} and the official application route.`;
  document.title = title;
  const set = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
  set('meta[name="description"]', 'content', description);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', description);
  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
  robots.content = j.sample ? 'noindex,follow' : 'index,follow';

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
  canonical.href = new URL(detailUrl(j), location.href).href;

  const schema = {
    '@context':'https://schema.org',
    '@type':'JobPosting',
    title:j.title,
    description:[j.summary, ...(j.responsibilities || []), ...(j.requirements || [])].join(' '),
    datePosted:j.posted,
    validThrough:j.deadline,
    employmentType:String(j.employmentType || j.type).toUpperCase().replace(' ', '_'),
    hiringOrganization:{'@type':'Organization', name:j.company},
    jobLocation:{'@type':'Place', address:{'@type':'PostalAddress', addressLocality:j.location, addressCountry:'NG'}},
    baseSalary:{'@type':'MonetaryAmount', currency:j.currency || 'NGN', value:{'@type':'QuantitativeValue', value:j.salary, unitText:'MONTH'}},
    qualifications:(j.qualifications || []).join('; '),
    responsibilities:(j.responsibilities || []).join('; '),
    url:canonical.href
  };
  if (j.workMode === 'Remote') schema.jobLocationType = 'TELECOMMUTE';
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

function similarJobs(j) {
  const sameCategory = jobs.filter(x => x.id !== j.id && x.category === j.category);
  const fallback = jobs.filter(x => x.id !== j.id && x.category !== j.category);
  return [...sameCategory, ...fallback].slice(0, 3);
}

function render(j) {
  if (!j) {
    main.innerHTML = `<section class="jobEmpty"><p class="eyebrow">Job not found</p><h1>This job is no longer available.</h1><p>Browse the latest verified jobs across every profession.</p><a class="btn" href="index.html#jobs">Browse latest jobs</a></section>`;
    return;
  }

  setMeta(j);
  const left = daysLeft(j.deadline);
  const deadlineText = left < 0 ? 'Deadline passed' : left === 0 ? 'Closes today' : `${left} day${left === 1 ? '' : 's'} left`;
  const saved = JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]').includes(j.id);
  const applyButton = isExternalApply(j)
    ? `<a class="btn accent applyPrimary" href="${esc(j.applyUrl)}" target="_blank" rel="noopener noreferrer">Apply on employer site ↗</a>`
    : `<button class="btn accent applyPrimary" type="button" disabled aria-describedby="previewApplyNote">Applications open after verification</button>`;

  main.innerHTML = `
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <a href="index.html">Home</a><span aria-hidden="true">›</span>
    <a href="index.html#jobs">Jobs</a><span aria-hidden="true">›</span>
    <a href="index.html#jobs">${esc(j.category)}</a><span aria-hidden="true">›</span>
    <span aria-current="page">${esc(j.title)}</span>
  </nav>

  <a class="backLink" href="index.html#jobs">← Back to latest jobs</a>

  <section class="jobHero">
    <div class="jobHeroText">
      <div class="jobBadges">
        <span class="tag">${esc(j.category)}</span>
        ${j.featured ? '<span class="tag featuredTag">Featured</span>' : ''}
        ${j.sample ? '<span class="tag previewTag">Preview listing</span>' : '<span class="tag verifiedTag">✓ Verified route</span>'}
      </div>
      <h1>${esc(j.title)}</h1>
      <p class="jobCompany">${esc(j.company)} <span>• ${esc(j.location)}</span></p>
      <p class="jobSummary">${esc(j.summary)}</p>
      <div class="jobFacts" aria-label="Job facts">
        <span><b>${money(j.salary)}</b><small>per month</small></span>
        <span><b>${esc(j.type)}</b><small>${esc(j.workMode)}</small></span>
        <span><b>${esc(niceDate(j.deadline))}</b><small>${esc(deadlineText)}</small></span>
        <span><b>${esc(niceDate(j.posted))}</b><small>date posted</small></span>
      </div>
    </div>
    <aside class="applyCard" aria-label="Apply for this job">
      <p class="eyebrow darkEyebrow">Apply</p>
      <h2>${money(j.salary)}<span>/month</span></h2>
      <dl>
        <div><dt>Location</dt><dd>${esc(j.location)}</dd></div>
        <div><dt>Job type</dt><dd>${esc(j.type)} • ${esc(j.workMode)}</dd></div>
        <div><dt>Deadline</dt><dd>${esc(niceDate(j.deadline))} (${esc(deadlineText)})</dd></div>
        <div><dt>Experience</dt><dd>${esc(j.experience)}</dd></div>
        ${j.licence ? `<div><dt>Licence gate</dt><dd>${esc(j.licence)}</dd></div>` : ''}
      </dl>
      ${applyButton}
      ${j.sample ? '<p id="previewApplyNote" class="previewNote">Preview listing for approval. The official employer application link is added when a verified vacancy replaces it.</p>' : '<p class="previewNote">You will continue on the employer official application page.</p>'}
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
      <section>
        <p class="eyebrow darkEyebrow">About the role</p>
        <h2>Job description</h2>
        <p>${esc(j.description)}</p>
        <p>The successful candidate will work in ${esc(j.location)} on a ${esc(j.type.toLowerCase())} basis, communicate clearly, protect confidential information and deliver measurable quality work.</p>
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
        <p class="eyebrow darkEyebrow">Next step</p>
        <h2>How to apply</h2>
        <ol>${(j.howToApply || []).map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        ${applyButton}
      </section>
    </article>

    <aside class="jobSide">
      <section class="sideCard employerCard">
        <div class="employerMark" aria-hidden="true">${esc(j.company.replace(/^Sample\s+/i,'').charAt(0) || 'W')}</div>
        <h2>${esc(j.company)}</h2>
        <p>${esc(j.verificationNote)}</p>
        <dl>
          <div><dt>Employer status</dt><dd>${j.verifiedEmployer ? 'Verified employer' : 'Verification pending'}</dd></div>
          <div><dt>Category</dt><dd>${esc(j.category)}</dd></div>
          <div><dt>Location</dt><dd>${esc(j.location)}</dd></div>
        </dl>
      </section>

      <section class="sideCard museCard">
        <p class="eyebrow">Muse CV Studio</p>
        <h2>Make your CV match this job</h2>
        <p>Muse helps you highlight real experience, keywords and achievements for ${esc(j.title)} without inventing qualifications.</p>
        <button class="btn accent" type="button" id="tailorCvSide">Tailor my CV</button>
        <small>Free Basic review • Premium tailored CV ₦3,000</small>
      </section>

      <section class="sideCard safetyCard">
        <h2>Stay safe</h2>
        <p>WorkNaija Daily never charges job seekers to apply. Report any employer asking for recruitment fees, BVN, OTP, bank details or ID copies before a proper written offer.</p>
        <button class="btn ghost" type="button" id="reportJobSide">Report this listing</button>
      </section>
    </aside>
  </div>

  <section class="similarJobs">
    <div class="head"><div><p class="eyebrow darkEyebrow">Keep exploring</p><h2>Similar jobs</h2></div><a class="btn ghost" href="index.html#jobs">View all jobs</a></div>
    <div class="jobGrid">
      ${similarJobs(j).map(x => `
        <article class="job">
          <div class="tags"><span class="tag">${esc(x.category)}</span><span class="tag salary">${money(x.salary)}/month</span>${x.sample ? '<span class="tag previewTag">Preview</span>' : ''}</div>
          <h3><a href="${detailUrl(x)}">${esc(x.title)}</a></h3>
          <div class="company">${esc(x.company)}</div>
          <div class="meta">${esc(x.location)} • ${esc(x.type)}<br>Deadline ${esc(niceDate(x.deadline))}${x.licence ? `<br>Licence: ${esc(x.licence)}` : ''}</div>
          <p>${esc(x.summary)}</p>
          <a class="btn" href="${detailUrl(x)}">View full job →</a>
        </article>`).join('')}
    </div>
  </section>

  <div class="mobileApplyBar">
    <div><b>${money(j.salary)}/month</b><span>${esc(deadlineText)}</span></div>
    ${isExternalApply(j)
      ? `<a class="btn accent" href="${esc(j.applyUrl)}" target="_blank" rel="noopener noreferrer">Apply now ↗</a>`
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
    location.href = 'index.html#cv-studio';
  };
  document.querySelector('#tailorCv')?.addEventListener('click', tailor);
  document.querySelector('#tailorCvSide')?.addEventListener('click', tailor);
  document.querySelector('#mobileTailor')?.addEventListener('click', tailor);

  document.querySelector('#saveJob')?.addEventListener('click', event => {
    const savedJobs = new Set(JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]'));
    if (savedJobs.has(j.id)) savedJobs.delete(j.id); else savedJobs.add(j.id);
    localStorage.setItem('worknaijaSavedJobs', JSON.stringify([...savedJobs]));
    const isSaved = savedJobs.has(j.id);
    event.currentTarget.textContent = isSaved ? '♥ Saved' : '♡ Save job';
    event.currentTarget.setAttribute('aria-pressed', String(isSaved));
    msg.textContent = isSaved ? 'Job saved on this device.' : 'Job removed from saved jobs.';
  });

  document.querySelector('#shareJob')?.addEventListener('click', async () => {
    const shareData = {title:`${j.title} at ${j.company}`, text:`${j.title} in ${j.location}, ${money(j.salary)} per month. View full details on WorkNaija Daily.`, url:location.href};
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(location.href); msg.textContent = 'Job link copied.'; }
    } catch (error) {
      if (error?.name !== 'AbortError') msg.textContent = 'Copy this page link from your browser to share the job.';
    }
  });

  const report = () => {
    const reports = JSON.parse(localStorage.getItem('worknaijaReports') || '[]');
    reports.push({jobId:j.id, title:j.title, company:j.company, reportedAt:new Date().toISOString(), status:'pending review'});
    localStorage.setItem('worknaijaReports', JSON.stringify(reports));
    msg.textContent = 'Report recorded for review. Do not pay any fee or send sensitive details.';
    document.querySelector('.safetyCard')?.scrollIntoView({behavior:'smooth', block:'center'});
  };
  document.querySelector('#reportJob')?.addEventListener('click', report);
  document.querySelector('#reportJobSide')?.addEventListener('click', report);
}

render(job);

const menu = document.querySelector('#menu');
menu?.addEventListener('click', () => {
  const nav = document.querySelector('nav');
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
