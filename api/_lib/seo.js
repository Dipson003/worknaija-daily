'use strict';
const fallback = require('./fallback-jobs.json');
const bundles = require('./bundle-manifest.json');
const findJobsTemplate = require('./find-jobs-template');
const preloader = require('./preloader');
const level = require('./experience-level');
const employersLib = require('./employers');
const receiptLib = require('./verification-receipt');
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://worknaija-daily.vercel.app').replace(/\/+$/,'');
const postedOverrides = {
  'senior-product-manager-givedirectly':'2026-12-18',
  'head-of-compliance-and-mlro-nigeria-okx':'2026-10-29',
  'resident-internal-control-officer-ibadan-moniepoint-mr4jtk':'2026-11-30',
  'programme-manager-refa-rethinking-economic-futures-for-africa-b7life':'2026-11-09'
};
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slugify = v => String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const dateOnly = v => v ? String(v).slice(0,10) : '';
const nice = v => { if(!v) return 'Not stated'; const d=new Date(dateOnly(v)+'T00:00:00Z'); return Number.isNaN(d)?v:d.toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}); };
const expired = j => Boolean(j.deadline && new Date(dateOnly(j.deadline)+'T23:59:59+01:00') < new Date());
const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : !v ? [] : String(v).split(/\r?\n|;/).map(s=>s.replace(/^[-•*\s]+/,'').trim()).filter(Boolean);
function salaryText(j){ if(j.salaryDisplay) return j.salaryDisplay; if(j.salary_text) return j.salary_text; const min=Number(j.salary_min||j.salary||0),max=Number(j.salary_max||j.salary||0); const f=n=>'₦'+n.toLocaleString('en-NG'); if(min&&max&&min!==max)return `${f(min)} – ${f(max)} per month`; if(min||max)return `${f(min||max)} per month`; return 'Salary not stated'; }
function normalize(row,cats={}){
  const slug=row.slug||slugify(`${row.title||''} ${row.company||''}`);
  return {
    id:row.id, legacyId:row.legacy_id||row.legacyId||null, slug,
    title:row.title||'Untitled role', company:row.company||'Employer', location:row.location||'Nigeria',
    category:row.category||row.category_name||cats[row.category_id]||'General Jobs',
    type:row.work_type||row.type||row.employment_type||'Not stated', workMode:row.work_mode||row.workMode||'Not stated',
    salary:Number(row.salary_min||row.salary||0), salaryMax:Number(row.salary_max||row.salary||0), salaryDisplay:salaryText(row),
    deadline:dateOnly(row.deadline), posted:dateOnly(row.posted_at||row.posted)||postedOverrides[slug]||'',
    licence:row.licence_gate||row.licence||'', experience:row.experience||'See requirements', experienceLevel:row.experience_level||row.experienceLevel||'', education:row.education||'',
    summary:row.summary||String(row.description||'').slice(0,220), description:row.description||row.summary||'',
    responsibilities:list(row.responsibilities), requirements:list(row.requirements), qualifications:list(row.qualifications).length?list(row.qualifications):[row.education,row.licence_gate||row.licence,...list(row.requirements)].filter(Boolean),
    benefits:list(row.benefits).length?list(row.benefits):['The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer.'], applyUrl:row.apply_url||row.applyUrl||'', sourceUrl:row.source_url||row.sourceUrl||row.apply_url||row.applyUrl||'',
    verifiedDate:dateOnly(row.verified_at||row.verified_date||row.verifiedDate||row.updated_at||row.created_at), employerId:row.employer_id||row.employerId||null, verificationNote:row.verification_note||row.verificationNote||'', sourceType:row.source_type||row.sourceType||'', domainMismatchReason:row.domain_mismatch_reason||row.domainMismatchReason||'', feePosition:row.fee_position||row.feePosition||'', verifiedEmployer:Boolean(row.verified_employer), applyRouteType:row.apply_route_type||row.applyRouteType||'', applyEmail:row.apply_email||row.applyEmail||'', applySubject:row.apply_subject||row.applySubject||'', foundOnUrl:row.found_on_url||row.foundOnUrl||'', contentBasis:row.content_basis||row.contentBasis||'', experienceMinYears:row.experience_min_years??row.experienceMinYears??null, experienceMaxYears:row.experience_max_years??row.experienceMaxYears??null, identityConfirmed:Boolean(row.identity_confirmed||row.identityConfirmed), howToApply:row.how_to_apply||row.howToApply||'',
    updatedAt:row.updated_at||row.verified_at||row.created_at||'', featured:Boolean(row.featured), status:row.status||'published'
  };
}
let jobsCache=null,jobsCacheAt=0;
async function fetchJobBySlug(slug){
  const base=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/+$/,'');
  const key=process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'';
  if(base&&key){
    try{
      const h={apikey:key,Authorization:'Bearer '+key,Accept:'application/json'};
      const r=await fetch(base+'/rest/v1/jobs?select=*&status=eq.published&slug=eq.'+encodeURIComponent(slug)+'&limit=1',{headers:h});
      if(r.ok){const rows=await r.json(); if(Array.isArray(rows)&&rows[0])return normalize(rows[0]);}
    }catch(e){}
  }
  const jobs=await fetchJobs(); return jobs.find(j=>j.slug===slug)||null;
}
async function fetchJobs(){
  if(jobsCache&&Date.now()-jobsCacheAt<60000)return jobsCache;
  const base=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/+$/,'');
  const key=process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'';
  if(base&&key){
    try{
      const h={apikey:key,Authorization:'Bearer '+key,Accept:'application/json'};
      const [jr,cr]=await Promise.all([
        fetch(base+'/rest/v1/jobs?select=*&status=eq.published&order=featured.desc,posted_at.desc.nullslast,created_at.desc&limit=500',{headers:h}),
        fetch(base+'/rest/v1/categories?select=id,name',{headers:h})
      ]);
      if(jr.ok){ const rows=await jr.json(); const cats={}; if(cr.ok)(await cr.json()).forEach(c=>cats[c.id]=c.name); if(Array.isArray(rows)&&rows.length){jobsCache=rows.map(r=>normalize(r,cats));jobsCacheAt=Date.now();return jobsCache;} }
    }catch(e){}
  }
  return fallback.jobs.map(j=>normalize(j));
}
const jobUrl=j=>`${SITE}/jobs/${encodeURIComponent(j.slug)}`;
const OG_VERSION='20261228-job3';
const SHARE_VERSION='wa3';
function jobOgUrl(j){
 const seed=[OG_VERSION,j.title,j.company,j.location,j.salaryDisplay,j.deadline,j.category,j.updatedAt].join('|');
 let h=5381; for(let i=0;i<seed.length;i++)h=((h<<5)+h+seed.charCodeAt(i))>>>0;
 return `${SITE}/og/job/${h.toString(36)}/${encodeURIComponent(j.slug)}.jpg`;
}
const ascii=v=>String(v??'').replace(/₦/g,'NGN ').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[–—]/g,'-').replace(/[^\x20-\x7E]/g,' ').replace(/\s+/g,' ').trim();
const clip=(v,n)=>{v=ascii(v);return v.length<=n?v:v.slice(0,n-3).trim()+'...';};
const lagosToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'});
const deadlineDiff=v=>{if(!v)return null;const a=Date.parse(dateOnly(v)+'T00:00:00Z'),b=Date.parse(lagosToday()+'T00:00:00Z');return Number.isNaN(a)||Number.isNaN(b)?null:Math.round((a-b)/864e5)};
const closing48=j=>{const d=deadlineDiff(j&&j.deadline);return d===0||d===1};
const waIcon='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>';
function whatsappShare(j){
 // Link only. WhatsApp does not reliably build a preview card when a share
 // intent carries extra prefilled lines around the URL; a bare link lets the
 // card itself carry title, pay, location and deadline.
 return 'https://wa.me/?text='+encodeURIComponent(`${jobUrl(j)}?s=${SHARE_VERSION}&ref=whatsapp-share`);
}
function head({title,description,canonical,ogUrl,robots='index,follow',schema,image,imageAlt,type='website',ogTitle,ogDescription}){
 const ogImage=image||`${SITE}/og.png`;
 const ogAlt=clip(imageAlt||'WorkNaija Daily: jobs checked against their source. Pay and deadline shown.',200);
 const oTitle=clip(ogTitle||title,110), oDesc=clip(ogDescription||description,200);
 const imgType=/\.jpe?g($|\?)/i.test(ogImage)?'image/jpeg':'image/png';
 return `<meta charset="utf-8">
<meta property="og:type" content="${esc(type)}"><meta property="og:site_name" content="WorkNaija Daily"><meta property="og:locale" content="en_NG"><meta property="og:title" content="${esc(oTitle)}"><meta property="og:description" content="${esc(oDesc)}"><meta property="og:url" content="${esc(ogUrl||canonical)}"><meta property="og:image" content="${esc(ogImage)}"><meta property="og:image:secure_url" content="${esc(ogImage)}"><meta property="og:image:type" content="${imgType}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(oTitle)}"><meta name="twitter:description" content="${esc(oDesc)}"><meta name="twitter:image" content="${esc(ogImage)}"><meta name="twitter:image:alt" content="${esc(ogAlt)}">
<meta name="color-scheme" content="only light"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${robots}"><link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/assets/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<meta name="theme-color" content="#fff8f0">${schema?`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>`:''}`;
}
function shell({title,description,canonical,ogUrl,robots,schema,css,body,bodyClass='',image,imageAlt,type,ogTitle,ogDescription,extraCss}){
 return `<!doctype html><html lang="en"><head>${head({title,description,canonical,ogUrl,robots,schema,image,imageAlt,type,ogTitle,ogDescription})}<link rel="stylesheet" href="/assets/bundles/${css}">${extraCss?`<link rel="stylesheet" href="${extraCss}">`:''}${preloader.HEAD}</head>
<body class="${esc(bodyClass)}" id="top">${preloader.BODY}<a class="skipLink" href="#mainContent">Skip to content</a>
<header class="top"><a class="brand" href="/" aria-label="WorkNaija Daily home"><span class="logo">W</span><span>WorkNaija <b>Daily</b></span></a><nav id="mainNav" aria-label="Main navigation"><a href="/jobs">Jobs</a><a href="/categories">Categories</a><a href="/government-tracker">Government</a><a href="/cv-studio">Muse CV</a><a href="/prepare-interview">Interview</a><a href="/tools">Tools</a><a href="/post-job">Post a Job</a></nav></header>
${body}
<footer class="siteFooter" id="footer"><div class="footerGrid"><div class="footerBrand"><a class="footerLogo" href="/" aria-label="WorkNaija Daily home"><span class="logo">W</span><span>WorkNaija <b>Daily</b></span></a></div><nav class="footerCol" aria-label="Explore WorkNaija Daily"><h3>Explore</h3><a href="/jobs">Latest jobs</a><a href="/categories">Categories</a><a href="/location/lagos">Jobs in Lagos</a><a href="/employers">Employers</a><a href="/labour-news">Labour News</a><a href="/cv-studio">Muse CV</a><a href="/prepare-interview">Interview</a><a href="/post-job">Post a job</a><a href="/verification">Verification Report</a><a href="/privacy">Privacy</a></nav></div><div class="footerBottom"><small>© 2026 WorkNaija Daily.</small><a class="footerTop" href="#top">Back to top ↑</a></div></footer>
<nav class="mobileBottomNav" aria-label="Mobile navigation"><a href="/jobs"><span aria-hidden="true">▦</span>Jobs</a><a href="/alerts"><span aria-hidden="true">♥</span>Saved</a><a href="/cv-studio"><span aria-hidden="true">✎</span>CV</a><a href="/prepare-interview"><span aria-hidden="true">◉</span>Interview</a></nav>
<script src="/assets/supabase-client.js?v=20261229-analytics"></script><script src="/assets/bottom-nav.js?v=20261228a"></script>
</body></html>`;
}
const breadcrumb=(items)=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,name:x[0],item:SITE+x[1]}))});

