const staticJobs = window.WORKNAIJA_JOBS || [];
let jobs = staticJobs;
const db = window.WorkNaijaSupabase || null;
const main = document.querySelector('#jobMain, main.jobMain, #mainContent');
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
const splitBenefits=items=>[...new Set((items||[]).flatMap(x=>String(x).split(/(?<=[a-z])(?=[A-Z])|•/).map(y=>y.trim()).filter(Boolean)))];
const cleanAbout=text=>{const seen=new Set();const kept=String(text||'').split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>{if(!x)return false;const k=x.toLowerCase();if(seen.has(k))return false;seen.add(k);return !/\bapply\s+(by|via|through|to|online)\b|\bsend\s+(your\s+)?(cv|application|resume)\b|\bemail\s+your\b|how to apply/i.test(x);});return kept.length?kept.join(' '):String(text||'');};
const cardStatusLine=j=>{const r=receiptData(j,false);const t=applyRoute(j).trustLabel;const c=r.pausedReason==='scam_warning'?['Scam warning: do not apply','warn']:r.paused?['Do not apply yet','warn']:/^Third-party/.test(t)?['Third-party listing checked','third']:/^Official/.test(t)?['Official portal checked','ok']:['Employer website checked','ok'];const d=j.verifiedDate?' · '+niceDate(j.verifiedDate).replace(/ \d{4}$/,''):'';return `<p class="cardStatus cardStatus-${c[1]}"><span class="cardStatusDot" aria-hidden="true"></span>${esc(c[0])}${esc(d)}</p>`;};
const detailUrl = j => j.slug ? `/jobs/${encodeURIComponent(j.slug)}` : `/job?id=${encodeURIComponent(j.id)}`;
const isExpiredJob=j=>Boolean(j.deadline&&new Date(String(j.deadline).slice(0,10)+'T23:59:59+01:00')<new Date());
const isExternalApply = j => !isExpiredJob(j)&&!receiptData(j,false).paused&&applyRoute(j).type!=='none_found'&&Boolean(applyRoute(j).href) && j.verifiedEmployer !== false;
const lagosToday = () => new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'});
const deadlineDiff = value => { if(!value) return null; const a=Date.parse(String(value).slice(0,10)+'T00:00:00Z'), b=Date.parse(lagosToday()+'T00:00:00Z'); return Number.isNaN(a)||Number.isNaN(b)?null:Math.round((a-b)/86400000); };
const closing48 = j => { const d=deadlineDiff(j&&j.deadline); return d===0||d===1; };
const statedSalary = j => { const t=String(j.salaryDisplay||'').trim(); if(t&&!/not stated/i.test(t)) return t; return Number(j.salary)>0?salaryText(j):''; };
const whatsappShare = j => { const u=new URL(detailUrl(j),location.origin); u.searchParams.set('s','wa3'); u.searchParams.set('ref','whatsapp-share'); return 'https://wa.me/?text='+encodeURIComponent(u.href); };
const waIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>';


