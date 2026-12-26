/* Instant CV Match Check: rule-based, on-device, no storage or sending. */
(function(){
'use strict';
const TERMS=[
['customer service',['customer service','customer support','client service']],['complaint resolution',['complaint resolution','complaints resolution','resolve complaints','customer complaints','resolving complaints']],
['records management',['records','record keeping','documentation','filing']],['Microsoft Excel',['excel','spreadsheet']],['Microsoft Word',['microsoft word','ms word']],
['CRM',['crm','customer relationship management']],['sales',['sales','selling','revenue generation']],['business development',['business development','client acquisition']],
['social media',['social media','instagram','linkedin','tiktok','x (twitter)']],['content creation',['content creation','content writing','copywriting']],
['Canva',['canva']],['CapCut',['capcut']],['video editing',['video editing','motion design','animation']],['graphic design',['graphic design','visual design']],
['project management',['project management','project coordination']],['operations',['operations','operational']],['procurement',['procurement','purchasing','vendor management']],
['logistics',['logistics','dispatch','fleet','supply chain']],['inventory',['inventory','stock control','warehouse']],['accounting',['accounting','bookkeeping','reconciliation']],
['financial reporting',['financial reporting','management accounts']],['data analysis',['data analysis','data analytics','data analyst']],['SQL',['sql']],
['Python',['python']],['JavaScript',['javascript','node.js','nodejs']],['HTML and CSS',['html','css']],['WordPress',['wordpress']],
['teaching',['teaching','teacher','classroom']],['lesson planning',['lesson plan','lesson planning']],['human resources',['human resources','people operations','hr generalist']],
['recruitment',['recruitment','hiring','talent acquisition']],['payroll',['payroll','salary administration']],['administration',['administration','administrative','office management']],
['executive support',['executive assistant','personal assistant','diary management']],['research',['research','market research']],['report writing',['report writing','writing reports']],
['monitoring and evaluation',['monitoring and evaluation','m&e','meal']],['grant writing',['grant writing','proposal writing']],['healthcare',['healthcare','clinical','patient care']],
['nursing',['nursing','nurse']],['pharmacy',['pharmacy','pharmacist']],['legal drafting',['legal drafting','contract drafting']],['compliance',['compliance','regulatory']],
['engineering',['engineering','engineer']],['site supervision',['site supervision','construction supervision']],['hospitality',['hospitality','hotel','front desk']],
['cash handling',['cash handling','cashier','pos terminal']],['banking',['banking','microfinance','fintech']],['communication',['communication','written and verbal']],
['team leadership',['team leadership','supervising','managed a team','team lead']],['training',['training','coaching','mentoring']],['Yoruba',['yoruba']],
['Hausa',['hausa']],['Igbo',['igbo']],['driving licence',['driving licence','driver licence','drivers licence']],['TRCN licence',['trcn']],
['NYSC',['nysc','national youth service']],['bachelor degree',['bachelor','b.a.','b.sc','bsc','degree']],['HND or OND',['hnd','ond','national diploma']],
['master degree',['master','m.sc','msc','mba']],['professional certification',['certification','certified','aca','acca','acib','cipm','shrm']],
['remote work',['remote work','work remotely','virtual assistant']],['field work',['field work','field based','field visits']],['target delivery',['sales target','targets','kpi']],
['stakeholder management',['stakeholder','partnerships']],['budget management',['budget','budgeting']],['risk management',['risk management','internal control','audit']],
['quality assurance',['quality assurance','quality control']],['safeguarding',['safeguarding','child protection']],['first aid',['first aid','bls','acls']]
];
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function has(text,phrase){return new RegExp('(^|[^a-z0-9])'+escRe(phrase.toLowerCase())+'([^a-z0-9]|$)','i').test(text)}
function lines(t){return t.split(/\n|•|·|;/).map(x=>x.replace(/^[-*]\s*/,'').trim()).filter(x=>x.length>2)}
function analyze(cvRaw,adRaw){
 const cv=(cvRaw||'').trim(),ad=(adRaw||'').trim(),cvL=cv.toLowerCase(),adL=ad.toLowerCase();
 const relevant=TERMS.filter(([,syn])=>syn.some(s=>has(adL,s)));
 let found=[],missing=[];
 relevant.forEach(([label,syn])=>{const hit=syn.some(s=>has(cvL,s));(hit?found:missing).push(label)});
 const reqScore=relevant.length?Math.round(found.length/relevant.length*100):0;
 const cvLines=lines(cv),quant=cvLines.filter(x=>/\d|%|₦|\$/.test(x)).length;
 const verbs=(cvL.match(/\b(led|managed|built|created|resolved|increased|reduced|delivered|trained|designed|developed|coordinated|achieved|improved|launched|processed|supported|maintained)\b/g)||[]).length;
 const evidence=Math.min(100,Math.round((relevant.length?found.length/relevant.length*55:20)+Math.min(25,quant*6)+Math.min(20,verbs*3)));
 const atsChecks=[
  ['Contact email',/@/.test(cv),'Add a professional email address near the top.'],
  ['Phone number',/(\+?234|0)[789][01]\d{8}/.test(cv.replace(/[\s-]/g,''))||/\b\d{10,}\b/.test(cv),'Add a reachable phone number.'],
  ['Clear section headings',/(experience|employment|education|skills|profile|summary)/i.test(cv),'Use standard headings: Profile, Experience, Education and Skills.'],
  ['Dates included',/\b(19|20)\d{2}\b/.test(cv),'Add start and end years for roles and education.'],
  ['Readable bullet length',cvLines.length>0&&cvLines.filter(x=>x.length>180).length<=2,'Split very long bullets into one result per line.'],
  ['No placeholder text',!/(lorem|xxx|tbd|\[insert)/i.test(cv),'Remove placeholders before applying.']
 ];
 const ats=Math.round(atsChecks.filter(x=>x[1]).length/atsChecks.length*100);
 const words=cv.split(/\s+/).filter(Boolean).length;
 const clarity=Math.max(0,Math.min(100,Math.round((words>=180&&words<=900?45:words>=100?32:15)+Math.min(30,verbs*4)+Math.min(25,quant*6))));
 const score=Math.round(reqScore*.45+evidence*.25+ats*.20+clarity*.10);
 const band=score>=75?'Strong':score>=50?'Fair':'Weak';
 const weak=cvLines.find(x=>/^(responsible for|helped with|worked on|assisted with|duties included)/i.test(x))||cvLines.find(x=>x.length>25&&x.length<170)||'';
 let rewrite=null;
 if(weak){
  let after=weak.replace(/^responsible for\s+/i,'').replace(/^helped with\s+/i,'Supported ').replace(/^worked on\s+/i,'Delivered ').replace(/^assisted with\s+/i,'Supported ').replace(/^duties included\s+/i,'');
  after=after.charAt(0).toUpperCase()+after.slice(1); if(/^Customer complaints/i.test(after))after='Resolved '+after.charAt(0).toLowerCase()+after.slice(1);
  if(!/\d|%|₦|\$/.test(after))after=after.replace(/[.]?$/,'')+' [add a true number, volume or result if you have one].';
  rewrite={before:weak,after};
 }
 return {score,band,subscores:{Requirements:reqScore,Evidence:evidence,'ATS readability':ats,Clarity:clarity},found,missing,atsChecks,rewrite,words};
}
const api={analyze,TERMS};
if(typeof window!=='undefined')window.WorkNaijaCvMatch=api;
if(typeof module!=='undefined')module.exports=api;
if(typeof document==='undefined')return;
const $=s=>document.querySelector(s);
const cvEl=$('#instantCv'),adEl=$('#instantAdvert'),result=$('#instantResult'),msg=$('#instantMsg');
if(!cvEl||!adEl||!result)return;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function chips(title,items,cls,empty){
 const box=el('section',null,'instantChips');box.appendChild(el('h3',title));
 const wrap=el('div',null,'instantChipWrap');
 if(!items.length)wrap.appendChild(el('p',empty,'instantEmpty'));
 items.slice(0,12).forEach(x=>wrap.appendChild(el('span',x,'instantChip '+cls)));
 box.appendChild(wrap);return box;
}
function render(r){
 result.replaceChildren();result.hidden=false;
 const head=el('div',null,'instantScoreHead');
 const ring=el('div',null,'instantRing');ring.style.setProperty('--score',r.score);
 ring.append(el('strong',String(r.score)),el('small','/ 100'));
 const copy=el('div');copy.append(el('p','Match for this advert','instantEyebrow'),el('h3',r.band+' match'),
 el('p',r.band==='Strong'?'Your CV already evidences much of this advert. Tighten the remaining gaps before applying.':r.band==='Fair'?'You have useful evidence, but missing requirements could weaken the application.':'This advert asks for evidence your CV does not yet show. Do not invent it. Target closer roles or build the missing proof.'));
 head.append(ring,copy);result.appendChild(head);
 const subs=el('div',null,'instantSubs');
 Object.entries(r.subscores).forEach(([k,v])=>{const c=el('div',null,'instantSub');c.append(el('span',k),el('b',v+'%'));const bar=el('i');bar.style.width=v+'%';c.appendChild(bar);subs.appendChild(c)});
 result.appendChild(subs);
 const grid=el('div',null,'instantGrid');
 grid.append(chips('Evidence found in your CV',r.found,'found','No advert requirement was clearly evidenced yet.'),
 chips('Missing or weak',r.missing,'missing','No major listed requirement is missing from the pasted CV.'));
 result.appendChild(grid);
 const fold=el('details',null,'instantFold');fold.appendChild(el('summary','ATS readability and rewrite preview'));result.appendChild(fold);
 const ats=el('section',null,'instantAts');ats.appendChild(el('h3','ATS readability'));
 r.atsChecks.forEach(([label,ok,fix])=>{const row=el('div',null,'instantAtsRow '+(ok?'pass':'warn'));row.append(el('b',ok?'Pass':'Fix'),el('span',label+(ok?'':' — '+fix)));ats.appendChild(row)});
 fold.appendChild(ats);
 if(r.rewrite){const rw=el('section',null,'instantRewrite');rw.append(el('h3','One rewrite preview'),el('p','Before','instantEyebrow'),el('blockquote',r.rewrite.before),el('p','After, using only your supplied facts','instantEyebrow'),el('blockquote',r.rewrite.after,'after'));fold.appendChild(rw)}
 const next=el('div',null,'instantNext');
 next.append(el('p','Want the full CV fixed against this advert?'),el('a','Premium CV rewrite ₦3,000','instantNextBtn'));
 next.lastChild.href='#cv-studio';next.lastChild.addEventListener('click',()=>{const p=$('#cvPackage');if(p)p.value='premium';const t=$('#cvText'),d=$('#jobDesc');if(t&&!t.value)t.value=cvEl.value;if(d&&!d.value)d.value=adEl.value;});
 result.appendChild(next);
 result.appendChild(el('p','Rule-based check on this device. It is not the employer’s private ATS score and does not promise shortlisting. Missing licence, NYSC, qualification or experience remains missing or unconfirmed.','instantHonest'));
 result.scrollIntoView({behavior:'smooth',block:'start'});
}
$('#instantCheck').addEventListener('click',()=>{
 if(cvEl.value.trim().length<120){msg.textContent='Paste more of your CV first, including experience, education and skills.';cvEl.focus();return}
 if(adEl.value.trim().length<80){msg.textContent='Paste the job duties and requirements, not only the title or link.';adEl.focus();return}
 msg.textContent='';render(analyze(cvEl.value,adEl.value));
});
const sample=$('#instantSample');
if(sample)sample.addEventListener('click',()=>{
 cvEl.value=`Adaeze Okafor\nadaeze@example.com | 08031234567\nProfile\nCustomer service officer with banking experience.\nExperience\nHeritage Microfinance Bank, Customer Service Representative, 2023 to 2026\nResponsible for customer complaints and account enquiries.\nMaintained accurate records for 120 customers each week.\nUsed Microsoft Excel for daily service reports.\nEducation\nBachelor degree, University of Lagos, 2021\nSkills\nCustomer service, records management, communication, Yoruba`;
 adEl.value=`Customer Service Officer, Lagos. Requirements: customer service, complaint resolution, CRM, Microsoft Excel, records management, sales target delivery, bachelor degree and NYSC. Duties include resolving complaints, updating CRM records, supporting sales campaigns and preparing weekly reports.`;
 msg.textContent='Sample loaded. Select Check my match.';
});
try{
 const target=JSON.parse(localStorage.getItem('worknaijaCvTarget')||'null');
 if(target&&target.description){adEl.value=`${target.title} at ${target.company}\n\n${target.description}`;msg.textContent=`Advert prefilled for ${target.title}. Paste your CV to check the match.`}
}catch(e){}
})();