const NG_STATES=['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','Federal Capital Territory','Abuja'];
function addressRegion(location){
 const text=String(location||'');
 const cityState={'Ibadan':'Oyo','Abeokuta':'Ogun','Sagamu':'Ogun','Ado-Odo Ota':'Ogun','Ota':'Ogun','Port Harcourt':'Rivers','Ikeja':'Lagos','Lekki':'Lagos','Ajah':'Lagos','Yaba':'Lagos','Ikorodu':'Lagos','Surulere':'Lagos','Jibowu':'Lagos','Ogba':'Lagos','Epe':'Lagos','Apapa':'Lagos','Kaduna':'Kaduna','Kano':'Kano','Enugu':'Enugu','Jos':'Plateau','Benin City':'Edo','Warri':'Delta','Onitsha':'Anambra','Aba':'Abia','Uyo':'Akwa Ibom','Calabar':'Cross River','Ilorin':'Kwara','Akure':'Ondo','Osogbo':'Osun','Ado Ekiti':'Ekiti','Minna':'Niger','Maiduguri':'Borno','Sokoto':'Sokoto','Zaria':'Kaduna'};
 for(const [city,state] of Object.entries(cityState))if(new RegExp('\\b'+city.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(text))return state==='Abuja'?'Federal Capital Territory':state;
 for(const state of NG_STATES)if(new RegExp('\\b'+state+'\\b','i').test(text))return state==='Abuja'?'Federal Capital Territory':state;
 return undefined;
}
function parseSalary(j){
 if(j.salary)return {min:j.salary,max:j.salaryMax||j.salary,currency:'NGN',unit:'MONTH'};
 const text=String(j.salaryDisplay||'');
 if(/not stated/i.test(text))return null;
 const currency=/₦|\bNGN\b|\bnaira\b/i.test(text)?'NGN':/\$|\bUSD\b/i.test(text)?'USD':/£|\bGBP\b/i.test(text)?'GBP':/€|\bEUR\b/i.test(text)?'EUR':null;
 if(!currency)return null;
 const nums=[...text.matchAll(/(?:₦|NGN|\$|USD|£|GBP|€|EUR)?\s*([\d][\d,]*\.?\d*)\s*(k|m|million)?/gi)]
   .map(m=>{let n=Number(m[1].replace(/,/g,''));const suf=(m[2]||'').toLowerCase();if(suf==='k')n*=1000;if(suf==='m'||suf==='million')n*=1000000;return n;})
   .filter(n=>n>=1000);
 if(!nums.length)return null;
 const unit=/per year|annually|\/year|per annum/i.test(text)?'YEAR':/per week|weekly/i.test(text)?'WEEK':/per day|daily/i.test(text)?'DAY':/per hour|hourly/i.test(text)?'HOUR':'MONTH';
 return {min:Math.min(...nums),max:Math.max(...nums),currency,unit};
}
const dedupeParts=parts=>{const seen=new Set();return parts.map(x=>String(x||'').trim()).filter(x=>{if(!x)return false;const k=x.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(!k||seen.has(k))return false;seen.add(k);return true;});};
function jobSchema(j){
 if(expired(j))return null;
 const typeText=String(j.type||'').toUpperCase();
 const employmentType=[/FULL[ -]?TIME/.test(typeText)?'FULL_TIME':null,/PART[ -]?TIME/.test(typeText)?'PART_TIME':null,/CONTRACT/.test(typeText)?'CONTRACTOR':null,/INTERN/.test(typeText)?'INTERN':null,/TEMPORARY/.test(typeText)?'TEMPORARY':null].filter(Boolean);
 const s={'@context':'https://schema.org','@type':'JobPosting',title:j.title,description:dedupeParts([String(j.description||'').toLowerCase().startsWith(String(j.summary||'').trim().toLowerCase().slice(0,60))&&j.summary?'':j.summary,j.description,j.education?'Education: '+j.education:'',j.licence?'Licence: '+j.licence:'',...j.responsibilities,...j.requirements,...j.benefits]).join(' '),identifier:(j.legacyId||j.id)?{'@type':'PropertyValue',name:'WorkNaija Daily',value:String(j.legacyId||j.id)}:undefined,datePosted:j.posted||undefined,employmentType:employmentType.length?employmentType:undefined,industry:j.category,occupationalCategory:j.category,hiringOrganization:{'@type':'Organization',name:j.company},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:String(j.location).split(',')[0].replace(/\s+and other Nigerian territories$/i,'').trim(),addressRegion:addressRegion(j.location),addressCountry:addressRegion(j.location)||/Nigeria|Nigerian territories/i.test(j.location)?'NG':/United Kingdom/i.test(j.location)?'GB':undefined}},qualifications:[j.education?'Education: '+j.education:'',j.experience?'Experience: '+j.experience:'',j.licence?'Licence: '+j.licence:'',...j.qualifications.filter(q=>!(j.education&&String(q).toLowerCase().includes(String(j.education).toLowerCase())&&/\d+\s*(to|-)\s*\d+\s*years/i.test(q)))].filter(Boolean).join('; ')||undefined,responsibilities:j.responsibilities.join('; ')||undefined,jobBenefits:j.benefits.join('; ')||undefined,url:jobUrl(j),directApply:false};
 if(j.deadline)s.validThrough=dateOnly(j.deadline)+'T23:59:59+01:00';
 const sal=parseSalary(j); if(sal)s.baseSalary={'@type':'MonetaryAmount',currency:sal.currency,value:{'@type':'QuantitativeValue',minValue:sal.min,maxValue:sal.max,unitText:sal.unit}};
 if(/remote/i.test(j.workMode+' '+j.location)){s.jobLocationType='TELECOMMUTE';if(/nigeria/i.test(j.location))s.applicantLocationRequirements={'@type':'Country',name:'Nigeria'};else if(/africa/i.test(j.location))s.applicantLocationRequirements={'@type':'AdministrativeArea',name:'Africa'};}
 return s;
}
const employerSlug=j=>employersLib.slugify(j.company);
const companyLink=j=>`<a class="companyLink" href="/employers/${encodeURIComponent(employerSlug(j))}">${esc(j.company)}</a>`;
const splitBenefits=items=>[...new Set((items||[]).flatMap(x=>String(x).split(/(?<=[a-z])(?=[A-Z])|•/).map(y=>y.trim()).filter(Boolean)))];
const cleanAbout=text=>{const seen=new Set();const kept=String(text||'').split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>{if(!x)return false;const k=x.toLowerCase();if(seen.has(k))return false;seen.add(k);return !/\bapply\s+(by|via|through|to|online)\b|\bsend\s+(your\s+)?(cv|application|resume)\b|\bemail\s+your\b|how to apply/i.test(x);});return kept.length?kept.join(' '):String(text||'');};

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
const cardStatusLine=j=>{const c=receiptLib.cardStatus(j);const d=j.verifiedDate?' · '+nice(j.verifiedDate).replace(/ \d{4}$/,''):'';return `<p class="cardStatus cardStatus-${c.tone}"><span class="cardStatusDot" aria-hidden="true"></span>${esc(c.label)}${esc(d)}</p>`;};
const bottomDisclaimer=j=>`<section class="jobDisclaimer" aria-label="Before you apply"><h2>Before you apply</h2><p>WorkNaija checked the source and date shown on this page. An employer can still change or close a vacancy, so confirm the route before sending personal documents. Applying is free. Never pay an application, training or recruitment fee, and never send BVN, OTP, bank details or ID copies before a proper written offer you have verified. <a href="/scam-checker?job=${encodeURIComponent(j.slug||'')}#report">Report this listing</a> if anyone asks.</p></section>`;
const ul=(items,empty)=>`<ul class="detailList">${(items.length?items:[empty]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;

function renderReceipt(j, employer, isExp){
 const r=receiptLib.buildReceipt(j,employer,{expired:isExp,employerSlug:employerSlug(j)});
 const pauseText=r.pausedReason==='scam_warning'
  ? `<div class="receiptPause" role="alert"><b>Scam warning: do not apply.</b><span>${esc(r.warningNote || 'WorkNaija paused this listing after a scam report.')}</span></div>`
  : r.pausedReason==='recheck'
    ? `<div class="receiptPause" role="alert"><b>Under recheck: do not apply yet.</b><span>${esc(r.warningNote || 'WorkNaija is rechecking the official route for this employer.')}</span></div>`
    : r.pausedReason==='fee_requested'
      ? `<div class="receiptPause" role="alert"><b>Listing held: do not apply.</b><span>A fee, BVN, OTP or bank detail request was recorded.</span></div>`:'';
 return `<section class="verificationReceipt" aria-label="Verification receipt">
 <div class="receiptTop"><span class="receiptStamp${r.stamp==='SOURCE CHECKED'?' receiptStampOk':r.paused?' receiptStampWarn':''}">${esc(r.stamp)}</span><span class="receiptChecked">${r.checkedDate?'Checked '+esc(nice(r.checkedDate)):'Checked date not recorded'}</span></div>
 ${pauseText}
 <dl class="receiptRows">
 <div><dt>Source</dt><dd>${esc(r.sourceLabel)}<small>${r.sourceUrl?`<a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(r.sourceHost || 'Open source')} ↗</a>`:'Source not recorded'}</small></dd></div>
 <div><dt>Pay</dt><dd>${r.salaryStated?esc(r.salaryDisplay):'Not stated'}</dd></div>
 <div><dt>Deadline</dt><dd>${r.deadline?esc(nice(r.deadline)):'Not stated'}</dd></div>
 </dl>
 </section>`;
}
function qualificationRows(j){
 const rows=[];
 if(j.education)rows.push(['Education',j.education]);
 const expText=j.experience&&!/see requirements|not stated/i.test(j.experience)?j.experience:'';
 if(expText)rows.push(['Experience',expText]);
 if(j.licence)rows.push(['Licence',j.licence]);
 const seen=new Set(rows.map(r=>String(r[1]).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()));
 const other=(j.qualifications||[]).filter(q=>{
   const key=String(q).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
   if(seen.has(key))return false;
   // Drop merged education+experience strings now shown as separate rows.
   if(j.education&&expText&&key.includes(String(j.education).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())&&/\d+\s*(to|-)\s*\d+\s*years/.test(key))return false;
   return true;
 });
 other.forEach(q=>rows.push(['Other',q]));
 if(!rows.length)return ul([],'No separate qualification was stated by the employer.');
 return `<ul class="detailList qualRows">${rows.map(r=>`<li><b>${esc(r[0])}:</b> ${esc(r[1])}</li>`).join('')}</ul>`;
}

function renderJob(j,jobs,opts={}){
 const isExp=expired(j), title=`${j.title} at ${j.company} in ${j.location} | WorkNaija Daily`;
 const description=`${j.title} job in ${j.location}. ${j.salaryDisplay}, ${j.type}, ${j.deadline?'deadline '+nice(j.deadline):'deadline not stated'}. View responsibilities, requirements${j.licence?', licence gate':''} and how to apply.`;
 const locSlug=locationKey(j), locCount=jobs.filter(x=>!expired(x)&&locationKey(x)===locSlug).length;
 const similar=jobs.filter(x=>x.slug!==j.slug&&!expired(x)).sort((a,b)=>(b.category===j.category)-(a.category===j.category)).slice(0,3);
 const receipt=receiptLib.buildReceipt(j,opts.employer,{expired:isExp,employerSlug:employerSlug(j)});
 const route=receipt.route;
 const apply=isExp?`<button class="btn accent applyPrimary" type="button" disabled>Deadline passed</button>`:receipt.paused?`<button class="btn accent applyPrimary" type="button" disabled>${receipt.pausedReason==='scam_warning'?'Scam warning: do not apply':'Do not apply yet'}</button>`:route.type==='none_found'?`<button class="btn accent applyPrimary" type="button" disabled>Apply route being verified</button>`:`<a class="btn accent applyPrimary applyLink" href="${esc(route.href)}"${route.type==='employer_email'?'':' target="_blank" rel="noopener noreferrer"'}>${esc(route.label)} ↗</a>${route.type==='employer_email'&&route.subject?`<p class="applySubject">Email subject: <b>${esc(route.subject)}</b></p>`:''}${route.foundOnUrl&&route.type==='employer_email'?`<p class="applyFound">Found on ${esc(route.foundName)} · <a href="${esc(route.foundOnUrl)}" target="_blank" rel="noopener noreferrer">view original vacancy</a></p>`:''}`;
 const host=route.foundHost||route.applyHost||'not confirmed';
 const applyNote=isExp?'This listing is expired. Do not apply through old links.':receipt.paused?'Apply is paused while WorkNaija rechecks this listing.':route.type==='employer_email'?`Opens your email app addressed to ${route.email}. WorkNaija does not receive your application.`:route.type==='third_party_listing'?`This opens the original vacancy on ${route.foundName||host}. No direct employer route was recorded for this listing.`:`Opens the ${route.type==='official_portal'?'official application portal':'employer application page'} in a new tab.`;
 const body=`<main id="mainContent" class="jobMain" data-analytics-job data-job-id="${esc(j.id||'')}" data-job-slug="${esc(j.slug)}" data-job-title="${esc(j.title)}" data-job-company="${esc(j.company)}" data-apply-url="${esc(route.href)}"><a class="backLink" href="/jobs">← Latest jobs</a><section class="jobDetailHero">${heroArt(j)}<a class="heroCircle heroBack" href="/jobs" aria-label="Back to jobs">←</a><a class="heroCircle heroShare waShare" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">↗</a><span class="heroCat">${esc(j.category)}</span></section>