const receiptHost = v => { try { return new URL(String(v || '')).hostname.replace(/^www\./,'').toLowerCase(); } catch(e) { return ''; } };
const receiptRoot = h => { const p=String(h||'').split('.').filter(Boolean); if(p.length<=2)return p.join('.'); return p[p.length-1].length===2&&['co','com','org','net','gov','ac','edu'].includes(p[p.length-2])?p.slice(-3).join('.'):p.slice(-2).join('.'); };
const receiptSame = (a,b) => Boolean(a&&b&&receiptRoot(a)===receiptRoot(b));
function receiptData(j, expired) {
  const employer=j.employer||{};
  const sourceUrl=j.sourceUrl||j.applyUrl||'', sourceHost=receiptHost(sourceUrl);
  const official=[...new Set([employer.website,employer.careersUrl].map(receiptHost).filter(Boolean))];
  const match=official.find(h=>receiptSame(sourceHost,h));
  const domainState=!official.length?'no_official':match?'match':'mismatch';
  const labels={employer_careers:'Employer careers page',employer_website:'Employer website',government_portal:'Government portal',job_board:'Job board listing',direct_employer_message:'Direct employer message'};
  let sourceType=labels[j.sourceType]?j.sourceType:'';
  if(!sourceType){
    if(/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$/.test(sourceHost))sourceType='government_portal';
    else if(BOARD_HOSTS.some(h=>receiptSame(sourceHost,h)))sourceType='job_board';
    else if(ATS_HOSTS.some(h=>receiptSame(sourceHost,h)))sourceType='employer_careers';
    else if(domainState==='match')sourceType=/career|vacanc|recruit|jobs?(\/|$)/i.test(sourceUrl)?'employer_careers':'employer_website';
  }
  let fee=['none_requested','not_checked','requested_held'].includes(j.feePosition)?j.feePosition:'';
  if(!fee&&/no fee[^.]{0,80}(bvn|otp)|(fee|bvn|otp)[^.]{0,80}none requested|never pay/i.test(j.verificationNote||''))fee='none_requested';
  const status=employer.profileStatus||'active';
  const pausedReason=status==='scam_warning'?'scam_warning':status==='recheck'?'recheck':fee==='requested_held'?'fee_requested':'';
  const officialSource=['employer_careers','employer_website','government_portal'].includes(sourceType);
  const stamp=pausedReason==='scam_warning'?'SCAM WARNING':pausedReason?'DO NOT APPLY YET':expired?'DEADLINE PASSED':domainState==='match'&&officialSource&&fee==='none_requested'?'SOURCE CHECKED':'SOURCE RECORDED';
  const slug=employer.slug||String(j.company||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  return {sourceUrl,sourceHost,sourceType,sourceLabel:labels[sourceType]||'Source recorded in Admin',domainState,officialHost:match||official[0]||'',fee,paused:Boolean(pausedReason),pausedReason,stamp,slug,warningNote:employer.warningNote||''};
}
const BOARD_NAMES={'myjobmag.com':'MyJobMag','hotnigerianjobs.com':'Hot Nigerian Jobs','jobzilla.ng':'Jobzilla','linkedin.com':'LinkedIn','hembarecruiter.com':'HembaRecruiter','myngojobs.com':'MyNGOJobs','entrylevel.ng':'EntryLevel','jobberman.com':'Jobberman','indeed.com':'Indeed'};
const BOARD_HOSTS=['myjobmag.com','hotnigerianjobs.com','jobzilla.ng','linkedin.com','indeed.com','glassdoor.com','jobberman.com','careers24.com','ngcareers.com','findajobinafrica.com','reliefweb.int','unjobs.org','devex.com','idealist.org','hembarecruiter.com','myngojobs.com','entrylevel.ng'];
const ATS_HOSTS=['workable.com','greenhouse.io','lever.co','ashbyhq.com','smartrecruiters.com','bamboohr.com','zohorecruit.com','recruitee.com','breezy.hr','workdayjobs.com','successfactors.com','taleo.net','avature.net','flair.hr','applytojob.com','simplicant.com','pageuppeople.com','icims.com','jobvite.com','teamtailor.com','personio.com','jazzhr.com','applicantpro.com'];
function applyRoute(j){
  const applyUrl=j.applyUrl||'', sourceUrl=j.sourceUrl||'';
  const text=[j.description,j.howToApply,j.summary].filter(Boolean).join(' ');
  const buried=[...new Set((text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)||[]).map(e=>e.replace(/[.,;:]+$/,'')))].filter(e=>!/worknaija|adeyemildpp|example\./i.test(e));
  const subject=j.applySubject||(()=>{const pats=[/subject(?:\s+line)?\s*(?:is|:|of)?\s*["“]([^"”]{3,90})["”]/i,/using\s+["“]?([^"”.,;]{3,90}?)["”]?\s+as\s+(?:the\s+)?subject/i,/with\s+(?:the\s+)?subject\s+["“]?([^"”.,;]{3,90})/i,/subject\s*:\s*([^\n.,;]{3,90})/i];for(const re of pats){const m=text.match(re);if(m&&m[1]&&!/@/.test(m[1]))return m[1].trim();}return '';})();
  const applyHost=receiptHost(applyUrl), sourceHost=receiptHost(sourceUrl);
  const isBoard=h=>BOARD_HOSTS.some(x=>receiptSame(h,x));
  const foundOnUrl=j.foundOnUrl||(isBoard(sourceHost)?sourceUrl:isBoard(applyHost)?applyUrl:'');
  const foundHost=receiptHost(foundOnUrl);
  const mailto=/^mailto:/i.test(applyUrl)?applyUrl.slice(7).split('?')[0]:'';
  const email=j.applyEmail||mailto||(isBoard(applyHost)||!applyUrl?buried[0]||'':'');
  let type=['employer_email','employer_site','official_portal','third_party_listing','none_found'].includes(j.applyRouteType)?j.applyRouteType:'';
  if(!type)type=email?'employer_email':!applyUrl?'none_found':isBoard(applyHost)?'third_party_listing':(ATS_HOSTS.some(x=>receiptSame(applyHost,x))||/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$|(^|\.)nhs\.uk$/.test(applyHost))?'official_portal':'employer_site';
  if(type==='employer_email'&&!email)type=applyUrl?'third_party_listing':'none_found';
  const foundName=BOARD_NAMES[receiptRoot(foundHost)]||foundHost;
  const label=type==='employer_email'?'Apply by email':type==='employer_site'?'Apply on employer site':type==='official_portal'?'Apply on official portal':type==='third_party_listing'?'View original vacancy on '+(BOARD_NAMES[receiptRoot(applyHost||foundHost)]||applyHost||foundHost):'Apply route not recorded';
  const trustLabel=(type==='third_party_listing'||(foundHost&&isBoard(foundHost)))?'Third-party listing checked':type==='official_portal'?'Official recruitment portal checked':'Employer website checked';
  return {type,label,email:type==='employer_email'?email:'',subject:type==='employer_email'?subject:'',href:type==='employer_email'?'mailto:'+email+(subject?'?subject='+encodeURIComponent(subject):''):applyUrl,foundOnUrl,foundHost,foundName,applyHost,trustLabel,identityConfirmed:Boolean(j.identityConfirmed)};
}
function qualificationRows(j){
  const rows=[];
  if(j.education)rows.push(['Education',j.education]);
  const expText=j.experience&&!/see requirements|not stated/i.test(j.experience)?j.experience:'';
  if(expText)rows.push(['Experience',expText]);
  if(j.licence)rows.push(['Licence',j.licence]);
  const seen=new Set(rows.map(r=>String(r[1]).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()));
  (j.qualifications||[]).filter(q=>{const key=String(q).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(seen.has(key))return false;if(j.education&&expText&&key.includes(String(j.education).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())&&/\d+\s*(to|-)\s*\d+\s*years/.test(key))return false;return true;}).forEach(q=>rows.push(['Other',q]));
  if(!rows.length)return list(['No separate qualification was stated by the employer.']);
  return `<ul class="detailList qualRows">${rows.map(r=>`<li><b>${esc(r[0])}:</b> ${esc(r[1])}</li>`).join('')}</ul>`;
}