<section class="jobHero"><div class="jobHeroText"><p class="jobCategory"><a href="/category/${slugify(j.category)}">${esc(j.category)}</a></p><h1>${esc(j.title)}</h1><div class="jobCompanyRow"><span class="jobMark ${ruleClass(j)}" aria-hidden="true">${esc(initials(j.company))}</span><p class="jobCompany">${companyLink(j)} <span>• ${locCount>=3?`<a href="/location/${locSlug}">${esc(j.location)}</a>`:esc(j.location)}</span></p></div><p class="jobSummary">${esc(j.summary)}</p><dl class="jobFacts" aria-label="Job facts"><div class="factPay"><dt>Pay</dt><dd>${esc(j.salaryDisplay).replace(/(₦[\d,]+)/g,'<span class="factMoney">$1</span>')}</dd></div><div class="factLevel"><dt>Level</dt><dd>${esc(level.label(j))}</dd></div><div class="factDeadline"><dt>Deadline</dt><dd class="factDate">${j.deadline?esc(nice(j.deadline)):'Not stated'}</dd></div><div class="factExperience"><dt>Experience</dt><dd>${esc(String(j.experience||'Not stated').replace(/\s*\/\s*/g,' / '))}</dd></div><div class="factSource"><dt>Source checked</dt><dd class="factDate">${esc(nice(j.verifiedDate))}</dd></div></dl></div>
<div class="jobRail"><aside class="applyCard" aria-label="Apply for this job"><h2>Apply</h2><p class="applyDeadline">${j.deadline?'Closes '+esc(nice(j.deadline)):'Deadline not stated by employer'}</p>${j.licence?`<p class="applyLicence"><b>Licence:</b> ${esc(j.licence)}</p>`:''}${apply}<p class="applyNote">${esc(applyNote)} Source: ${esc(host)}.</p><div class="jobActions"><a class="waShare" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">${waIcon}<span>Share on WhatsApp</span></a></div></aside>${renderReceipt(j,opts.employer,isExp)}${mapCard(j)}</div></section>
<div class="jobLayout"><article class="jobArticle"><section><h2>About the role</h2><p class="contentBasis">${j.contentBasis==='employer_wording'?'From the employer advert':j.contentBasis==='worknaija_summary'?'WorkNaija summary':'From the employer advert, summarised by WorkNaija where the advert was thin'}</p><p>${esc(cleanAbout(j.description))}</p></section><section><h2>Responsibilities</h2>${ul(j.responsibilities,'The employer did not publish a separate responsibilities list. The role description above is the complete summary checked by WorkNaija.')}</section><section><h2>Requirements</h2>${ul(j.requirements,'The employer did not publish a separate requirements list. Check the education, experience and licence facts on this page before applying.')}</section><section><h2>Qualifications</h2>${qualificationRows(j)}${j.licence?`<div class="licenceCallout"><b>Licence requirement</b><span>${esc(j.licence)}. Apply only if you meet this requirement or the employer confirms an accepted alternative.</span></div>`:''}</section><section><h2>Benefits</h2>${ul(splitBenefits(j.benefits),'The employer did not state separate benefits in the advert checked by WorkNaija.')}</section><section class="howApply"><h2>How to apply</h2><p>${receipt.paused?'Do not apply through this listing yet. WorkNaija paused the apply route while the source is rechecked.':route.type==='employer_email'?'Apply by email to '+esc(route.email)+(route.subject?' with the subject '+esc(route.subject):'')+(j.deadline?' before '+esc(nice(j.deadline)):'')+'. WorkNaija does not receive your application.':route.type==='third_party_listing'?'No direct employer route was recorded for this listing, so the button opens the original vacancy on '+esc(route.foundName||host)+(j.deadline?' before '+esc(nice(j.deadline)):'')+'.':(route.type==='official_portal'?'Apply on the official portal':'Apply on the employer site')+(j.deadline?' before '+esc(nice(j.deadline)):'')+'. WorkNaija does not receive your application.'}</p>${apply}</section></article>
<aside class="jobSide"><section class="sideCard employerCard"><h2>About ${esc(j.company)}</h2><p>Source and checked date are shown on this listing. The employer profile shows pay stated and deadline behaviour across listings WorkNaija has checked.</p><p class="sideMeta">${esc(j.category)} · ${esc(j.location)}</p><p><a class="btn ghost" href="/employers/${encodeURIComponent(employerSlug(j))}">Employer profile</a></p></section><section class="sideCard museCard"><h2>CV help for this job</h2><p>Free Basic review marks missing keywords and weak bullets. Premium rewrite ₦3,000. Nothing is added that you cannot prove.</p><a class="btn accent" href="/cv-studio#instant-match">Check my CV against this job</a><a class="btn ghost" href="/prepare-interview?category=${encodeURIComponent(j.category)}&role=${encodeURIComponent(j.title)}&company=${encodeURIComponent(j.company)}&location=${encodeURIComponent(j.location)}&licence=${encodeURIComponent(j.licence||'')}&salary=${encodeURIComponent(j.salaryDisplay||'')}#practice">Practise interview questions</a></section></aside></div>
<section class="similarJobs"><div class="head"><h2>Similar jobs</h2><a class="btn ghost" href="/jobs">View all jobs</a></div><div class="jobGrid">${similar.map(x=>`<article class="job ${ruleClass(x)}"><p class="simCompany">${esc(x.company)}</p><h3><a href="/jobs/${encodeURIComponent(x.slug)}">${esc(x.title)}</a></h3><p class="simPay">${esc(/salary not stated/i.test(x.salaryDisplay||'')?'Pay not stated':x.salaryDisplay)}</p><div class="meta"><span class="jobPlace">${esc(x.location)}</span></div>${cardStatusLine(x)}<a class="btn" href="/jobs/${encodeURIComponent(x.slug)}">View job</a></article>`).join('')}</div></section>${bottomDisclaimer(j)}<div class="mobileApplyBar"><div class="mobileApplyMeta"><b>${j.deadline?'Closes '+esc(nice(j.deadline)):'Deadline not stated'}</b>${receipt.paused?'<span>Apply paused</span>':closing48(j)?'<span>Closing in 48 hours</span>':isExp?'<span>Deadline passed</span>':''}</div><a class="waShare waShareBar" href="${esc(whatsappShare(j))}" target="_blank" rel="noopener noreferrer" aria-label="Share ${esc(j.title)} on WhatsApp">${waIcon}<span>Share</span></a>${isExp?'<button class="btn accent mobileApplyBtn" type="button" disabled>Expired</button>':receipt.paused?'<button class="btn accent mobileApplyBtn" type="button" disabled>Do not apply yet</button>':`<a class="btn accent applyLink mobileApplyBtn" href="${esc(route.href)}"${route.type==='employer_email'?'':' target="_blank" rel="noopener noreferrer"'} aria-label="${esc(route.label)} for ${esc(j.title)}">Apply ↗</a>`}</div></main>`;
 return shell({title,description,canonical:jobUrl(j),ogUrl:opts.ogUrl,robots:isExp?'noindex,follow':'index,follow',schema:isExp?breadcrumb([['Home','/'],['Jobs','/jobs'],[j.title,'/jobs/'+j.slug]]):[jobSchema(j),breadcrumb([['Home','/'],['Jobs','/jobs'],[j.category,'/category/'+slugify(j.category)],[j.title,'/jobs/'+j.slug]])],css:bundles.jobCss,body,bodyClass:'jobPage',ogTitle:`${j.title} at ${j.company}`,ogDescription:`${ascii(j.salaryDisplay)} | ${j.location} | ${j.deadline?'Deadline '+nice(j.deadline):'Deadline not stated'} | Checked job on WorkNaija Daily`,image:jobOgUrl(j),imageAlt:`${j.title} at ${j.company}. ${j.salaryDisplay}. ${j.location}. ${j.deadline?'Deadline '+nice(j.deadline)+'.':'Deadline not stated.'} WorkNaija Daily checked job.`,type:'article'});
}
function locationKey(j){
 const s=(j.location+' '+j.workMode).toLowerCase();
 if(/remote/.test(s)&&/nigeria/.test(s))return 'remote-nigeria';
 if(/lagos|epe|apapa|lekki|ikeja/.test(s))return 'lagos';
 if(/abuja/.test(s))return 'abuja';
 if(/ibadan|oyo/.test(s))return 'ibadan';
 if(/ogun|sagamu|abeokuta/.test(s))return 'ogun';
 if(/kaduna/.test(s))return 'kaduna';
 if(/port harcourt/.test(s))return 'port-harcourt';
 if(/remote/.test(s))return 'remote-worldwide';
 return slugify(j.location.split(',')[0])||'nigeria';
}
const locationNames={'remote-nigeria':'Remote jobs in Nigeria','lagos':'Jobs in Lagos','abuja':'Jobs in Abuja','ibadan':'Jobs in Ibadan','ogun':'Jobs in Ogun State','kaduna':'Jobs in Kaduna','port-harcourt':'Jobs in Port Harcourt','remote-worldwide':'Remote jobs worldwide'};
function groups(jobs){
 const cats=new Map(),locs=new Map();
 for(const j of jobs.filter(x=>!expired(x))){
  const cs=slugify(j.category); if(!cats.has(cs))cats.set(cs,{slug:cs,name:j.category,jobs:[]}); cats.get(cs).jobs.push(j);
  const ls=locationKey(j); if(!locs.has(ls))locs.set(ls,{slug:ls,name:locationNames[ls]||('Jobs in '+j.location.split(',')[0]),jobs:[]}); locs.get(ls).jobs.push(j);
 }
 return {cats,locs};
}
function renderLanding(kind,group,allGroups){
 const canonical=`${SITE}/${kind}/${group.slug}`, count=group.jobs.length;
 const heading=kind==='category'?`${group.name} jobs in Nigeria`:group.name;
 const title=`${heading} | WorkNaija Daily`;
 const description=`${count} current ${heading.toLowerCase()} checked against their source. Pay and deadline shown as stated, and applying is free.`;
 const schema=[{'@context':'https://schema.org','@type':'ItemList',name:heading,url:canonical,numberOfItems:count,itemListElement:group.jobs.map((j,i)=>({'@type':'ListItem',position:i+1,url:jobUrl(j),name:`${j.title} at ${j.company}`}))},breadcrumb([['Home','/'],['Jobs','/jobs'],[heading,'/'+kind+'/'+group.slug]])];
 const payStated=group.jobs.filter(j=>!/salary not stated|pay not stated/i.test(j.salaryDisplay||'')).length;
 const closingSoon=group.jobs.filter(j=>{const d=deadlineDiff(j.deadline);return d!==null&&d>=0&&d<=7;}).length;
 const topEmployers=[...new Set(group.jobs.map(j=>j.company))].slice(0,4);
 const hubCopy=`<p>${count} current ${count===1?'vacancy':'vacancies'} from ${new Set(group.jobs.map(j=>j.company)).size} employers${topEmployers.length?', including '+esc(topEmployers.join(', ')):''}. Pay is stated on ${payStated} of ${count} listings${closingSoon?`, and ${closingSoon} ${closingSoon===1?'closes':'close'} within 7 days`:''}. Every listing shows its source and checked date, and applying is free.</p>`;
 let crossLinks='';
 if(allGroups){
  const otherCats=[...allGroups.cats.values()].filter(g=>g.jobs.length>=3&&!(kind==='category'&&g.slug===group.slug)).sort((a,b)=>b.jobs.length-a.jobs.length).slice(0,5);
  const otherLocs=[...allGroups.locs.values()].filter(g=>g.jobs.length>=3&&!(kind==='location'&&g.slug===group.slug)).sort((a,b)=>b.jobs.length-a.jobs.length).slice(0,5);
  const links=[...otherLocs.map(g=>`<a href="/location/${g.slug}">${esc(g.name)}</a>`),...otherCats.map(g=>`<a href="/category/${g.slug}">${esc(g.name)} jobs</a>`)];
  if(links.length)crossLinks=`<nav class="hubCrossLinks" aria-label="More job hubs"><h2>More places to look</h2><p>${links.join(' · ')}</p></nav>`;
 }
 const body=`<main id="mainContent" class="subPage listingPage"><section class="listingHero"><div class="listingHeroCopy"><h1>${esc(heading)}</h1>${hubCopy}<p class="subBack"><a href="/jobs">← All jobs</a> · <a href="/categories">Categories</a> · <a href="/location/lagos">Jobs in Lagos</a> · <a href="/employers">Employers</a> · <a href="/">Homepage</a></p></div><figure class="listingHeroArt"><img src="/assets/listing-top.svg" alt="Illustrated Nigerian professionals at work" width="640" height="520" decoding="async"></figure></section>
<section class="section roadmap"><div class="head"><div><p class="eyebrow">${kind==='category'?'Category':'Location'}</p><h2>Current vacancies</h2></div><p>${count} listed</p></div><div class="rmResults">${group.jobs.map(j=>`<article class="job"><p class="jobCategory">${esc(j.category)}</p><h3><a href="/jobs/${encodeURIComponent(j.slug)}">${esc(j.title)}</a></h3><p>${companyLink(j)}</p><div class="meta"><span class="jobPlace">${esc(j.location)}</span><span>${esc(j.salaryDisplay)}</span><span>${j.deadline?'Deadline '+esc(nice(j.deadline)):'Deadline not stated'}</span></div>${cardStatusLine(j)}<a class="btn" href="/jobs/${encodeURIComponent(j.slug)}">View job →</a></article>`).join('')||'<p>No current vacancy is listed here.</p>'}</div></section>${crossLinks}</main>`;
 return shell({title,description,canonical,robots:count>=3?'index,follow':'noindex,follow',schema,css:bundles.listingCss,body});
}

function ssrCard(j){
 const pay=/salary not stated/i.test(j.salaryDisplay||'')?'Pay not stated':j.salaryDisplay;
 const lvl=level.classify(j);const meta=[j.workMode,j.type].filter((v,i,a)=>v&&!/not stated/i.test(v)&&a.findIndex(x=>String(x).toLowerCase()===String(v).toLowerCase())===i).join(' · ');
 return `<article class="rmJob ${ruleClass(j)}"><div class="rmJobTop"><span class="rmDeadline${closing48(j)?' rmClosing48':''}">${j.deadline?'Closes '+esc(nice(j.deadline).replace(/ \d{4}$/,'')):'No closing date'}${closing48(j)?' · 48 hours':''}</span><button type="button" class="rmSave" data-rm-save="${esc(j.id)}" aria-pressed="false" aria-label="Save job: ${esc(j.title)}">♡</button></div><div class="rmBrand"><span class="rmMark" aria-hidden="true">${esc(initials(j.company))}</span><p class="rmCompany">${esc(j.company)}</p></div><h3><a href="/jobs/${encodeURIComponent(j.slug)}">${esc(j.title)}</a></h3><p class="rmMeta"><span class="rmLevel rmLevel-${lvl}">${esc(level.label(lvl))}</span>${meta?' · '+esc(meta):''}</p>${cardStatusLine(j)}<div class="rmJobFoot"><div><p class="rmPay${pay==='Pay not stated'?' muted':''}">${esc(pay)}</p><p class="rmPlace">${esc(j.location)}</p></div><a class="btn rmView" href="/jobs/${encodeURIComponent(j.slug)}" aria-label="View job: ${esc(j.title)}">View job</a></div></article>`;
}
function renderFindJobs(jobs,query={}){
 const live=jobs.filter(j=>!expired(j)).sort((a,b)=>String(b.verifiedDate||b.posted||'').localeCompare(String(a.verifiedDate||a.posted||'')));
 const places=['Lagos','Ibadan','Ogun','Abuja','Remote Nigeria'];
 const extraLoc=[...new Set(live.flatMap(j=>j.location.split(',').map(x=>x.trim()).filter(x=>x&&!/^Nigeria$|^United Kingdom$/.test(x))))].sort().filter(v=>!places.includes(v));
 const cats=[...new Set(live.map(j=>j.category))];
 const hasFacet=Object.keys(query||{}).some(k=>['q','loc','cat','sal','qual','exp','mode','dead','nysc','lic','edition'].includes(k)&&query[k]);
 let html=findJobsTemplate.replace('</head>',preloader.HEAD+'</head>').replace(/<body[^>]*>/,m=>m+preloader.BODY)
  .replace('{{CSS}}',bundles.findJobsCss||bundles.listingCss)
  .replace('{{JS}}',bundles.findJobsJs||'')
  .replace('<!--SSR_COUNT-->',`${live.length} of ${live.length} current listings match. Expired listings are excluded.`)
  .replace('<option value="">All levels</option><option value="entry">Entry level</option><option value="experienced-junior">Experienced junior</option><option value="mid">Mid level</option><option value="senior">Senior</option>',`<option value="">All levels (${live.length})</option><option value="entry">Entry level (${live.filter(j=>level.classify(j)==='entry').length})</option><option value="experienced-junior">Experienced junior (${live.filter(j=>level.classify(j)==='experienced-junior').length})</option><option value="mid">Mid level (${live.filter(j=>level.classify(j)==='mid').length})</option><option value="senior">Senior (${live.filter(j=>level.classify(j)==='senior').length})</option>`)
  .replace('<!--SSR_LOCATIONS-->',[...places,...extraLoc].map(v=>`<option>${esc(v)}</option>`).join(''))
  .replace('<!--SSR_CATEGORIES-->',cats.map(v=>`<option value="${esc(v)}">${esc(v)} (${live.filter(j=>j.category===v).length})</option>`).join(''))
  .replace('<!--SSR_RESULTS-->',live.length?live.map(ssrCard).join(''):'<p class="rmNote">No current listing is published right now. Please check back after the next daily update.</p>');
 if(hasFacet)html=html.replace('<link rel="canonical" href="https://worknaija-daily.vercel.app/jobs">','<link rel="canonical" href="https://worknaija-daily.vercel.app/jobs"><meta name="robots" content="noindex,follow">');
 return html;
}

function employerProfiles(jobs, employers, history){
 return employersLib.buildProfiles(jobs, employers, history, expired);
}
function renderEmployer(profile){
 const p=profile, canonical=`${SITE}/employers/${encodeURIComponent(p.slug)}`;
 const warn=p.profileStatus==='recheck'||p.profileStatus==='scam_warning';
 const title=`${p.name} employer profile | WorkNaija Daily`;
 const description=warn?`Warning about listings using the ${p.name} name. Read before applying. WorkNaija Daily checked listings, pay stated and deadline behaviour.`:`${p.name} on WorkNaija Daily: ${p.openCount} open ${p.openCount===1?'job':'jobs'}, ${p.checkedCount} listings checked, pay stated in ${p.payStatedCount} of ${p.checkedCount}. Source checks and deadline behaviour from WorkNaija records.`;
 const schema=[{'@context':'https://schema.org','@type':'Organization',name:p.name,...(p.website?{url:p.website}:{}),mainEntityOfPage:canonical,...(p.location?{address:{'@type':'PostalAddress',addressLocality:String(p.location).split(',')[0].trim(),addressCountry:'NG'}}:{})},breadcrumb([['Home','/'],['Employers','/employers'],[p.name,'/employers/'+p.slug]])];
 const sectorLine=[p.sector||p.categories.join(' · '),p.location||p.locations.join(' · ')].filter(Boolean).join(' · ');
 const official=[p.website?`Official website: <a href="${esc(p.website)}" target="_blank" rel="noopener noreferrer">${esc(employersLib.hostOf(p.website)||p.website)} ↗</a>`:'',p.careersUrl?`Official careers: <a href="${esc(p.careersUrl)}" target="_blank" rel="noopener noreferrer">${esc(employersLib.hostOf(p.careersUrl)||p.careersUrl)} ↗</a>`:''].filter(Boolean).join(' · ');
 const officialLine=official?`<p class="empOfficial">${official}${p.domainMatch===true?' <span class="empNote">apply route domain matches</span>':p.domainMatch===false?' <span class="empNote">apply route uses a different domain, check the job page source</span>':''}</p>`:'';
 const receiptItems=[
  p.sourceHosts.length?`Vacancies were found on: ${p.sourceHosts.join(', ')}. Each listing shows its own source and checked date.`:'No current listing source is recorded for this employer yet.',
  p.officialHost?(p.domainMatch?'The apply route goes to the official domain above.':'The apply route domain differs from the official website above. Read the source line on the job page before applying.'):'WorkNaija has not recorded an official website for this employer yet, so compare the apply route with the source shown on each job page.',
  p.lastChecked?`Last source check: ${nice(p.lastChecked)}.`:'No checked date is recorded yet.',
  p.verificationNote||'No fee, BVN, OTP or ID request was recorded at application stage in the listings WorkNaija checked. If anyone asks for one in this name, do not pay and report it.'
 ];
 const payRows=[
  ...p.jobs.map(j=>({role:j.title,pay:employersLib.payStated(j)?j.salaryDisplay:'Not stated',posted:j.posted||j.verifiedDate,status:expired(j)?'Closed'+(j.deadline?' '+nice(j.deadline):''):'Open',slug:j.slug})),
  ...p.pastListings.map(r=>({role:r.title||'Past listing',pay:r.pay_stated?(r.salary_display||'Stated'):'Not stated',posted:dateOnly(r.posted_at),status:'Closed'+(r.deadline?' '+nice(r.deadline):''),slug:''}))
 ].sort((a,b)=>String(b.posted||'').localeCompare(String(a.posted||'')));
 const deadlineText=p.closedTotal
  ? `From WorkNaija records: ${p.closedOnTime} of ${p.closedTotal} closed listings closed on their stated deadline, ${p.extended} extended, ${p.removedEarly} removed early, ${p.leftOpen} left open past deadline.`
  : 'No listing from this employer has closed on WorkNaija yet, so there is no deadline behaviour to report. This section updates from WorkNaija records as listings close.';
 const warnBox=warn?`<section class="empWarn" role="alert"><h2>${p.profileStatus==='scam_warning'?'Scam warning: do not apply':'Under recheck: do not apply yet'}</h2><p>${esc(p.warningNote||'WorkNaija paused listings using this employer name while the official route is rechecked.')}</p><p>Do not send money, BVN, OTP or ID to anyone using this name. Applying through WorkNaija listings is always free.</p></section>`:'';
 const openJobs=warn?'<p class="empNote">Open listings are paused while this employer is under recheck.</p>':(p.openJobs.length?`<div class="empTableWrap"><table class="empTable"><thead><tr><th>Role</th><th>Location</th><th>Pay stated</th><th>Deadline</th><th></th></tr></thead><tbody>${p.openJobs.map(j=>`<tr><td>${esc(j.title)}</td><td>${esc(j.location)}</td><td>${esc(employersLib.payStated(j)?j.salaryDisplay:'Not stated')}</td><td>${j.deadline?esc(nice(j.deadline)):'Not stated'}</td><td><a href="/jobs/${encodeURIComponent(j.slug)}">View job</a></td></tr>`).join('')}</tbody></table></div>`:'<p class="empNote">No open listing from this employer right now. Past checked listings stay in the history below.</p>');
 const body=`<main id="mainContent" class="subPage empPage"><p class="subBack"><a href="/employers">← All employers</a> · <a href="/jobs">Latest jobs</a></p>