function renderReceipt(j, expired) {
  const r=receiptData(j,expired);
  const salary=statedSalary(j);
  const pause=r.pausedReason==='scam_warning'
    ? `<div class="receiptPause" role="alert"><b>Scam warning: do not apply.</b><span>${esc(r.warningNote||'WorkNaija paused this listing after a scam report.')}</span></div>`
    : r.pausedReason==='recheck'
      ? `<div class="receiptPause" role="alert"><b>Under recheck: do not apply yet.</b><span>${esc(r.warningNote||'WorkNaija is rechecking the official route for this employer.')}</span></div>`
      : r.pausedReason==='fee_requested'
        ? '<div class="receiptPause" role="alert"><b>Listing held: do not apply.</b><span>A fee, BVN, OTP or bank detail request was recorded.</span></div>' : '';
  return `<section class="verificationReceipt" aria-label="Verification receipt">
    <div class="receiptTop"><span class="receiptStamp${r.stamp==='SOURCE CHECKED'?' receiptStampOk':r.paused?' receiptStampWarn':''}">${esc(r.stamp)}</span><span class="receiptChecked">${j.verifiedDate?'Checked '+esc(niceDate(j.verifiedDate)):'Checked date not recorded'}</span></div>
    ${pause}
    <dl class="receiptRows">
      <div><dt>Source</dt><dd>${esc(r.sourceLabel)}<small>${r.sourceUrl?`<a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(r.sourceHost||'Open source')} ↗</a>`:'Source not recorded'}</small></dd></div>
      <div><dt>Pay</dt><dd>${salary?esc(salary):'Not stated'}</dd></div>
      <div><dt>Deadline</dt><dd>${j.deadline?esc(niceDate(j.deadline)):'Not stated'}</dd></div>
    </dl>
  </section>`;
}

function setMeta(j) {
  const title = `${j.title} at ${j.company} in ${j.location} | WorkNaija Daily`;
  const description = `${j.title} job in ${j.location}. ${salaryText(j)}, ${j.type}, ${j.deadline ? 'deadline ' + niceDate(j.deadline) : 'deadline not stated'}. View responsibilities, requirements${j.licence ? ', licence gate' : ''} and how to apply.`;
  document.title = title;
  const set = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
  set('meta[name="description"]', 'content', description);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', description); set('meta[property="og:url"]','content',new URL(detailUrl(j),location.href).href); set('meta[name="twitter:card"]','content','summary_large_image'); set('meta[name="twitter:title"]','content',title); set('meta[name="twitter:description"]','content',description);
  if (j.slug) { const ogImage = new URL('/og/job/wa3/' + encodeURIComponent(j.slug) + '.jpg', location.href).href; set('meta[property="og:image"]','content',ogImage); set('meta[name="twitter:image"]','content',ogImage); }
  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
  robots.content = isExpiredJob(j) ? 'noindex,follow' : 'index,follow';

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
  canonical.href = new URL(detailUrl(j), location.href).href;

  document.querySelectorAll('script[data-worknaija-jobposting]').forEach(el => el.remove());
  if (isExpiredJob(j)) return;
  const typeText = String(j.employmentType || j.type || '').toUpperCase();
  const employmentType = [
    /FULL[ -]?TIME/.test(typeText) ? 'FULL_TIME' : null,
    /PART[ -]?TIME/.test(typeText) ? 'PART_TIME' : null,
    /CONTRACT/.test(typeText) ? 'CONTRACTOR' : null,
    /INTERN/.test(typeText) ? 'INTERN' : null,
    /TEMPORARY/.test(typeText) ? 'TEMPORARY' : null
  ].filter(Boolean);
  const schema = {
    '@context':'https://schema.org',
    '@type':'JobPosting',
    title:j.title,
    description:[j.summary, j.description, j.education ? 'Education: ' + j.education : '', j.licence ? 'Licence: ' + j.licence : '', ...(j.responsibilities || []), ...(j.requirements || []), ...(j.benefits || [])].filter(Boolean).join(' '),
    identifier:{'@type':'PropertyValue', name:'WorkNaija Daily', value:String(j.legacyId || j.id)},
    datePosted:j.posted || undefined,
    employmentType:employmentType.length ? employmentType : undefined,
    industry:j.category || undefined,
    occupationalCategory:j.category || undefined,
    hiringOrganization:{'@type':'Organization', name:j.company},
    jobLocation:{'@type':'Place', address:{'@type':'PostalAddress', addressLocality:j.location, addressCountry:/Nigeria/i.test(j.location)?'NG':/United Kingdom/i.test(j.location)?'GB':undefined}},
    qualifications:[j.education?'Education: '+j.education:'', j.experience?'Experience: '+j.experience:'', j.licence?'Licence: '+j.licence:'', ...(j.qualifications || []).filter(q=>!(j.education&&String(q).toLowerCase().includes(String(j.education).toLowerCase())&&/\d+\s*(to|-)\s*\d+\s*years/i.test(q)))].filter(Boolean).join('; ') || undefined,
    responsibilities:(j.responsibilities || []).join('; ') || undefined,
    jobBenefits:(j.benefits || []).join('; ') || undefined,
    url:canonical.href
  };
  if (j.deadline) schema.validThrough = String(j.deadline).slice(0,10) + 'T23:59:59+01:00';
  if (j.salary) schema.baseSalary = {'@type':'MonetaryAmount', currency:'NGN', value:{'@type':'QuantitativeValue', minValue:j.salary, maxValue:j.salaryMax || j.salary, unitText:'MONTH'}};
  if (/remote/i.test(j.workMode||'')) {schema.jobLocationType='TELECOMMUTE'; if(/nigeria/i.test(j.location))schema.applicantLocationRequirements={'@type':'Country',name:'Nigeria'};} schema.directApply=false;
  const script = document.createElement('script');
  script.type = 'application/ld+json'; script.dataset.worknaijaJobposting = '1';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

const initials=name=>{const w=String(name||'Employer').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return ((w[0]?.[0]||'W')+(w[1]?.[0]||w[0]?.[1]||'N')).toUpperCase()};
const ruleClass=j=>['rule-clay','rule-adire','rule-ochre',''][[...String(j.company||j.category||'')].reduce((a,c)=>a+c.charCodeAt(0),0)%4];
function heroArt(j){
 const t=(j.category+' '+j.title).toLowerCase();
 const kind=/health|nurs|medic|pharma|doctor|hospital/.test(t)?'health':/teach|school|education|tutor|lecturer/.test(t)?'education':/software|data|tech|developer|it |computer|digital|ai /.test(t)?'tech':/driver|logistics|dispatch|transport|fleet|warehouse|store keeper/.test(t)?'road':/sales|marketing|retail|commerce|shop|business development/.test(t)?'shop':/hotel|hospitality|restaurant|food|chef|waiter|cleaner|janitor/.test(t)?'hospitality':/finance|account|bank|audit|payroll/.test(t)?'finance':/government|public service|ngo|development|community/.test(t)?'civic':'office';
 const scenes={
 health:'<circle cx="600" cy="150" r="86" fill="#fffcf3"/><path d="M575 92h50v34h34v50h-34v34h-50v-34h-34v-50h34z" fill="#b2492c"/>',
 education:'<path d="M470 92c48-24 92-24 130 4v128c-38-28-82-28-130-4zM730 92c-48-24-92-24-130 4v128c38-28 82-28 130-4z" fill="#fffcf3"/><path d="M600 96v128" stroke="#274268" stroke-width="8"/>',
 tech:'<rect x="455" y="82" width="290" height="180" rx="14" fill="#123528"/><rect x="480" y="108" width="240" height="118" fill="#274268"/><path d="M515 145l-28 24 28 24M685 145l28 24-28 24M625 132l-42 86" stroke="#e3a93c" stroke-width="11" fill="none" stroke-linecap="round"/>',
 road:'<path d="M0 330L520 150h160l520 180z" fill="#274268"/><path d="M600 170v34M600 232v42M600 302v44" stroke="#f4eedc" stroke-width="14"/><rect x="470" y="96" width="260" height="92" rx="18" fill="#b2492c"/><rect x="505" y="116" width="82" height="42" fill="#cfdde8"/><rect x="606" y="116" width="82" height="42" fill="#cfdde8"/><circle cx="525" cy="196" r="24" fill="#18231c"/><circle cx="680" cy="196" r="24" fill="#18231c"/>',
 shop:'<path d="M430 120h340l-28 64H458z" fill="#b2492c"/><path d="M470 184h260v110H470z" fill="#fffcf3"/><rect x="545" y="222" width="110" height="72" fill="#274268"/><path d="M430 120l42 64M515 120l28 64M600 120v64M685 120l-28 64M770 120l-42 64" stroke="#f4eedc" stroke-width="10"/>',
 hospitality:'<path d="M430 250a170 105 0 0 1 340 0z" fill="#fffcf3"/><rect x="400" y="258" width="400" height="16" rx="8" fill="#b2492c"/><circle cx="600" cy="132" r="18" fill="#c07f1d"/><path d="M600 150v18" stroke="#18231c" stroke-width="8"/>',
 finance:'<path d="M455 286V190M555 286V140M655 286V205M755 286V105" stroke="#274268" stroke-width="46"/><path d="M430 205l110-62 92 42 138-92" stroke="#b2492c" stroke-width="13" fill="none"/><path d="M735 88h42v42" stroke="#b2492c" stroke-width="13" fill="none"/>',
 civic:'<path d="M600 72l190 76H410z" fill="#123528"/><path d="M455 170v112M545 170v112M655 170v112M745 170v112" stroke="#fffcf3" stroke-width="34"/><rect x="410" y="288" width="380" height="18" fill="#b2492c"/>',
 office:'<rect x="440" y="118" width="320" height="190" rx="18" fill="#274268"/><path d="M530 118v-28a28 28 0 0 1 28-28h84a28 28 0 0 1 28 28v28" fill="none" stroke="#123528" stroke-width="22"/><rect x="440" y="190" width="320" height="18" fill="#c07f1d"/><rect x="565" y="180" width="70" height="42" rx="8" fill="#fffcf3"/>'
 };
 return `<svg viewBox="0 0 1200 360" role="img" aria-label="Illustration related to ${esc(j.category)} work"><rect width="1200" height="360" fill="#e7ecdc"/><path d="M0 96C260 40 520 130 1200 58V0H0z" fill="#cfdde8"/><path d="M0 306C300 252 760 336 1200 272v88H0z" fill="#ead9ae"/><g stroke="#fffcf3" stroke-width="16" opacity=".75"><path d="M-20 250H1220"/><path d="M180-20v400M1020-20v400"/></g>${scenes[kind]}</svg>`;
}
function mapCard(j){
 const remote=/remote/i.test(j.workMode+' '+j.location);
 return `<section class="jobMapCard" aria-label="Job area"><svg viewBox="0 0 360 180" role="img" aria-label="Stylised area map"><rect width="360" height="180" fill="#e7ecdc"/><path d="M0 52C80 38 150 70 360 42V0H0z" fill="#cfdde8"/><path d="M0 142C90 114 210 156 360 124v56H0z" fill="#ead9ae"/><g stroke="#fffcf3" stroke-width="10" stroke-linecap="round"><path d="M-10 90h380"/><path d="M70-10v200"/><path d="M185-10c-10 76 20 134 10 200"/><path d="M300-10v200"/><path d="M-10 152c120-28 240-10 380-52"/></g><g stroke="#b9c6a4" stroke-width="3"><path d="M0 28h360"/><path d="M125 0v180"/><path d="M250 0v180"/></g></svg><div class="jobMapInfo"><b>${esc(j.location)}</b><span>${remote?'Remote role. Confirm where you must live and work from with the employer.':'Place as stated in the advert. No exact pin is shown where the advert gives only an area.'}</span></div></section>`;
}
function similarJobs(j) {
  const sameCategory = jobs.filter(x => String(x.id) !== String(j.id) && x.category === j.category && !isExpiredJob(x));
  const fallback = jobs.filter(x => String(x.id) !== String(j.id) && x.category !== j.category && !isExpiredJob(x));
  return [...sameCategory, ...fallback].slice(0, 3);
}

function render(j) {
  currentJob = j || null;
  if (!j) {
    main.innerHTML = `<section class="jobEmpty"><p class="eyebrow">Job not found</p><h1>This job is no longer available.</h1><p>Browse current listings, or search by category and location.</p><a class="btn" href="/jobs">Browse latest jobs</a></section>`;
    return;
  }

  setMeta(j);
  const left = j.deadline ? daysLeft(j.deadline) : null;
  const deadlineText = left === null ? 'Deadline not stated' : left < 0 ? 'Deadline passed' : left === 0 ? 'Closes today' : `${left} day${left === 1 ? '' : 's'} left`;
  const trackerItems = (() => { try { const t = JSON.parse(localStorage.getItem('worknaijaTrackerV1') || 'null'); return t && t.items && typeof t.items === 'object' ? t.items : null; } catch (e) { return null; } })();
  const saved = trackerItems
    ? Boolean(trackerItems[String(j.id)] && !trackerItems[String(j.id)].external && (!trackerItems[String(j.id)].stage || trackerItems[String(j.id)].stage === 'saved'))
    : [].concat(JSON.parse(localStorage.getItem('worknaijaSavedJobs')||'[]'),JSON.parse(localStorage.getItem('wn-saved')||'[]')).map(String).includes(String(j.id));
  const route = applyRoute(j);
  const applyButton = isExternalApply(j)
    ? `<a class="btn accent applyPrimary applyLink" href="${esc(route.href)}"${route.type==='employer_email'?'':' target="_blank" rel="noopener noreferrer"'}>${esc(route.label)} ↗</a>${route.type==='employer_email'&&route.subject?`<p class="applySubject">Email subject: <b>${esc(route.subject)}</b></p>`:''}${route.foundOnUrl&&route.type==='employer_email'?`<p class="applyFound">Found on ${esc(route.foundName)} · <a href="${esc(route.foundOnUrl)}" target="_blank" rel="noopener noreferrer">view original vacancy</a></p>`:''}`
    : `<button class="btn accent applyPrimary" type="button" disabled>${left!==null&&left<0?'Deadline passed':receiptData(j,false).paused?(receiptData(j,false).pausedReason==='scam_warning'?'Scam warning: do not apply':'Do not apply yet'):'Apply link being verified'}</button>`;

  main.innerHTML = `
  <a class="backLink" href="/jobs">← Latest jobs</a>
  <section class="jobDetailHero">${heroArt(j)}<a class="heroCircle heroBack" href="/jobs" aria-label="Back to jobs">←</a><a class="heroCircle heroShare waShare" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">↗</a><span class="heroCat">${esc(j.category)}</span></section>

  <section class="jobHero">
    <div class="jobHeroText">
      <p class="jobCategory"><a href="/category/${encodeURIComponent(String(j.category).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''))}">${esc(j.category)}</a></p>
      <h1>${esc(j.title)}</h1>
      <div class="jobCompanyRow"><span class="jobMark ${ruleClass(j)}" aria-hidden="true">${esc(initials(j.company))}</span><p class="jobCompany"><a class="companyLink" href="/employers/${encodeURIComponent(String(j.company||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""))}">${esc(j.company)}</a> <span>• ${esc(j.location)}</span></p></div>
      <p class="jobSummary">${esc(j.summary)}</p>
      <dl class="jobFacts" aria-label="Job facts">
        <div class="factPay"><dt>Pay</dt><dd>${esc(salaryText(j)).replace(/(₦[\d,]+)/g,'<span class="factMoney">$1</span>')}</dd></div>
        <div class="factLevel"><dt>Level</dt><dd>${esc(window.WN_LEVEL?window.WN_LEVEL.label(j):'Mid level')}</dd></div>
        <div class="factDeadline"><dt>Deadline</dt><dd class="factDate">${j.deadline ? esc(niceDate(j.deadline)) : 'Not stated'}</dd></div>
        <div class="factExperience"><dt>Experience</dt><dd>${esc(String(j.experience || 'Not stated').replace(/\s*\/\s*/g,' / '))}</dd></div>
        <div class="factSource"><dt>Source checked</dt><dd class="factDate">${j.verifiedDate ? esc(niceDate(j.verifiedDate)) : 'Not recorded'}</dd></div>
      </dl>
    </div>
    <div class="jobRail"><aside class="applyCard" aria-label="Apply for this job">
      <h2>Apply</h2>
      <p class="applyDeadline">${j.deadline ? 'Closes ' + esc(niceDate(j.deadline)) + ' · ' + esc(deadlineText) : 'Deadline not stated by employer'}</p>
      ${j.licence ? `<p class="applyLicence"><b>Licence:</b> ${esc(j.licence)}</p>` : ''}
      ${applyButton}
      <p class="applyNote">${left!==null&&left<0?'This listing is expired. Do not apply through old links.':route.type==='employer_email'?'Opens your email app addressed to '+esc(route.email)+'. WorkNaija does not receive your application.':route.type==='third_party_listing'?'This opens the original vacancy on '+esc(route.foundName||route.foundHost)+'. No direct employer route was recorded for this listing.':'Opens the '+(route.type==='official_portal'?'official application portal':'employer application page')+' in a new tab.'} Source: ${esc(route.foundHost||route.applyHost||'not confirmed')}.</p>
      <button class="btn ghost tailorBtn" type="button" id="tailorCv">Check my CV against this job</button><button class="btn ghost tailorBtn" type="button" id="interviewJob">Practise interview for this job</button>
      <div class="jobActions">
        <button type="button" id="saveJob" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save job'}</button>
        <a class="waShare" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">${waIcon}<span>WhatsApp</span></a>
        <button type="button" id="reportJob">Report scam</button>
      </div>
      <p id="jobActionMsg" class="jobActionMsg" role="status"></p>
    </aside>${renderReceipt(j,left!==null&&left<0)}${mapCard(j)}</div>
  </section>

  <div class="jobLayout">
    <article class="jobArticle">

      <section class="eligCard" aria-label="Eligibility checker">
        <h2>Am I eligible?</h2>
        <p>Judged only on what this advert states. Anything not stated is shown as unconfirmed. Nothing you enter is sent or stored.</p>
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
        <h2>About the role</h2>
        <p class="contentBasis">${j.contentBasis==='employer_wording'?'From the employer advert':j.contentBasis==='worknaija_summary'?'WorkNaija summary':'From the employer advert, summarised by WorkNaija where the advert was thin'}</p>
        <p>${esc(cleanAbout(j.description))}</p>
      </section>

      <section>
        <h2>Responsibilities</h2>
        ${list(j.responsibilities)}
      </section>

      <section>
        <h2>Requirements</h2>
        ${list(j.requirements)}
      </section>

      <section>
        <h2>Qualifications</h2>
        ${qualificationRows(j)}
        ${j.licence ? `<div class="licenceCallout"><b>Licence requirement</b><span>${esc(j.licence)}. Apply only if you meet this requirement or the employer confirms an accepted alternative.</span></div>` : ''}
      </section>

      <section>
        <h2>Benefits</h2>
        ${list(splitBenefits(j.benefits))}
      </section>

      <section class="howApply">
        <h2>How to apply</h2>
        <p>${receiptData(j,false).paused?'Do not apply through this listing yet. WorkNaija paused the apply route while the source is rechecked.':route.type==='employer_email'?'Apply by email to '+esc(route.email)+(route.subject?' with the subject '+esc(route.subject):'')+(j.deadline?' before '+esc(niceDate(j.deadline)):'')+'. WorkNaija does not receive your application.':route.type==='third_party_listing'?'No direct employer route was recorded for this listing, so the button opens the original vacancy on '+esc(route.foundName||route.foundHost)+(j.deadline?' before '+esc(niceDate(j.deadline)):'')+'.':(route.type==='official_portal'?'Apply on the official portal':'Apply on the employer site')+(j.deadline?' before '+esc(niceDate(j.deadline)):'')+'. WorkNaija does not receive your application.'}</p>
        ${applyButton}
      </section>
    </article>

    <aside class="jobSide">
      <section class="sideCard employerCard">
        <h2>About ${esc(j.company)}</h2>
        <p>Source and checked date are shown on this listing. The employer profile shows pay stated and deadline behaviour across listings WorkNaija has checked.</p><p><a class="btn ghost" href="/employers/${encodeURIComponent(receiptData(j,false).slug)}">Employer profile</a></p>
        <p class="sideMeta">${esc(j.category)} · ${esc(j.location)}</p>
      </section>

      <section class="sideCard museCard">
        <h2>CV help for this job</h2>
        <p>Free Basic review marks missing keywords and weak bullets. Premium rewrite ₦3,000. Nothing is added that you cannot prove.</p>
        <button class="btn accent" type="button" id="tailorCvSide">Check my CV against this job</button><button class="btn ghost" type="button" id="interviewJobSide">Practise interview questions</button>
      </section>
    </aside>
  </div>

  <section class="similarJobs">
    <div class="head"><h2>Similar jobs</h2><a class="btn ghost" href="/jobs">View all jobs</a></div>
    <div class="jobGrid">
      ${similarJobs(j).map(x => `
        <article class="job ${ruleClass(x)}">
          <p class="simCompany">${esc(x.company)}</p>
          <h3><a href="${detailUrl(x)}">${esc(x.title)}</a></h3>
          <p class="simPay">${esc(/salary not stated/i.test(x.salaryDisplay||'')?'Pay not stated':x.salaryDisplay)}</p>
          <div class="meta"><span class="jobPlace">${esc(x.location)}</span></div>
          ${cardStatusLine(x)}
          <a class="btn" href="${detailUrl(x)}">View job</a>
        </article>`).join('')}
    </div>
  </section>

  <section class="jobDisclaimer" aria-label="Before you apply"><h2>Before you apply</h2><p>WorkNaija checked the source and date shown on this page. An employer can still change or close a vacancy, so confirm the route before sending personal documents. Applying is free. Never pay an application, training or recruitment fee, and never send BVN, OTP, bank details or ID copies before a proper written offer you have verified. <a href="/scam-checker?job=${encodeURIComponent(j.slug||'')}#report">Report this listing</a> if anyone asks.</p></section>

  <div class="mobileApplyBar">
    <div class="mobileApplyMeta"><b>${j.deadline ? 'Closes ' + esc(niceDate(j.deadline)) : 'Deadline not stated'}</b>${left===null?'':`<span>${left<0?'Deadline passed':left<=1?'Closing in 48 hours':esc(deadlineText)}</span>`}</div>
    <a class="waShare waShareBar" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">${waIcon}<span>Share</span></a>
    ${isExternalApply(j)
      ? `<a class="btn accent applyLink mobileApplyBtn" href="${esc(route.href)}"${route.type==='employer_email'?'':' target="_blank" rel="noopener noreferrer"'} aria-label="${esc(route.label)} for ${esc(j.title)}">Apply ↗</a>`
      : left!==null&&left<0?'<button class="btn accent mobileApplyBtn" type="button" disabled>Expired</button>':receiptData(j,false).paused?'<button class="btn accent mobileApplyBtn" type="button" disabled>Do not apply yet</button>':'<button class="btn accent mobileApplyBtn" type="button" id="mobileTailor">Check CV</button>'}
  </div>`;

  const msg = document.querySelector('#jobActionMsg');
  const tailor = () => {
    localStorage.setItem('worknaijaCvTarget', JSON.stringify({
      jobId:j.id,
      title:j.title,
      company:j.company,
      category:j.category,
      description:[j.summary,j.description,j.education?'Education: '+j.education:'',j.licence?'Licence: '+j.licence:'','Responsibilities:', ...(j.responsibilities || []), 'Requirements:', ...(j.requirements || [])].filter(Boolean).join('\n')
    }));
    location.href = '/cv-studio#instant-match';
  };
  document.querySelector('#tailorCv')?.addEventListener('click', tailor);
  document.querySelector('#tailorCvSide')?.addEventListener('click', tailor);
  document.querySelector('#mobileTailor')?.addEventListener('click', tailor);
  const interview = () => { localStorage.setItem('worknaijaInterviewTarget', JSON.stringify({jobId:j.id,title:j.title,company:j.company,category:j.category,location:j.location,licence:j.licence||'',salary:j.salaryDisplay||''})); location.href='/prepare-interview#practice'; };
  document.querySelector('#interviewJob')?.addEventListener('click', interview);
  document.querySelector('#interviewJobSide')?.addEventListener('click', interview);

  document.querySelector('#saveJob')?.addEventListener('click', event => {
    let items = {};
    try { const t = JSON.parse(localStorage.getItem('worknaijaTrackerV1') || 'null'); if (t && t.items && typeof t.items === 'object') items = t.items; } catch (e) {}
    const savedJobs = new Set(Object.keys(items).filter(id => !items[id].external && (!items[id].stage || items[id].stage === 'saved')));
    if (!Object.keys(items).length) [].concat(JSON.parse(localStorage.getItem('worknaijaSavedJobs')||'[]'),JSON.parse(localStorage.getItem('wn-saved')||'[]')).map(String).forEach(id => savedJobs.add(id));
    const id = String(j.id);
    if (savedJobs.has(id)) { savedJobs.delete(id); if (items[id] && (!items[id].stage || items[id].stage === 'saved')) delete items[id]; }
    else { savedJobs.add(id); items[id] = Object.assign({}, items[id], { stage: 'saved', updatedAt: new Date().toISOString() }); }
    try { localStorage.setItem('worknaijaTrackerV1', JSON.stringify({ version: 1, items })); } catch (e) {}
    localStorage.setItem('worknaijaSavedJobs', JSON.stringify([...savedJobs]));localStorage.setItem('wn-saved', JSON.stringify([...savedJobs]));
    const isSaved = savedJobs.has(String(j.id));
    event.currentTarget.textContent = isSaved ? '♥ Saved' : '♡ Save job';
    event.currentTarget.setAttribute('aria-pressed', String(isSaved));
    msg.textContent = isSaved ? 'Job saved on this device.' : 'Job removed from saved jobs.';
    window.dispatchEvent(new CustomEvent('wn-saved-changed',{detail:{id:String(j.id),saved:isSaved,count:savedJobs.size}}));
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
    document.querySelector('.applyCard')?.scrollIntoView({behavior:'smooth', block:'center'});
  };
  document.querySelector('#reportJob')?.addEventListener('click', report);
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
    db.trackEvent('apply_click', currentJob, { apply_url: applyRoute(currentJob).href });
  }
});

function showJob(j) {
  render(j);
  const key = j ? String(j.slug || j.dbId || j.id) : '';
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
  const lookup = requestedId && db.isUuid(requestedId) ? requestedId : (requestedSlug || null);
  (lookup ? db.fetchPublishedJob(lookup)
          : db.fetchPublishedJobs().then(list => list.find(j => String(j.legacyId) === String(requestedId) || String(j.id) === String(requestedId)) || null))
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