<section class="empHero"><p class="eyebrow">Employer profile</p><h1>${esc(p.name)}</h1>${sectorLine?`<p class="empSub">${esc(sectorLine)}</p>`:''}${officialLine}${p.description?`<p class="empSub">${esc(p.description)}</p>`:''}</section>
${warnBox}
<section class="empFacts" aria-label="Employer facts">
<div class="empFact"><small>Open jobs now</small><b>${warn?0:p.openCount}</b></div>
<div class="empFact"><small>Listings checked</small><b>${p.checkedCount}</b></div>
<div class="empFact"><small>Pay stated</small><b>${p.payStatedCount} of ${p.checkedCount}</b><span>listings showed pay</span></div>
<div class="empFact"><small>Closed on deadline</small><b>${p.closedTotal?`${p.closedOnTime} of ${p.closedTotal}`:'No closed listing yet'}</b></div>
</section>
<section class="empReceipt"><h2>How WorkNaija checked this employer</h2><ul>${receiptItems.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
<section class="empSection"><h2>Salary stated history</h2><p class="empNote">Only pay the employer actually stated. Not stated is shown plainly, never estimated.</p>${payRows.length?`<div class="empTableWrap"><table class="empTable"><thead><tr><th>Role</th><th>Pay stated</th><th>Posted</th><th>Status</th></tr></thead><tbody>${payRows.map(r=>`<tr><td>${r.slug&&r.status==='Open'?`<a href="/jobs/${encodeURIComponent(r.slug)}">${esc(r.role)}</a>`:esc(r.role)}</td><td>${esc(r.pay)}</td><td>${r.posted?esc(nice(r.posted)):'Not stated'}</td><td>${esc(r.status)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empNote">No checked listing history yet.</p>'}</section>
<section class="empSection"><h2>Deadline behaviour</h2><p>${esc(deadlineText)}</p></section>
<section class="empWarn"><h2>Stay safe with this employer name</h2><ul><li>Apply only through the official route on the job page. WorkNaija never charges to apply.</li><li>Anyone asking for a processing fee, BVN or OTP in this employer name is not the route WorkNaija checked. <a href="/scam-checker#report">Report it</a>.</li></ul></section>
<section class="empSection"><h2>Open jobs at ${esc(p.name)}</h2>${openJobs}</section>
</main>`;
 return shell({title,description,canonical,robots:employersLib.isIndexableProfile(p)?'index,follow':'noindex,follow',schema,css:bundles.listingCss,extraCss:'/assets/employer-profile.css?v=20261228',body,bodyClass:'employerPage'});
}
function renderEmployersIndex(profiles){
 const live=profiles.filter(p=>p.openCount>0||p.profileStatus!=='active');
 const totalJobs=live.reduce((n,p)=>n+p.openCount,0);
 const canonical=`${SITE}/employers`;
 const schema=[{'@context':'https://schema.org','@type':'ItemList',name:'Employers with current listings',url:canonical,numberOfItems:live.length,itemListElement:live.map((p,i)=>({'@type':'ListItem',position:i+1,url:`${SITE}/employers/${encodeURIComponent(p.slug)}`,name:p.name}))},breadcrumb([['Home','/'],['Employers','/employers']])];
 const body=`<main id="mainContent" class="subPage empPage"><section class="empHero"><p class="eyebrow">WorkNaija Daily</p><h1>Employers represented</h1><p class="empSub">${live.length} employers with ${totalJobs} current checked listings. Each profile shows source checks, pay stated and deadline behaviour from WorkNaija records. No ratings, no invented numbers.</p><p class="subBack"><a href="/">← Back to homepage</a> · <a href="/jobs">Find Jobs</a></p></section>
<section class="empGrid">${live.map(p=>`<article class="empCard"><h3><a href="/employers/${encodeURIComponent(p.slug)}">${esc(p.name)}</a></h3><p>${p.profileStatus!=='active'?'Under recheck: do not apply yet':`${p.openCount} current listing${p.openCount===1?'':'s'} · pay stated ${p.payStatedCount} of ${p.checkedCount}`}</p><p>${esc(p.categories.join(' · '))}</p><p>${esc(p.locations.join(' · '))}</p><p><a href="/employers/${encodeURIComponent(p.slug)}">Employer profile →</a></p></article>`).join('')||'<p>No employer has a current listing right now.</p>'}</section>
<p class="empNote">Counted from current listings. Applying is always free.</p></main>`;
 return shell({title:'Employers with current listings | WorkNaija Daily',description:`${live.length} employers with ${totalJobs} current checked listings on WorkNaija Daily. Employer profiles show source checks, pay stated and deadline behaviour.`,canonical,robots:'index,follow',schema,css:bundles.listingCss,extraCss:'/assets/employer-profile.css?v=20261228',body,bodyClass:'employerPage'});
}

module.exports={SITE,esc,slugify,expired,fetchJobs,fetchJobBySlug,ascii,jobUrl,jobOgUrl,nice,renderJob,renderLanding,renderFindJobs,groups,locationKey,closing48,deadlineDiff,whatsappShare,SHARE_VERSION,employerProfiles,renderEmployer,renderEmployersIndex,employerSlug,parseSalary,addressRegion,jobSchema};
