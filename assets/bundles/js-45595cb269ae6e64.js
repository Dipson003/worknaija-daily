/* WorkNaija experience levels: Entry (0-1 year), Experienced junior
   (2 years), Mid level (3-4), Senior (5+ or senior/lead/head scope).
   A stored Admin level wins, except a stored Entry is raised to
   Experienced junior when the advert itself states a 2-year minimum,
   so education is never confused with experience. */
(function (root) {
  'use strict';
  var LABELS = { entry: 'Entry level', 'experienced-junior': 'Experienced junior', mid: 'Mid level', senior: 'Senior' };
  function stored(job) {
    var v = String((job && (job.experienceLevel || job.experience_level || job.level)) || '').toLowerCase().trim();
    if (v === 'experienced-junior' || v === 'experienced junior') return 'experienced-junior';
    if (v === 'entry' || v === 'entry level' || v === 'junior') return 'entry';
    if (v === 'mid' || v === 'mid level' || v === 'mid-level' || v === 'middle') return 'mid';
    if (v === 'senior' || v === 'executive') return 'senior';
    return '';
  }
  function listText(v) { return Array.isArray(v) ? v.join(' ') : String(v || ''); }
  function minimumYears(text) {
    var words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
    var t = ' ' + text.toLowerCase().replace(/[–—]/g, '-').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=\s*(?:-|to|years?|yrs?))/g,function(w){return words[w];}) + ' ';
    if (/phd awarded within/.test(t)) return null;
    var range = t.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)/);
    if (range) return Number(range[1]);
    var nums = [];
    var re = /(?:minimum|min\.?|at least|over|more than)?\s*(\d+)\s*(?:\+|years?|yrs?)/g;
    var m;
    while ((m = re.exec(t))) nums.push(Number(m[1]));
    return nums.length ? Math.min.apply(null, nums) : null;
  }
  function classify(job) {
    job = job || {};
    var fixed = stored(job);
    if (fixed) {
      if (fixed === 'entry') {
        var stated = minimumYears(String(job.experience || ''));
        if (stated !== null && stated >= 2 && stated < 3) return 'experienced-junior';
        if (stated !== null && stated >= 3 && stated < 5) return 'mid';
        if (stated !== null && stated >= 5) return 'senior';
      }
      return fixed;
    }
    var title = String(job.title || '').toLowerCase();
    var experience = String(job.experience || '');
    var detail = [experience, listText(job.requirements), listText(job.qualifications)].join(' ');
    var all = (title + ' ' + detail).toLowerCase();
    if (/postdoctoral|research associate|graphic designer|pharmacist|data engineer/.test(title)) return 'mid';
    if (/sales personnel|customer service representative/.test(title) && /proven|two to three|2\s*(?:-|to)\s*3/.test(all)) return 'mid';
    if (/senior|head of|director|chief|superintendent|mid-senior|senior-level|staff or lead/.test(all) && !/process lead/.test(title)) return 'senior';
    var years = minimumYears(detail);
    if (years !== null) {
      if (years >= 5) return 'senior';
      if (years >= 3) return 'mid';
      if (years >= 2) return 'experienced-junior';
      return 'entry';
    }
    if (/intern|trainee|junior|assistant|cleaner|steward|security guard|generator operator|officer ii|field sales|pos field|bedroom steward/.test(title)) return 'entry';
    if (/manager|coordinator|specialist|engineer|designer|teacher|officer|associate|executive|scientist|coach|advisor/.test(title)) return 'mid';
    return 'mid';
  }
  function label(jobOrLevel) {
    var level = typeof jobOrLevel === 'string' ? stored({ level: jobOrLevel }) : classify(jobOrLevel);
    return LABELS[level] || LABELS.mid;
  }
  var api = { classify: classify, label: label, labels: LABELS, values: ['entry', 'experienced-junior', 'mid', 'senior'] };
  root.WN_LEVEL = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* WorkNaija Daily live verified jobs. Checked 25-26 Dec 2026.
   Every listing below is a real vacancy verified on the official employer
   careers page or trusted ATS in sourceUrl. Apply only through applyUrl.
   Salary, deadline and licence are shown exactly as stated by the employer;
   where the employer did not state them, the listing says so plainly. */
window.WORKNAIJA_UPDATED = "2026-12-26";
window.WORKNAIJA_CATEGORIES = [{"name": "Medicine Healthcare Nursing Pharmacy", "desc": "Doctors, nurses, pharmacists, lab and hospital roles"}, {"name": "Law Legal", "desc": "Lawyers, legal officers, compliance and paralegal"}, {"name": "Engineering Construction", "desc": "Civil, electrical, mechanical, site and project roles"}, {"name": "Finance Accounting Banking", "desc": "Accountants, bankers, auditors, finance and insurance"}, {"name": "Tech Software Data AI", "desc": "Software, data, product, support and AI roles"}, {"name": "Education", "desc": "Teachers, lecturers, admissions and EdTech"}, {"name": "Government Public Service", "desc": "Federal, state, agency and public sector"}, {"name": "NGO Development", "desc": "Programme, M&E, grants and humanitarian"}, {"name": "Creative Media Design", "desc": "Content, video, design, social and brand"}, {"name": "Sales Marketing", "desc": "Sales, BD, growth and marketing"}, {"name": "HR Admin", "desc": "Human resources, admin and executive support"}, {"name": "Logistics Procurement Supply Chain", "desc": "Fleet, warehouse, procurement and supply"}, {"name": "Hospitality Tourism", "desc": "Hotels, restaurants, travel and events"}, {"name": "Agriculture", "desc": "Farm, agro processing and extension"}, {"name": "Energy Oil Gas", "desc": "Oil, gas, power and renewables"}, {"name": "Real Estate", "desc": "Property, facilities and construction sales"}, {"name": "Customer Service", "desc": "Support, success and call centre"}, {"name": "Operations", "desc": "Operations, project and business management"}, {"name": "Remote Worldwide", "desc": "Remote jobs open to Nigeria and worldwide"}, {"name": "Relocation Sponsorship", "desc": "Visa sponsorship and relocation roles"}, {"name": "Internships Graduate Trainee", "desc": "NYSC, graduate trainee and internships"}, {"name": "Freelance Contract", "desc": "Contract, gig and consulting"}, {"name": "Executive Leadership", "desc": "Manager, head, director and C level"}];
window.WORKNAIJA_JOBS = [
 {
  "id": 1,
  "title": "Nutrition Specialist (Diets and Practices), NO-3",
  "company": "UNICEF Nigeria",
  "location": "Abuja, Nigeria",
  "category": "Medicine Healthcare Nursing Pharmacy",
  "type": "Contract",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2026-12-28",
  "posted": "2026-12-16",
  "licence": "",
  "experience": "Minimum 5 years nutrition programming",
  "education": "Advanced university degree in nutrition, public health or related field",
  "summary": "Technical and programme support to improve diets and nutrition practices for children, adolescents and women, with focus on the First 1,000 Days.",
  "description": "Working under the Nutrition Manager, the specialist supports design, implementation, monitoring and scale-up of evidence-based nutrition interventions across health, food and social protection systems. The role works with government and partners on maternal and child nutrition, complementary feeding, fortification and food systems.",
  "responsibilities": [
   "Support nutrition programme development and planning",
   "Support implementation, monitoring and delivery of results",
   "Provide technical support to nutrition interventions",
   "Strengthen enabling food systems and access to nutritious diets",
   "Build advocacy, coordination and partnerships",
   "Support knowledge management, innovation and capacity building"
  ],
  "requirements": [
   "Advanced degree in nutrition, public health nutrition, public health, food systems or related field",
   "Minimum 5 years progressively responsible nutrition programming experience",
   "Experience with maternal and child nutrition, complementary feeding or food systems",
   "Experience working with government and partners",
   "Strong analytical, partnership and communication skills",
   "Proficiency in English"
  ],
  "benefits": [
   "Attractive compensation and benefits package per UNICEF terms",
   "Paid parental leave and reasonable accommodation"
  ],
  "applyUrl": "https://careers.pageuppeople.com/671/ci/en-us/job/597618",
  "sourceUrl": "https://careers.pageuppeople.com/671/ci/en-us/job/597618",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "nutrition-specialist-diets-and-practices-no-3-unicef-nigeria",
  "qualifications": [
   "Advanced university degree in nutrition, public health or related field",
   "Minimum 5 years nutrition programming",
   "Advanced degree in nutrition, public health nutrition, public health, food systems or related field",
   "Minimum 5 years progressively responsible nutrition programming experience",
   "Experience with maternal and child nutrition, complementary feeding or food systems",
   "Experience working with government and partners"
  ]
 },
 {
  "id": 2,
  "title": "Postdoctoral Scientist, Feed and Forage Technologies",
  "company": "International Livestock Research Institute (ILRI)",
  "location": "Abuja, Nigeria",
  "category": "Agriculture",
  "type": "Contract",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Competitive international package, amount not stated",
  "deadline": "2026-12-30",
  "posted": "2026-12-24",
  "licence": "",
  "experience": "PhD awarded within last 4 years",
  "education": "PhD in forage, animal nutrition, agronomy or related field",
  "summary": "Lead deployment of improved forage, cassava-peel feed and black soldier fly technologies for youth-led feed enterprises in Nigeria.",
  "description": "ILRI's REAP programme helps young people, especially young women, build work in sustainable feed and livestock value chains. This scientist turns proven feed technologies into practical training, standards and businesses with farmers, millers, universities and partners. This is a contract, on-site role in Abuja, Nigeria within Agriculture. Day to day, the work centres on lead technical rollout of HQCP, BSFL and forage technologies; Design hands-on training for youth enterprises; Adapt feeding advice to Nigeria agro-ecological zones. Applicants should be ready to evidence phD awarded within last 4 years in a relevant field; Hands-on HQCP, BSFL or forage experience.",
  "responsibilities": [
   "Lead technical rollout of HQCP, BSFL and forage technologies",
   "Design hands-on training for youth enterprises",
   "Adapt feeding advice to Nigeria agro-ecological zones",
   "Create training materials, protocols and scalable business models",
   "Track jobs and income outcomes and publish research and policy briefs"
  ],
  "requirements": [
   "PhD awarded within last 4 years in a relevant field",
   "Hands-on HQCP, BSFL or forage experience",
   "Knowledge of Nigerian livestock and feed systems",
   "Experience training youth or women and running field trials",
   "Peer-reviewed publications and statistics skills"
  ],
  "benefits": [
   "Pension, medical and life insurance",
   "Education, housing, security and relocation allowances"
  ],
  "applyUrl": "https://ilri.simplicant.com/jobs/63156-postdoctoral-scientist-feed-and-forage-technologies-feed-expert/detail",
  "sourceUrl": "https://ilri.simplicant.com/jobs/63156-postdoctoral-scientist-feed-and-forage-technologies-feed-expert/detail",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "postdoctoral-scientist-feed-and-forage-technologies-international-livestock-research-institute-ilri",
  "qualifications": [
   "PhD in forage, animal nutrition, agronomy or related field",
   "PhD awarded within last 4 years",
   "PhD awarded within last 4 years in a relevant field",
   "Hands-on HQCP, BSFL or forage experience",
   "Knowledge of Nigerian livestock and feed systems",
   "Experience training youth or women and running field trials"
  ]
 },
 {
  "id": 3,
  "title": "Senior Product Manager",
  "company": "GiveDirectly",
  "location": "Remote, Nigeria eligible",
  "category": "Remote Worldwide",
  "type": "Remote",
  "workMode": "Remote",
  "salary": 0,
  "salaryDisplay": "Nigeria pay shared at screening",
  "deadline": "2027-01-21",
  "posted": "2026-12-18",
  "licence": "",
  "experience": "5+ years software product management",
  "education": "No specific degree stated",
  "summary": "Build remote enrolment, verification, anti-fraud, case-management and payments capabilities for a cash-delivery platform. Nigeria is explicitly listed among priority hiring countries.",
  "description": "GiveDirectly sends money directly to people in extreme poverty. You will own platform product vision and roadmap with engineers and field teams, designing for users with low literacy, limited connectivity or no ID. At least 3 hours overlap with East Africa Time and US Eastern Time is required. This is a remote role in Remote, Nigeria eligible within Remote Worldwide. Day to day, the work centres on define product vision for platform components; Own roadmap for KYC, fraud, payments, survey and case tools; Set quarterly goals and success metrics. Applicants should be ready to evidence 5+ years software product management; 3+ years on technical, workflow or API products shipped to production.",
  "responsibilities": [
   "Define product vision for platform components",
   "Own roadmap for KYC, fraud, payments, survey and case tools",
   "Set quarterly goals and success metrics",
   "Lead discovery, PRDs, prototypes and launch",
   "Align programmes, audit, safeguarding, engineering and field teams"
  ],
  "requirements": [
   "5+ years software product management",
   "3+ years on technical, workflow or API products shipped to production",
   "Strong technical fluency in architecture, APIs and data models",
   "Data-driven prioritisation and influence without authority",
   "Depth in identity, KYC, fraud, payments or messaging products"
  ],
  "benefits": [
   "Benefits stipend",
   "15% bonus index, amounts vary by location"
  ],
  "applyUrl": "https://job-boards.greenhouse.io/privategdcareers/jobs/4765959005",
  "sourceUrl": "https://job-boards.greenhouse.io/privategdcareers/jobs/4765959005",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "senior-product-manager-givedirectly",
  "qualifications": [
   "No specific degree stated",
   "5+ years software product management",
   "3+ years on technical, workflow or API products shipped to production",
   "Strong technical fluency in architecture, APIs and data models",
   "Data-driven prioritisation and influence without authority",
   "Depth in identity, KYC, fraud, payments or messaging products"
  ]
 },
 {
  "id": 4,
  "title": "Senior Developer (Interweave)",
  "company": "Humber Teaching NHS Foundation Trust",
  "location": "Hull, United Kingdom",
  "category": "Relocation Sponsorship",
  "type": "Relocation",
  "workMode": "Flexible, home or remote working",
  "salary": 0,
  "salaryDisplay": "£49,387 to £56,515 per year",
  "deadline": "2027-01-07",
  "posted": "2026-12-24",
  "licence": "UK Skilled Worker sponsorship applications welcome",
  "experience": "Senior-level development experience",
  "education": "Degree-level qualification or equivalent experience",
  "summary": "Design and build secure, scalable NHS data products, APIs and integrations for the shared care record. The advert welcomes applicants who require Skilled Worker sponsorship.",
  "description": "Lead Interweave products from discovery and prototyping to production, modernising applications that connect clinical and operational users with data and analytical tools, while improving testing, documentation and engineering practice. Sponsorship depends on offer, occupation code and visa eligibility. Never pay for a Certificate of Sponsorship.",
  "responsibilities": [
   "Develop and maintain Interweave apps with Node.js, JavaScript, Python and TypeScript",
   "Own full software lifecycle and code reviews",
   "Work with clinical and operational stakeholders on priorities",
   "Maintain live services, monitoring and incident resolution",
   "Manage CI/CD releases, Docker and GitHub DevOps"
  ],
  "requirements": [
   "Degree-level qualification or equivalent developer experience",
   "APIs and microservices experience, ideally Node.js",
   "Large-database design and querying with SQL or Postgres",
   "Continuous delivery experience",
   "Autonomous working and coaching junior staff"
  ],
  "benefits": [
   "NHS Agenda for Change Band 7 salary",
   "Enhanced leave and health and wellbeing support"
  ],
  "applyUrl": "https://www.jobs.nhs.uk/candidate/jobadvert/C9338-26-00083",
  "sourceUrl": "https://www.jobs.nhs.uk/candidate/jobadvert/C9338-26-00083",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "senior-developer-interweave-humber-teaching-nhs-foundation-trust",
  "qualifications": [
   "Degree-level qualification or equivalent experience",
   "UK Skilled Worker sponsorship applications welcome",
   "Senior-level development experience",
   "Degree-level qualification or equivalent developer experience",
   "APIs and microservices experience, ideally Node.js",
   "Large-database design and querying with SQL or Postgres"
  ]
 },
 {
  "id": 5,
  "title": "Organic Growth Manager",
  "company": "Renmoney",
  "location": "Lagos, Nigeria",
  "category": "Sales Marketing",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-21",
  "licence": "",
  "experience": "6+ years SEO experience",
  "education": "Not stated",
  "summary": "Own SEO, GEO/AEO and app-store growth to convert organic visibility into installs, loan applications and savings sign-ups.",
  "description": "This role leads technical SEO, search content, AI-search visibility, authority building and ASO across Google Play, the App Store and Renmoney website. Success is measured by acquisition and conversion, not traffic alone. This is a full time on site role in Lagos, Nigeria within Sales Marketing. Day to day, the work centres on own technical SEO, crawlability, indexing, schema and Core Web Vitals; Lead keyword, search-intent and topic-cluster content strategy; Run GEO and AEO audits across AI search platforms. Applicants should be ready to evidence 6+ years SEO experience, fintech or consumer app preferred; Proven technical SEO, ideally including migration or redesign.",
  "responsibilities": [
   "Own technical SEO, crawlability, indexing, schema and Core Web Vitals",
   "Lead keyword, search-intent and topic-cluster content strategy",
   "Run GEO and AEO audits across AI search platforms",
   "Lead link acquisition and digital PR authority building",
   "Own ASO metadata, experiments, ratings and conversion"
  ],
  "requirements": [
   "6+ years SEO experience, fintech or consumer app preferred",
   "Proven technical SEO, ideally including migration or redesign",
   "Hands-on ASO on Google Play and App Store",
   "Practical GEO and AEO experience",
   "Semrush or Ahrefs, Screaming Frog, GA4, GTM and Looker Studio"
  ],
  "benefits": [
   "Opportunity to shape organic strategy",
   "Collaborative flat structure"
  ],
  "applyUrl": "https://apply.workable.com/renmoney/j/7633B2A1CD/apply",
  "sourceUrl": "https://apply.workable.com/renmoney/jobs/view/7633B2A1CD.md",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "organic-growth-manager-renmoney",
  "qualifications": [
   "Not stated",
   "6+ years SEO experience",
   "6+ years SEO experience, fintech or consumer app preferred",
   "Proven technical SEO, ideally including migration or redesign",
   "Hands-on ASO on Google Play and App Store",
   "Practical GEO and AEO experience"
  ]
 },
 {
  "id": 6,
  "title": "Education Officer II (GL 08)",
  "company": "Kaduna State Universal Basic Education Board (KadSUBEB)",
  "location": "Kaduna State, Nigeria",
  "category": "Education",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Grade Level 08, amount not stated",
  "deadline": "2027-01-03",
  "posted": "2026-12-21",
  "licence": "TRCN certificate is an added advantage",
  "experience": "Not stated",
  "education": "B.Ed. from an accredited institution",
  "summary": "Graduate teacher cadre in Kaduna 10,000-teacher recruitment for public basic education schools across 23 LGAs. Application is free.",
  "description": "Successful candidates will teach in Kaduna public basic schools and progress through screening and CBT stages managed on the KadSUBEB portal. Applicants choose cadre, preferred LGA, ward, schools and CBT centre during application. This is a full time on site role in Kaduna State, Nigeria within Education. Day to day, the work centres on teach assigned classes in a public basic education school; Prepare lessons and assess learners; Keep class and learner records. Applicants should be ready to evidence b.Ed. from an accredited, reputable institution; NYSC discharge certificate.",
  "responsibilities": [
   "Teach assigned classes in a public basic education school",
   "Prepare lessons and assess learners",
   "Keep class and learner records",
   "Support school and board programmes",
   "Take part in screening, CBT and deployment processes"
  ],
  "requirements": [
   "B.Ed. from an accredited, reputable institution",
   "NYSC discharge certificate",
   "Age 40 or below",
   "Computer literate",
   "TRCN certificate is an advantage"
  ],
  "benefits": [
   "Public service appointment per Kaduna State terms"
  ],
  "applyUrl": "https://portal.subeb.kdsg.gov.ng/",
  "sourceUrl": "https://recruitment.kdsg.gov.ng/",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "education-officer-ii-gl-08-kaduna-state-universal-basic-education-board-kadsubeb",
  "qualifications": [
   "B.Ed. from an accredited institution",
   "TRCN certificate is an added advantage",
   "Not stated",
   "B.Ed. from an accredited, reputable institution",
   "NYSC discharge certificate",
   "Age 40 or below"
  ]
 },
 {
  "id": 7,
  "title": "Supply Chain Officer (NOB)",
  "company": "World Food Programme",
  "location": "Maiduguri, Nigeria",
  "category": "Logistics Procurement Supply Chain",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2026-12-27",
  "posted": "2026-12-14",
  "licence": "",
  "experience": "3 years with advanced degree or 5 years with first degree",
  "education": "Advanced or first degree in Supply Chain, Engineering, Economics, Business or Logistics",
  "summary": "Humanitarian supply-chain officer planning and coordinating field operations for timely, cost-effective food assistance and partner services.",
  "description": "Based in Maiduguri and reporting to the Head of Area Office, the role covers transport, dispatches, CBT retail support, inventory controls, risk mitigation and emergency operations. It also supports Logistics Sector coordination, reporting and capacity strengthening. This is a full time on site role in Maiduguri, Nigeria within Logistics Procurement Supply Chain. Day to day, the work centres on plan and oversee timely, efficient food-assistance delivery; Support CBT retail operations and market price monitoring; Coordinate transport, dispatches, deliveries and returns. Applicants should be ready to evidence advanced degree with 3 years managerial experience, or first degree with 5 years; Fluency in English.",
  "responsibilities": [
   "Plan and oversee timely, efficient food-assistance delivery",
   "Support CBT retail operations and market price monitoring",
   "Coordinate transport, dispatches, deliveries and returns",
   "Ensure internal controls, documentation and audit readiness",
   "Identify and mitigate supply-chain and commodity-loss risks"
  ],
  "requirements": [
   "Advanced degree with 3 years managerial experience, or first degree with 5 years",
   "Fluency in English",
   "Experience coordinating end-to-end supply-chain operations",
   "Analytical, stakeholder-coordination and risk-management skills"
  ],
  "benefits": [
   "Attractive compensation package per vacancy terms",
   "Training, coaching, mentorship and internal mobility"
  ],
  "applyUrl": "https://wfp.wd3.myworkdayjobs.com/job_openings/job/Maiduguri-Nigeria-The-Federal-RepO/Supply-Chain-Officer--NOB--Maiduguri_JR129260",
  "sourceUrl": "https://wfp.wd3.myworkdayjobs.com/job_openings/job/Maiduguri-Nigeria-The-Federal-RepO/Supply-Chain-Officer--NOB--Maiduguri_JR129260",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "supply-chain-officer-nob-world-food-programme",
  "qualifications": [
   "Advanced or first degree in Supply Chain, Engineering, Economics, Business or Logistics",
   "3 years with advanced degree or 5 years with first degree",
   "Advanced degree with 3 years managerial experience, or first degree with 5 years",
   "Fluency in English",
   "Experience coordinating end-to-end supply-chain operations",
   "Analytical, stakeholder-coordination and risk-management skills"
  ]
 },
 {
  "id": 8,
  "title": "Coordinator, Research Learning and Evaluation",
  "company": "TaRL Africa",
  "location": "Kaduna, Nigeria",
  "category": "Education",
  "type": "Full time",
  "workMode": "Kaduna based with field travel",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2027-01-10",
  "posted": "2026-12-24",
  "licence": "",
  "experience": "Minimum 5 years research experience",
  "education": "Bachelor degree in Economics, Public Policy, Education or related quantitative field",
  "summary": "Education research coordinator leading rigorous studies of foundational learning programmes in Nigeria, especially Kaduna.",
  "description": "About half the role supports an evaluation of two Teaching at the Right Level models in grades 1 to 3 across 150 Kaduna schools, with further work on out-of-school children research. The coordinator manages research design, field data quality, analysis and evidence sharing with government and academic partners. This is a full time kaduna based with field travel role in Kaduna, Nigeria within Education. Day to day, the work centres on lead implementation of a large randomised trial in Nigeria; Handle ethics applications, field plans and data-flow plans; Develop and pilot assessments and surveys. Applicants should be ready to evidence bachelor degree in a quantitative field, Master degree advantageous; Minimum 5 years research-focused work, preferably education research.",
  "responsibilities": [
   "Lead implementation of a large randomised trial in Nigeria",
   "Handle ethics applications, field plans and data-flow plans",
   "Develop and pilot assessments and surveys",
   "Oversee data collection, high-frequency checks and cleaning in Stata or R",
   "Analyse data and write reports and presentations"
  ],
  "requirements": [
   "Bachelor degree in a quantitative field, Master degree advantageous",
   "Minimum 5 years research-focused work, preferably education research",
   "Quantitative and RCT design and implementation experience",
   "Stata or R proficiency required",
   "Nigeria experience required, Hausa an advantage"
  ],
  "benefits": [
   "No recruitment fees charged by employer"
  ],
  "applyUrl": "https://teachingattherightlevel.bamboohr.com/careers/121",
  "sourceUrl": "https://teachingattherightlevel.bamboohr.com/careers/121",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "coordinator-research-learning-and-evaluation-tarl-africa",
  "qualifications": [
   "Bachelor degree in Economics, Public Policy, Education or related quantitative field",
   "Minimum 5 years research experience",
   "Bachelor degree in a quantitative field, Master degree advantageous",
   "Minimum 5 years research-focused work, preferably education research",
   "Quantitative and RCT design and implementation experience",
   "Stata or R proficiency required"
  ]
 },
 {
  "id": 9,
  "title": "2027 Management Trainee Programme",
  "company": "Chemical and Allied Products Plc (CAP Plc)",
  "location": "Lagos, Nigeria",
  "category": "Internships Graduate Trainee",
  "type": "Internship",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2027-01-05",
  "posted": "2026-12-22",
  "licence": "",
  "experience": "At least 2 years work experience including NYSC",
  "education": "Bachelor degree minimum Second Class Upper or HND Upper Credit",
  "summary": "One-year structured rotations, mentoring and real business projects to develop CAP next generation of leaders.",
  "description": "CAP, a UAC of Nigeria subsidiary and AkzoNobel technology licensee, recruits young graduates to build technical, commercial and leadership capability across its paints and coatings business. This is a internship on site role in Lagos, Nigeria within Internships Graduate Trainee. Day to day, the work centres on rotate across business functions; Complete structured learning and professional development; Deliver practical assignments and real business projects. Applicants should be ready to evidence bachelor degree minimum Second Class Upper or HND Upper Credit; At least 2 years work experience including NYSC.",
  "responsibilities": [
   "Rotate across business functions",
   "Complete structured learning and professional development",
   "Deliver practical assignments and real business projects",
   "Learn from mentors and experienced staff",
   "Build technical, commercial and leadership skills"
  ],
  "requirements": [
   "Bachelor degree minimum Second Class Upper or HND Upper Credit",
   "At least 2 years work experience including NYSC",
   "Not older than 26 as at April 2027",
   "Postgraduate degree is an advantage"
  ],
  "benefits": [
   "Structured graduate development and mentoring"
  ],
  "applyUrl": "https://mt2027.capplc.com/",
  "sourceUrl": "https://mt2027.capplc.com/",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "2027-management-trainee-programme-chemical-and-allied-products-plc-cap-plc",
  "qualifications": [
   "Bachelor degree minimum Second Class Upper or HND Upper Credit",
   "At least 2 years work experience including NYSC",
   "Not older than 26 as at April 2027",
   "Postgraduate degree is an advantage"
  ]
 },
 {
  "id": 10,
  "title": "ICT and Digital Technology Staff, ZITDA",
  "company": "Zamfara State Government",
  "location": "Zamfara State, Nigeria",
  "category": "Government Public Service",
  "type": "Full time",
  "workMode": "Zamfara based",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2026-12-31",
  "posted": "2026-12-22",
  "licence": "",
  "experience": "Per vacancy on portal",
  "education": "Relevant ICT or digital qualification, level per vacancy",
  "summary": "Zamfara Information Technology Development Agency hiring within a 269+ post recruitment across six state MDAs, with 73 ZITDA places.",
  "description": "ZITDA vacancies cover software, networking, cybersecurity, AI and data, cloud, databases, UI/UX and digital media. Applicants select the MDA and specific vacancy on the official state e-recruitment portal and must meet that listing discipline requirements. Check the exact vacancy on the portal before applying. This is a full time zamfara based role in Zamfara State, Nigeria within Government Public Service. Day to day, the work centres on build and support state software and digital services; Maintain networks, systems and cloud infrastructure; Protect systems through cybersecurity and compliance work. Applicants should be ready to evidence qualification in a relevant ICT discipline for the chosen stream; Meet the exact vacancy requirements on the portal.",
  "responsibilities": [
   "Build and support state software and digital services",
   "Maintain networks, systems and cloud infrastructure",
   "Protect systems through cybersecurity and compliance work",
   "Manage data, databases and analytics",
   "Provide ICT support, training and digital media support"
  ],
  "requirements": [
   "Qualification in a relevant ICT discipline for the chosen stream",
   "Meet the exact vacancy requirements on the portal",
   "Submit genuine credentials through the official portal only"
  ],
  "benefits": [
   "State public service terms per vacancy"
  ],
  "applyUrl": "https://recruitment.zamfara.gov.ng",
  "sourceUrl": "https://recruitment.zamfara.gov.ng",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "ict-and-digital-technology-staff-zitda-zamfara-state-government",
  "qualifications": [
   "Relevant ICT or digital qualification, level per vacancy",
   "Per vacancy on portal",
   "Qualification in a relevant ICT discipline for the chosen stream",
   "Meet the exact vacancy requirements on the portal",
   "Submit genuine credentials through the official portal only"
  ]
 },
 {
  "id": 11,
  "title": "Enhanced Problem-Solving Engineer",
  "company": "Renaissance Africa Energy Company Limited",
  "location": "Port Harcourt, Nigeria",
  "category": "Energy Oil Gas",
  "type": "Full time",
  "workMode": "On site with site travel",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2026-12-31",
  "posted": "2026-12-21",
  "licence": "",
  "experience": "Typically 5+ years oil and gas",
  "education": "Degree in Engineering, Science or related technical field",
  "summary": "Lead root-cause investigations into production losses, equipment failures and safety threats across upstream, processing and export assets.",
  "description": "Join the Enhanced Problem Solving Team applying structured causal analysis across wells, flow stations, gas plants, pipelines, offshore assets and support operations to improve reliability, safety and production. This is a full time on site with site travel role in Port Harcourt, Nigeria within Energy Oil Gas. Day to day, the work centres on lead multidisciplinary causal investigations; Define scope and secure leadership endorsement; Develop risk-based improvement plans. Applicants should be ready to evidence degree in Engineering, Science or related field; Typically 5+ years in production, reliability, maintenance or operations.",
  "responsibilities": [
   "Lead multidisciplinary causal investigations",
   "Define scope and secure leadership endorsement",
   "Develop risk-based improvement plans",
   "Monitor corrective actions and verify effectiveness",
   "Use Power BI and analytics and share lessons across assets"
  ],
  "requirements": [
   "Degree in Engineering, Science or related field",
   "Typically 5+ years in production, reliability, maintenance or operations",
   "Causal-learning and root-cause skills",
   "Power BI, Power Apps, SAP or CMMS proficiency",
   "Willingness to travel at short notice"
  ],
  "benefits": [
   "Employer states it never requests payment for training or job offers"
  ],
  "applyUrl": "https://renaissanceafricacom.careers.flair.hr/positions/a2dTY000009LWCbYAO",
  "sourceUrl": "https://renaissanceafricacom.careers.flair.hr/positions/a2dTY000009LWCbYAO",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "enhanced-problem-solving-engineer-renaissance-africa-energy-company-limited",
  "qualifications": [
   "Degree in Engineering, Science or related technical field",
   "Typically 5+ years oil and gas",
   "Degree in Engineering, Science or related field",
   "Typically 5+ years in production, reliability, maintenance or operations",
   "Causal-learning and root-cause skills",
   "Power BI, Power Apps, SAP or CMMS proficiency"
  ]
 },
 {
  "id": 12,
  "title": "Administrative Assistant, ESGBV",
  "company": "International IDEA",
  "location": "Abuja, Nigeria",
  "category": "NGO Development",
  "type": "Contract",
  "workMode": "Abuja office based",
  "salary": 0,
  "salaryDisplay": "990 monthly gross, currency not stated",
  "deadline": "2027-01-17",
  "posted": "2026-12-23",
  "licence": "Must be legally authorised to live and work in Nigeria",
  "experience": "Minimum 3 years project logistics",
  "education": "OND minimum, degree advantageous",
  "summary": "Administration and logistics support for the EU Support to End Sexual and Gender-Based Violence programme in Abuja. Fixed term until 31 December 2028.",
  "description": "The assistant keeps the Abuja project office running through procurement, travel, meetings, inventory, protocol and document processes. The role works with state offices and International IDEA regional office. This is a contract abuja office based role in Abuja, Nigeria within NGO Development. Day to day, the work centres on provide admin and logistics support to staff and consultants; Process procurements for services, goods and events; Organise meetings, workshops, venues and travel. Applicants should be ready to evidence oND, preferably business or secretarial education; Minimum 3 years project-logistics experience for an international organisation.",
  "responsibilities": [
   "Provide admin and logistics support to staff and consultants",
   "Process procurements for services, goods and events",
   "Organise meetings, workshops, venues and travel",
   "Raise purchase requisitions and support invoice processing",
   "Manage office inventory, service contracts and driver schedule"
  ],
  "requirements": [
   "OND, preferably business or secretarial education",
   "Minimum 3 years project-logistics experience for an international organisation",
   "NGO or intergovernmental experience an advantage",
   "Applications in English"
  ],
  "benefits": [
   "Fixed-term appointment until 31 December 2028"
  ],
  "applyUrl": "https://careers.idea.int/jobs/8943062-administrative-assistant-esgbv-abuja-nigeria",
  "sourceUrl": "https://careers.idea.int/jobs/8943062-administrative-assistant-esgbv-abuja-nigeria",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "administrative-assistant-esgbv-international-idea",
  "qualifications": [
   "OND minimum, degree advantageous",
   "Must be legally authorised to live and work in Nigeria",
   "Minimum 3 years project logistics",
   "OND, preferably business or secretarial education",
   "Minimum 3 years project-logistics experience for an international organisation",
   "NGO or intergovernmental experience an advantage"
  ]
 },
 {
  "id": 13,
  "title": "Research Associate",
  "company": "Precision Development (PxD)",
  "location": "Abuja, Nigeria",
  "category": "NGO Development",
  "type": "Full time",
  "workMode": "Abuja based with field travel",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": "2027-01-15",
  "posted": "2026-12-17",
  "licence": "Nigeria work authorisation required",
  "experience": "Field research experience required",
  "education": "Bachelor degree in economics, agricultural economics, public policy or statistics",
  "summary": "Early-career research role supporting studies and programme monitoring for digital advisory services for smallholder farmers.",
  "description": "The associate works with PxD and affiliated researchers on projects that test farmer advisory ideas and measure impact, plus monitoring with government partners. Day-to-day work is data, surveys, documentation and evidence communication. This is a full time abuja based with field travel role in Abuja, Nigeria within NGO Development. Day to day, the work centres on support research workstreams with moderate oversight; Clean and merge datasets for analysis; Produce descriptive statistics and simple regression summaries. Applicants should be ready to evidence bachelor degree in a relevant quantitative field; Strong economics, econometrics and randomised-evaluation familiarity.",
  "responsibilities": [
   "Support research workstreams with moderate oversight",
   "Clean and merge datasets for analysis",
   "Produce descriptive statistics and simple regression summaries",
   "Support data collection, enumerator training and high-frequency checks",
   "Maintain project documentation and experiment registry entries"
  ],
  "requirements": [
   "Bachelor degree in a relevant quantitative field",
   "Strong economics, econometrics and randomised-evaluation familiarity",
   "Excellent Stata or R",
   "Field research experience and SurveyCTO or similar",
   "Willing to be based in Nigeria and travel"
  ],
  "benefits": [
   "Flexible working arrangements"
  ],
  "applyUrl": "https://precisiondev.bamboohr.com/careers/217",
  "sourceUrl": "https://precisiondev.bamboohr.com/careers/217",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "research-associate-precision-development-pxd",
  "qualifications": [
   "Bachelor degree in economics, agricultural economics, public policy or statistics",
   "Nigeria work authorisation required",
   "Field research experience required",
   "Bachelor degree in a relevant quantitative field",
   "Strong economics, econometrics and randomised-evaluation familiarity",
   "Excellent Stata or R"
  ]
 },
 {
  "id": 14,
  "title": "Junior Legal and Compliance Officer",
  "company": "Tetra Maritime",
  "location": "Apapa, Lagos, Nigeria",
  "category": "Law Legal",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-18",
  "licence": "",
  "experience": "At least 1 year legal or compliance work",
  "education": "Not stated",
  "summary": "Junior legal, governance and compliance support role for a Nigerian marine-logistics group.",
  "description": "The officer supports corporate administration, statutory filings, entity management and KYC checks across several jurisdictions. The role also involves board documentation, registers, restructurings and liaison with banks, auditors and external counsel. This is a full time on site role in Apapa, Lagos, Nigeria within Law Legal. Day to day, the work centres on prepare statutory filings and corporate-registry submissions; Maintain statutory registers, board minutes and resolutions; Conduct KYC and AML onboarding and compliance checks. Applicants should be ready to evidence at least 1 year in legal, compliance or corporate-services work; Exposure to company-secretarial and statutory-filing work.",
  "responsibilities": [
   "Prepare statutory filings and corporate-registry submissions",
   "Maintain statutory registers, board minutes and resolutions",
   "Conduct KYC and AML onboarding and compliance checks",
   "Prepare KYC packs and group-structure charts",
   "Coordinate incorporations, dissolutions and corporate changes"
  ],
  "requirements": [
   "At least 1 year in legal, compliance or corporate-services work",
   "Exposure to company-secretarial and statutory-filing work",
   "Knowledge of KYC and compliance processes",
   "Strong drafting and document-preparation skills",
   "High organisation and attention to detail"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/tetramaritime/j/F6FD9508C0/apply",
  "sourceUrl": "https://apply.workable.com/tetramaritime/jobs/view/F6FD9508C0.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "junior-legal-and-compliance-officer-tetra-maritime",
  "qualifications": [
   "Not stated",
   "At least 1 year legal or compliance work",
   "At least 1 year in legal, compliance or corporate-services work",
   "Exposure to company-secretarial and statutory-filing work",
   "Knowledge of KYC and compliance processes",
   "Strong drafting and document-preparation skills"
  ]
 },
 {
  "id": 15,
  "title": "Staff, ITTS Transfer Pricing",
  "company": "EY",
  "location": "Lagos, Nigeria",
  "category": "Finance Accounting Banking",
  "type": "Not stated",
  "workMode": "Not stated",
  "salary": 0,
  "salaryDisplay": "Competitive, amount not stated",
  "deadline": null,
  "posted": "2026-12-17",
  "licence": "",
  "experience": "Minimum 2 years transfer pricing",
  "education": "Bachelor degree in Accounting, Finance, Economics, Law or related field",
  "summary": "Experienced Associate role in EY Lagos transfer-pricing team.",
  "description": "The associate prepares transfer-pricing documentation, benchmarking studies and returns for clients across industries. The role also supports advisory work, audits, controversy matters and transfer-pricing policy development. This is a not stated not stated role in Lagos, Nigeria within Finance Accounting Banking. Day to day, the work centres on support transfer-pricing and Country-by-Country Reporting filings; Prepare Master Files, Local Files and report reviews; Conduct economic and functional analyses. Applicants should be ready to evidence bachelor degree in a relevant field, minimum second-class upper; Minimum 2 years transfer-pricing experience.",
  "responsibilities": [
   "Support transfer-pricing and Country-by-Country Reporting filings",
   "Prepare Master Files, Local Files and report reviews",
   "Conduct economic and functional analyses",
   "Perform benchmarking and comparability studies",
   "Support transfer-pricing audits and controversy matters"
  ],
  "requirements": [
   "Bachelor degree in a relevant field, minimum second-class upper",
   "Minimum 2 years transfer-pricing experience",
   "Understanding of OECD and local transfer-pricing rules",
   "Strong analytical, research and problem-solving skills",
   "Microsoft Excel, Word and PowerPoint proficiency"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://careers.ey.com/ey/job/Lagos-Staff-,-ITTS-Transfer-Pricing/1378917033/",
  "sourceUrl": "https://careers.ey.com/ey/job/Lagos-Staff-,-ITTS-Transfer-Pricing/1378917033/",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "staff-itts-transfer-pricing-ey",
  "qualifications": [
   "Bachelor degree in Accounting, Finance, Economics, Law or related field",
   "Minimum 2 years transfer pricing",
   "Bachelor degree in a relevant field, minimum second-class upper",
   "Minimum 2 years transfer-pricing experience",
   "Understanding of OECD and local transfer-pricing rules",
   "Strong analytical, research and problem-solving skills"
  ]
 },
 {
  "id": 16,
  "title": "Field Sales Officer",
  "company": "FairMoney",
  "location": "Lagos, Nigeria",
  "category": "Sales Marketing",
  "type": "Not stated",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-17",
  "licence": "",
  "experience": "Direct sales experience",
  "education": "Not stated",
  "summary": "Field role driving customer acquisition, onboarding, account funding, deposits, card adoption and transactions in assigned Lagos locations.",
  "description": "The officer prospects in markets, workplaces and communities, opens accounts through approved CRM and KYC processes, and activates customers. The role also builds merchant and employer referral relationships and maintains accurate field records. This is a not stated on site role in Lagos, Nigeria within Sales Marketing. Day to day, the work centres on prospect customers to meet acquisition targets; Open accounts, complete KYC and guide activation; Drive funding, deposits, card adoption and repeat transactions. Applicants should be ready to evidence strong direct sales and prospecting skills; Customer acquisition and digital onboarding ability.",
  "responsibilities": [
   "Prospect customers to meet acquisition targets",
   "Open accounts, complete KYC and guide activation",
   "Drive funding, deposits, card adoption and repeat transactions",
   "Build merchant, employer and community referral relationships",
   "Maintain CRM records and follow up inactive customers"
  ],
  "requirements": [
   "Strong direct sales and prospecting skills",
   "Customer acquisition and digital onboarding ability",
   "Understanding of deposit mobilisation and transaction activation",
   "CRM, KYC and data privacy familiarity",
   "Excellent communication and integrity"
  ],
  "benefits": [
   "Private health insurance and pension",
   "Paid time off, training and performance bonus"
  ],
  "applyUrl": "https://apply.workable.com/fairmoney/j/84A97A583A/apply",
  "sourceUrl": "https://apply.workable.com/fairmoney/jobs/view/84A97A583A.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "field-sales-officer-fairmoney",
  "qualifications": [
   "Not stated",
   "Direct sales experience",
   "Strong direct sales and prospecting skills",
   "Customer acquisition and digital onboarding ability",
   "Understanding of deposit mobilisation and transaction activation",
   "CRM, KYC and data privacy familiarity"
  ]
 },
 {
  "id": 17,
  "title": "Construction Works Superintendent",
  "company": "Alaro City",
  "location": "Epe, Lagos, Nigeria",
  "category": "Engineering Construction",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-16",
  "licence": "Registration with COREN, NSE or international equivalent",
  "experience": "Minimum 10 years construction supervision",
  "education": "Bachelor degree in Civil or Structural Engineering",
  "summary": "Senior site-supervision role overseeing contractor and in-house construction delivery at Alaro City.",
  "description": "The superintendent monitors construction against approved designs, specifications, quality standards, safety requirements and programme dates. The role is the main on-site representative for progress reporting, defect closure, HSE and QA/QC compliance. This is a full time on site role in Epe, Lagos, Nigeria within Engineering Construction. Day to day, the work centres on inspect daily construction work and verify quality and progress; Review shop drawings, method statements and material approvals; Identify design deviations, risks, delays and corrective actions. Applicants should be ready to evidence civil or Structural Engineering degree; Professional registration such as COREN or NSE.",
  "responsibilities": [
   "Inspect daily construction work and verify quality and progress",
   "Review shop drawings, method statements and material approvals",
   "Identify design deviations, risks, delays and corrective actions",
   "Monitor contractor performance against milestones",
   "Enforce HSE, permit-to-work and QA/QC requirements"
  ],
  "requirements": [
   "Civil or Structural Engineering degree",
   "Professional registration such as COREN or NSE",
   "Minimum 10 years construction supervision and execution",
   "At least 5 years senior supervisory or client-representative experience",
   "CAD, scheduling tools and Microsoft Office proficiency"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/alaro-city/j/01A773C995/apply",
  "sourceUrl": "https://apply.workable.com/alaro-city/jobs/view/01A773C995.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "construction-works-superintendent-alaro-city",
  "qualifications": [
   "Bachelor degree in Civil or Structural Engineering",
   "Registration with COREN, NSE or international equivalent",
   "Minimum 10 years construction supervision",
   "Civil or Structural Engineering degree",
   "Professional registration such as COREN or NSE",
   "Minimum 10 years construction supervision and execution"
  ]
 },
 {
  "id": 18,
  "title": "Head of Utilities",
  "company": "Alaro City",
  "location": "Epe, Lagos, Nigeria",
  "category": "Engineering Construction",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-16",
  "licence": "COREN or equivalent preferred",
  "experience": "Minimum 15 years engineering or utilities",
  "education": "Bachelor degree in engineering or related field",
  "summary": "Senior leadership role for city-scale water, power, gas, telecom and ICT utilities.",
  "description": "The head sets utilities strategy and oversees planning, engineering, construction, commissioning, operations and maintenance. The role also owns budgets, tariffs, contracts, regulation, HSE and team performance. This is a full time on site role in Epe, Lagos, Nigeria within Engineering Construction. Day to day, the work centres on define utilities strategy, business model and phased roadmap; Lead capacity planning, design review and technical standards; Integrate utilities into procurement, construction and commissioning. Applicants should be ready to evidence engineering degree, master degree or MBA advantageous; Minimum 15 years in engineering or utility infrastructure.",
  "responsibilities": [
   "Define utilities strategy, business model and phased roadmap",
   "Lead capacity planning, design review and technical standards",
   "Integrate utilities into procurement, construction and commissioning",
   "Ensure reliable operations, maintenance, KPIs and incident response",
   "Own budgets, tariffs, metering, billing and major contracts"
  ],
  "requirements": [
   "Engineering degree, master degree or MBA advantageous",
   "Minimum 15 years in engineering or utility infrastructure",
   "Experience constructing, operating and maintaining utilities",
   "Knowledge of Nigerian utility regulation and licensing",
   "Strong budgeting, P&L and commercial skills"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/alaro-city/j/BD750DD913/apply",
  "sourceUrl": "https://apply.workable.com/alaro-city/jobs/view/BD750DD913.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "head-of-utilities-alaro-city",
  "qualifications": [
   "Bachelor degree in engineering or related field",
   "COREN or equivalent preferred",
   "Minimum 15 years engineering or utilities",
   "Engineering degree, master degree or MBA advantageous",
   "Minimum 15 years in engineering or utility infrastructure",
   "Experience constructing, operating and maintaining utilities"
  ]
 },
 {
  "id": 19,
  "title": "Brand Designer",
  "company": "Apex Network",
  "location": "Lekki, Lagos, Nigeria",
  "category": "Creative Media Design",
  "type": "Full time",
  "workMode": "Hybrid",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-15",
  "licence": "",
  "experience": "4 to 6 years brand design",
  "education": "Professional portfolio required",
  "summary": "Brand design role shaping visual identity across social, marketing and digital channels for a virtual-asset services provider.",
  "description": "The designer turns briefs and complex fintech and Web3 products into clear graphic and motion visuals. The role covers campaign, social, presentation, landing-page and product-interface assets while keeping brand consistency. This is a full time hybrid role in Lekki, Lagos, Nigeria within Creative Media Design. Day to day, the work centres on produce graphic content, media creatives and campaign visuals; Create social, paid-campaign, presentation and corporate assets; Build reusable web and mobile components and templates. Applicants should be ready to evidence 4 to 6 years professional brand design experience; Strong portfolio in brand identity and digital design.",
  "responsibilities": [
   "Produce graphic content, media creatives and campaign visuals",
   "Create social, paid-campaign, presentation and corporate assets",
   "Build reusable web and mobile components and templates",
   "Translate briefs into visual concepts and stories",
   "Create animated assets, explainers and short-form motion content"
  ],
  "requirements": [
   "4 to 6 years professional brand design experience",
   "Strong portfolio in brand identity and digital design",
   "Advanced typography, composition, colour and hierarchy skills",
   "Figma and Adobe Illustrator or Photoshop proficiency",
   "Must reside in Lagos"
  ],
  "benefits": [
   "Private health insurance and pension",
   "Paid time off, work from home and performance bonus"
  ],
  "applyUrl": "https://apply.workable.com/apex-network-1/j/9D0582CD96/apply",
  "sourceUrl": "https://apply.workable.com/apex-network-1/jobs/view/9D0582CD96.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "brand-designer-apex-network",
  "qualifications": [
   "Professional portfolio required",
   "4 to 6 years brand design",
   "4 to 6 years professional brand design experience",
   "Strong portfolio in brand identity and digital design",
   "Advanced typography, composition, colour and hierarchy skills",
   "Figma and Adobe Illustrator or Photoshop proficiency"
  ]
 },
 {
  "id": 20,
  "title": "Procurement Officer",
  "company": "Alaro City",
  "location": "Lagos, Nigeria",
  "category": "Logistics Procurement Supply Chain",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-15",
  "licence": "CIPS or procurement and supply chain certification",
  "experience": "Minimum 5 years procurement",
  "education": "Bachelor degree minimum",
  "summary": "Procurement role covering planning, strategic sourcing, tendering, negotiations, contracts, expediting and logistics for a major Lagos urban-development project.",
  "description": "The officer ensures timely acquisition of goods, services and works within budget and project timelines. The role also manages supplier performance, freight and customs delivery, governance, reporting and sustainable sourcing. This is a full time on site role in Lagos, Nigeria within Logistics Procurement Supply Chain. Day to day, the work centres on develop and implement procurement plans with stakeholders; Identify, prequalify and evaluate local and international suppliers; Manage EOIs, RFQs, RFPs and commercial evaluations. Applicants should be ready to evidence bachelor degree minimum; Minimum 5 years procurement experience.",
  "responsibilities": [
   "Develop and implement procurement plans with stakeholders",
   "Identify, prequalify and evaluate local and international suppliers",
   "Manage EOIs, RFQs, RFPs and commercial evaluations",
   "Negotiate pricing, payment terms, warranties and delivery",
   "Coordinate contracts and purchase orders with Legal and Finance"
  ],
  "requirements": [
   "Bachelor degree minimum",
   "Minimum 5 years procurement experience",
   "CIPS or procurement and supply-chain certification",
   "Very strong analytical skills",
   "Real estate or construction experience highly desirable"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/alaro-city/j/5C73A09F15/apply",
  "sourceUrl": "https://apply.workable.com/alaro-city/jobs/view/5C73A09F15.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "procurement-officer-alaro-city",
  "qualifications": [
   "Bachelor degree minimum",
   "CIPS or procurement and supply chain certification",
   "Minimum 5 years procurement",
   "Minimum 5 years procurement experience",
   "CIPS or procurement and supply-chain certification",
   "Very strong analytical skills"
  ]
 },
 {
  "id": 21,
  "title": "Finance Coordinator",
  "company": "Médecins du Monde",
  "location": "Abuja, Nigeria",
  "category": "Finance Accounting Banking",
  "type": "Contract",
  "workMode": "Abuja based with field visits",
  "salary": 0,
  "salaryDisplay": "€3,392 gross per month",
  "deadline": null,
  "posted": "2026-12-14",
  "licence": "",
  "experience": "At least 4 years in a similar role",
  "education": "Not stated",
  "summary": "Senior finance leadership role for Médecins du Monde Nigeria mission. Fixed-term contract for 10 months starting 1 March 2027.",
  "description": "The coordinator leads financial planning, budgeting, accounting, treasury, audits, donor reporting and internal controls. The role also manages the finance team, supports partners and coordinates with headquarters and other departments. This is a contract abuja based with field visits role in Abuja, Nigeria within Finance Accounting Banking. Day to day, the work centres on oversee financial planning, forecasting, grant budgets and cost analysis; Manage accounting, cash flow, bank transactions and monthly closures; Ensure donor and organisational compliance and coordinate audits. Applicants should be ready to evidence at least 4 years in a similar role, preferably international NGO; Experience with multi-donor budgets.",
  "responsibilities": [
   "Oversee financial planning, forecasting, grant budgets and cost analysis",
   "Manage accounting, cash flow, bank transactions and monthly closures",
   "Ensure donor and organisational compliance and coordinate audits",
   "Prepare financial reports and donor budgets",
   "Supervise, train and evaluate finance staff"
  ],
  "requirements": [
   "At least 4 years in a similar role, preferably international NGO",
   "Experience with multi-donor budgets",
   "Strong accounting and budget-analysis skills",
   "Strong Excel proficiency, SAGA is an asset",
   "Fluent English"
  ],
  "benefits": [
   "13th-month salary after more than 6 months seniority",
   "Expatriation allowance and guesthouse accommodation",
   "Health and repatriation insurance"
  ],
  "applyUrl": "https://apply.workable.com/medecins-du-monde/j/B0A864361C",
  "sourceUrl": "https://apply.workable.com/medecins-du-monde/j/B0A864361C",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "finance-coordinator-m-decins-du-monde",
  "qualifications": [
   "Not stated",
   "At least 4 years in a similar role",
   "At least 4 years in a similar role, preferably international NGO",
   "Experience with multi-donor budgets",
   "Strong accounting and budget-analysis skills",
   "Strong Excel proficiency, SAGA is an asset"
  ]
 },
 {
  "id": 22,
  "title": "Associate, Global Admin",
  "company": "Tetra Maritime",
  "location": "Lagos, Nigeria",
  "category": "HR Admin",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-13",
  "licence": "",
  "experience": "6 years broad administrative experience",
  "education": "University degree",
  "summary": "Administrative associate owning office operations, projects, vendor processes, travel logistics and regulatory compliance to global standards.",
  "description": "The role delivers office projects end-to-end on time and budget while ensuring procurement, travel, fleet and compliance processes follow company SOPs. It requires strong stakeholder management with vendors, regulators and executives. This is a full time on site role in Lagos, Nigeria within HR Admin. Day to day, the work centres on own office projects from initiation to formal close; Define scope, timelines, budgets, dependencies and risks; Execute procurement, vendor onboarding and invoice processing. Applicants should be ready to evidence 6 years broad administrative experience, especially project-based; Proven multi-workstream project management.",
  "responsibilities": [
   "Own office projects from initiation to formal close",
   "Define scope, timelines, budgets, dependencies and risks",
   "Execute procurement, vendor onboarding and invoice processing",
   "Coordinate travel, accommodation and local transport",
   "Ensure local regulatory and global compliance adherence"
  ],
  "requirements": [
   "6 years broad administrative experience, especially project-based",
   "Proven multi-workstream project management",
   "Vendor, regulator and executive stakeholder experience",
   "Highly organised and delivery-focused",
   "Eligible to work in Nigeria"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/tetramaritime/j/B51988629E/?utm_source=jobgigo",
  "sourceUrl": "https://apply.workable.com/tetramaritime/j/B51988629E/?utm_source=jobgigo",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "associate-global-admin-tetra-maritime",
  "qualifications": [
   "University degree",
   "6 years broad administrative experience",
   "6 years broad administrative experience, especially project-based",
   "Proven multi-workstream project management",
   "Vendor, regulator and executive stakeholder experience",
   "Highly organised and delivery-focused"
  ]
 },
 {
  "id": 23,
  "title": "Community Associate, Lagos",
  "company": "ALX Africa",
  "location": "Lagos, Nigeria",
  "category": "Operations",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-10",
  "licence": "",
  "experience": "3 to 5 years community, events or customer experience",
  "education": "No specific degree stated",
  "summary": "Run day-to-day community operations, events and learner and alumni engagement for ALX Nigeria Lagos hub.",
  "description": "Working with the Community Manager, you execute programmes and events, keep the hub welcoming and active, manage community channels, and track participation data to improve member experience. This is a full time on site role in Lagos, Nigeria within Operations. Day to day, the work centres on execute community programmes and events to playbook; Support daily Lagos hub operations; Coordinate event logistics and participants. Applicants should be ready to evidence 3 to 5 years community management, events or customer experience; Strong organisation and follow-through.",
  "responsibilities": [
   "Execute community programmes and events to playbook",
   "Support daily Lagos hub operations",
   "Coordinate event logistics and participants",
   "Manage communication channels and member enquiries",
   "Track attendance, engagement and feedback and report"
  ],
  "requirements": [
   "3 to 5 years community management, events or customer experience",
   "Strong organisation and follow-through",
   "Excellent interpersonal and communication skills",
   "Google Workspace, AI tools and BI tools"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://job-boards.greenhouse.io/alxafrica/jobs/7738799?utm_source=latestjobs.ng&utm_medium=referral&utm_campaign=job_listing&utm_content=vac_13d26dbdb55f",
  "sourceUrl": "https://job-boards.greenhouse.io/alxafrica/jobs/7738799?utm_source=latestjobs.ng&utm_medium=referral&utm_campaign=job_listing&utm_content=vac_13d26dbdb55f",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "community-associate-lagos-alx-africa",
  "qualifications": [
   "No specific degree stated",
   "3 to 5 years community, events or customer experience",
   "3 to 5 years community management, events or customer experience",
   "Strong organisation and follow-through",
   "Excellent interpersonal and communication skills",
   "Google Workspace, AI tools and BI tools"
  ]
 },
 {
  "id": 24,
  "title": "Senior DevSecOps Engineer",
  "company": "Helium Health",
  "location": "Lagos, Nigeria",
  "category": "Freelance Contract",
  "type": "Contract",
  "workMode": "Hybrid",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-08",
  "licence": "",
  "experience": "7+ years DevOps, 2+ years security",
  "education": "Bachelor degree in Computer Science, IT or related field",
  "summary": "Senior contract role embedding security into Helium Health software delivery and cloud infrastructure.",
  "description": "The engineer makes secure development and deployment routine across CI/CD, infrastructure automation and compliance work. It suits a senior DevOps specialist with a strong security background in a fast-moving healthtech environment. This is a contract hybrid role in Lagos, Nigeria within Freelance Contract. Day to day, the work centres on add security tooling and checks to CI/CD pipelines; Automate static, dynamic, dependency and infrastructure scanning; Set secure Infrastructure-as-Code and cloud configuration standards. Applicants should be ready to evidence bachelor degree in Computer Science, IT or related field; At least 7 years DevOps, including 2+ years security.",
  "responsibilities": [
   "Add security tooling and checks to CI/CD pipelines",
   "Automate static, dynamic, dependency and infrastructure scanning",
   "Set secure Infrastructure-as-Code and cloud configuration standards",
   "Support incident response and vulnerability remediation",
   "Help with audits, regulatory compliance and team training"
  ],
  "requirements": [
   "Bachelor degree in Computer Science, IT or related field",
   "At least 7 years DevOps, including 2+ years security",
   "Docker and Kubernetes experience",
   "AWS, Azure or GCP and Terraform or CloudFormation",
   "ISO 27001, SOC 2 or GDPR awareness"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/helium-health/j/A8840FB325/apply",
  "sourceUrl": "https://apply.workable.com/helium-health/jobs/view/A8840FB325.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "senior-devsecops-engineer-helium-health",
  "qualifications": [
   "Bachelor degree in Computer Science, IT or related field",
   "7+ years DevOps, 2+ years security",
   "At least 7 years DevOps, including 2+ years security",
   "Docker and Kubernetes experience",
   "AWS, Azure or GCP and Terraform or CloudFormation",
   "ISO 27001, SOC 2 or GDPR awareness"
  ]
 },
 {
  "id": 25,
  "title": "Senior BI Data Analyst",
  "company": "Cellulant",
  "location": "Lagos, Nigeria",
  "category": "Tech Software Data AI",
  "type": "Full time",
  "workMode": "Hybrid",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-08",
  "licence": "",
  "experience": "6+ years analytics or data",
  "education": "Not stated",
  "summary": "Senior analytics role building reusable data models, metrics and BI products for a pan-African payments business.",
  "description": "The analyst turns complex payments and commercial data into decision-ready models and dashboards for leaders across markets. The focus is scalable metric definitions and self-service analytics, not one-off reporting. This is a full time hybrid role in Lagos, Nigeria within Tech Software Data AI. Day to day, the work centres on translate business problems into data models and frameworks; Agree decision-driving metrics with other functions; Build customer, product and market performance views. Applicants should be ready to evidence 6+ years analytics in fintech, payments or consulting; Advanced SQL, ideally Oracle or MySQL.",
  "responsibilities": [
   "Translate business problems into data models and frameworks",
   "Agree decision-driving metrics with other functions",
   "Build customer, product and market performance views",
   "Deliver Oracle BI and DV assets and reusable metric layers",
   "Own data quality and governance for analytics"
  ],
  "requirements": [
   "6+ years analytics in fintech, payments or consulting",
   "Advanced SQL, ideally Oracle or MySQL",
   "Proven decision-grade dashboards in Oracle BI, DV or equivalent",
   "Working Excel or Google Sheets",
   "Python, R and predictive analytics are valued extras"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://cellulant.bamboohr.com/careers/357",
  "sourceUrl": "https://cellulant.bamboohr.com/careers/357",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "senior-bi-data-analyst-cellulant",
  "qualifications": [
   "Not stated",
   "6+ years analytics or data",
   "6+ years analytics in fintech, payments or consulting",
   "Advanced SQL, ideally Oracle or MySQL",
   "Proven decision-grade dashboards in Oracle BI, DV or equivalent",
   "Working Excel or Google Sheets"
  ]
 },
 {
  "id": 26,
  "title": "EBC Executive, Sheraton Lagos Hotel",
  "company": "Sheraton Lagos Hotel, Marriott International",
  "location": "Ikeja, Lagos, Nigeria",
  "category": "Hospitality Tourism",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-08",
  "licence": "",
  "experience": "At least 2 years related work experience",
  "education": "High school diploma or G.E.D. equivalent",
  "summary": "Guest-facing Event Booking Centre executive handling reservations, enquiries, loyalty rewards and sales support at Sheraton Lagos Hotel.",
  "description": "The role resolves guest calls and requests, processes reservations, changes and cancellations, promotes brand awareness and uses sales techniques including up-selling. It also supports Sales and Marketing with general office duties. This is a full time on site role in Ikeja, Lagos, Nigeria within Hospitality Tourism. Day to day, the work centres on resolve guest calls, requests and problems; Process reservation requests, changes and cancellations; Process Marriott Rewards points and complimentaries. Applicants should be ready to evidence high school diploma or G.E.D. equivalent; At least 2 years related work experience.",
  "responsibilities": [
   "Resolve guest calls, requests and problems",
   "Process reservation requests, changes and cancellations",
   "Process Marriott Rewards points and complimentaries",
   "Use sales and up-selling techniques while maintaining guest loyalty",
   "Answer and record guest enquiries accurately"
  ],
  "requirements": [
   "High school diploma or G.E.D. equivalent",
   "At least 2 years related work experience",
   "Professional appearance, confidentiality and guest-service standards"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://careers.marriott.com/ebc-executive-sheraton-lagos-hotel/job/P1-7833479-0",
  "sourceUrl": "https://careers.marriott.com/ebc-executive-sheraton-lagos-hotel/job/P1-7833479-0",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "ebc-executive-sheraton-lagos-hotel-sheraton-lagos-hotel-marriott-international",
  "qualifications": [
   "High school diploma or G.E.D. equivalent",
   "At least 2 years related work experience",
   "Professional appearance, confidentiality and guest-service standards"
  ]
 },
 {
  "id": 27,
  "title": "Head of Compliance and MLRO, Nigeria",
  "company": "OKX",
  "location": "Nigeria",
  "category": "Executive Leadership",
  "type": "Full time",
  "workMode": "Not stated",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-10-29",
  "licence": "MLRO responsibility, CAMS, ICA or CFE strongly preferred",
  "experience": "Minimum 8 years compliance, 3+ years senior leadership",
  "education": "Bachelor degree in Law, Finance, Business or related field",
  "summary": "Build OKX Nigeria compliance programme from the ground up and act as designated Money Laundering Reporting Officer.",
  "description": "Senior leadership role owning regulatory engagement, AML and CFT, KYC and CDD, transaction monitoring and compliance culture for a virtual-asset business, advising senior management and the Board. This is a full time not stated role in Nigeria within Executive Leadership. Day to day, the work centres on serve as primary regulator contact and advise the Board; Design and maintain compliance framework and monitoring programme; Act as MLRO, review STRs and oversee sanctions monitoring. Applicants should be ready to evidence bachelor degree in Law, Finance, Business or related field; Minimum 8 years compliance, AML or financial crime experience.",
  "responsibilities": [
   "Serve as primary regulator contact and advise the Board",
   "Design and maintain compliance framework and monitoring programme",
   "Act as MLRO, review STRs and oversee sanctions monitoring",
   "Deliver AML and CFT training",
   "Own regulatory reporting, records and inspection readiness"
  ],
  "requirements": [
   "Bachelor degree in Law, Finance, Business or related field",
   "Minimum 8 years compliance, AML or financial crime experience",
   "3+ years senior or leadership experience",
   "VASP, crypto, fintech or regulated-finance experience",
   "Regulator and FIU engagement experience"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://job-boards.greenhouse.io/okx/jobs/8091184003",
  "sourceUrl": "https://job-boards.greenhouse.io/okx/jobs/8091184003",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-25",
  "slug": "head-of-compliance-and-mlro-nigeria-okx",
  "qualifications": [
   "Bachelor degree in Law, Finance, Business or related field",
   "MLRO responsibility, CAMS, ICA or CFE strongly preferred",
   "Minimum 8 years compliance, 3+ years senior leadership",
   "Minimum 8 years compliance, AML or financial crime experience",
   "3+ years senior or leadership experience",
   "VASP, crypto, fintech or regulated-finance experience"
  ]
 },
 {
  "id": 28,
  "title": "Real Estate Sales Advisor",
  "company": "Alaro City",
  "location": "Epe, Lagos, Nigeria",
  "category": "Real Estate",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-15",
  "licence": "",
  "experience": "5+ years commercial or industrial sales",
  "education": "Bachelor degree in sales, marketing or business studies is an added advantage",
  "summary": "Commercial and industrial sales role for the Alaro City development in the Lekki Free Zone.",
  "description": "Lead commercial and industrial sales activity, client presentations, site visits, negotiations and closure, while tracking targets and pipeline data in Salesforce and supporting after-sales service. This is a full time on site role in Epe, Lagos, Nigeria within Real Estate. Day to day, the work centres on develop and deliver a sales plan and targets; Manage presentations, site visits, negotiations, closure and administration; Track weekly sales targets and pipeline data. Applicants should be ready to evidence 5+ years commercial or industrial sales or real estate business development experience; Strong Nigerian and international business network.",
  "responsibilities": [
   "Develop and deliver a sales plan and targets",
   "Manage presentations, site visits, negotiations, closure and administration",
   "Track weekly sales targets and pipeline data",
   "Lead and train sales team members",
   "Resolve customer problems and provide after-sales support"
  ],
  "requirements": [
   "5+ years commercial or industrial sales or real estate business development experience",
   "Strong Nigerian and international business network",
   "Excellent sales, negotiation and communication skills",
   "Good planning, reporting and IT skills"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/alaro-city/j/5E708836A9",
  "sourceUrl": "https://apply.workable.com/alaro-city/j/5E708836A9",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "real-estate-sales-advisor-alaro-city-2qn3bl",
  "qualifications": [
   "Bachelor degree in sales, marketing or business studies is an added advantage",
   "5+ years commercial or industrial sales",
   "5+ years commercial or industrial sales or real estate business development experience",
   "Strong Nigerian and international business network",
   "Excellent sales, negotiation and communication skills",
   "Good planning, reporting and IT skills"
  ]
 },
 {
  "id": 29,
  "title": "Customer Service Advisor",
  "company": "DHL",
  "location": "Lagos, Nigeria",
  "category": "Customer Service",
  "type": "Not stated",
  "workMode": "Contact centre",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-15",
  "licence": "",
  "experience": "2 years customer contact centre or telesales preferred",
  "education": "University degree or Higher Diploma",
  "summary": "Provide DHL booking, enquiry, shipment status and tracking support through the customer service hotline and other contact modes.",
  "description": "Respond promptly and accurately to customer enquiries, register bookings, explain customs requirements, transit times and prices, and liaise with Operations to resolve issues. This is a not stated contact centre role in Lagos, Nigeria within Customer Service. Day to day, the work centres on accept and register bookings; Provide accurate customs, transit time and price information; Turn suitable information calls into sales leads or optional services. Applicants should be ready to evidence university degree or Higher Diploma; 2 years customer contact centre or telesales experience preferred.",
  "responsibilities": [
   "Accept and register bookings",
   "Provide accurate customs, transit time and price information",
   "Turn suitable information calls into sales leads or optional services",
   "Liaise with Operations and other departments",
   "Suggest service improvements"
  ],
  "requirements": [
   "University degree or Higher Diploma",
   "2 years customer contact centre or telesales experience preferred",
   "Excellent telephone, conflict resolution and communication skills",
   "Typing speed of at least 30 words per minute preferred"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://dpdhlgroup.avature.net/en_US/jobs/JobDetail/Customer-Service-Advisor/393112",
  "sourceUrl": "https://dpdhlgroup.avature.net/en_US/jobs/JobDetail/Customer-Service-Advisor/393112",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "customer-service-advisor-dhl-kzy6sx",
  "qualifications": [
   "University degree or Higher Diploma",
   "2 years customer contact centre or telesales preferred",
   "2 years customer contact centre or telesales experience preferred",
   "Excellent telephone, conflict resolution and communication skills",
   "Typing speed of at least 30 words per minute preferred"
  ]
 },
 {
  "id": 30,
  "title": "POS Field Support Officer",
  "company": "Renmoney",
  "location": "Lagos, Nigeria",
  "category": "Customer Service",
  "type": "Not stated",
  "workMode": "Field based",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-16",
  "licence": "",
  "experience": "1-2 years POS, field support, merchant management or agency banking",
  "education": "Minimum OND in any discipline",
  "summary": "Support SME merchants using Renmoney POS terminals across Lagos.",
  "description": "Deploy and activate terminals, train merchants, visit assigned merchants, monitor usage, resolve basic terminal issues and submit daily field reports. This is a not stated field based role in Lagos, Nigeria within Customer Service. Day to day, the work centres on deliver, install and activate POS terminals; Train merchants and cashiers; Visit assigned merchants at least twice weekly. Applicants should be ready to evidence minimum OND, HND or BSc is an advantage; 1-2 years relevant field or POS experience.",
  "responsibilities": [
   "Deliver, install and activate POS terminals",
   "Train merchants and cashiers",
   "Visit assigned merchants at least twice weekly",
   "Resolve network, charging and paper roll issues",
   "Submit daily field visit reports"
  ],
  "requirements": [
   "Minimum OND, HND or BSc is an advantage",
   "1-2 years relevant field or POS experience",
   "Basic POS troubleshooting knowledge",
   "Must reside in Lagos and travel daily"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://apply.workable.com/renmoney/j/6910A3CEC4/apply",
  "sourceUrl": "https://apply.workable.com/renmoney/jobs/view/6910A3CEC4.md",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "pos-field-support-officer-renmoney-zuwju9",
  "qualifications": [
   "Minimum OND in any discipline",
   "1-2 years POS, field support, merchant management or agency banking",
   "Minimum OND, HND or BSc is an advantage",
   "1-2 years relevant field or POS experience",
   "Basic POS troubleshooting knowledge",
   "Must reside in Lagos and travel daily"
  ]
 },
 {
  "id": 31,
  "title": "Relationship Manager, Business Banking",
  "company": "FairMoney",
  "location": "Ibadan, Abeokuta, Lagos, Onitsha and Calabar, Nigeria",
  "category": "Sales Marketing",
  "type": "Full time",
  "workMode": "Hybrid",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-01",
  "licence": "",
  "experience": "8+ years merchant or SME lending and business banking",
  "education": "Bachelor degree in Sales, Marketing, Finance, Business Administration or related field",
  "summary": "Drive merchant and SME lending sales and manage a profitable business banking portfolio. Locations listed include Ibadan and Abeokuta.",
  "description": "Originate and close merchant and SME loans, manage onboarding, credit documentation, disbursement and repayment monitoring, and drive POS adoption among assigned merchants. This is a full time hybrid role in Ibadan, Abeokuta, Lagos, Onitsha and Calabar, Nigeria within Sales Marketing. Day to day, the work centres on originate and close merchant and SME loan deals; Manage onboarding, credit documentation and disbursement; Monitor portfolio utilisation and repayment. Applicants should be ready to evidence 8+ years merchant lending, SME lending, business banking or fintech credit sales; Experience managing a lending portfolio of at least ₦2 billion.",
  "responsibilities": [
   "Originate and close merchant and SME loan deals",
   "Manage onboarding, credit documentation and disbursement",
   "Monitor portfolio utilisation and repayment",
   "Drive POS adoption and transaction growth",
   "Track market and competitor activity"
  ],
  "requirements": [
   "8+ years merchant lending, SME lending, business banking or fintech credit sales",
   "Experience managing a lending portfolio of at least ₦2 billion",
   "Strong credit, portfolio and relationship management skills"
  ],
  "benefits": [
   "Private health insurance",
   "Performance bonus",
   "Pension",
   "Training and development"
  ],
  "applyUrl": "https://apply.workable.com/fairmoney/j/9A6A0510DC/",
  "sourceUrl": "https://apply.workable.com/fairmoney/j/9A6A0510DC/",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "relationship-manager-business-banking-fairmoney-gx33n1",
  "qualifications": [
   "Bachelor degree in Sales, Marketing, Finance, Business Administration or related field",
   "8+ years merchant or SME lending and business banking",
   "8+ years merchant lending, SME lending, business banking or fintech credit sales",
   "Experience managing a lending portfolio of at least ₦2 billion",
   "Strong credit, portfolio and relationship management skills"
  ]
 },
 {
  "id": 32,
  "title": "Teaching Intern, OgunTEACh",
  "company": "Ogun State Government",
  "location": "Ogun State, Nigeria",
  "category": "Education",
  "type": "Internship",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Monthly stipend, amount not stated",
  "deadline": "2026-12-28",
  "posted": "2026-12-07",
  "licence": "Teaching qualification required; TRCN not stated",
  "experience": "Not stated",
  "education": "NCE, education degree, PGDE or relevant technical qualification",
  "summary": "Two-year paid teaching internship in public primary and secondary schools and technical colleges across Ogun State.",
  "description": "Teach in an assigned public school or technical college, with deployment weighted to rural shortage areas. Current OgunTEACh interns must not reapply. NYSC status is not stated in the notice. This is a internship on site role in Ogun State, Nigeria within Education. Day to day, the work centres on teach assigned classes in a public school or technical college; Support learning in shortage subject areas; Take part in programme assessment. Applicants should be ready to evidence nCE with at least Merit, education degree, relevant degree plus PGDE, or relevant technical qualification; Preference subjects include English, Mathematics, Physics, Chemistry and Computer.",
  "responsibilities": [
   "Teach assigned classes in a public school or technical college",
   "Support learning in shortage subject areas",
   "Take part in programme assessment"
  ],
  "requirements": [
   "NCE with at least Merit, education degree, relevant degree plus PGDE, or relevant technical qualification",
   "Preference subjects include English, Mathematics, Physics, Chemistry and Computer",
   "Current OgunTEACh interns are not eligible"
  ],
  "benefits": [
   "Monthly stipend for two years",
   "Possible consideration for full employment afterwards, subject to vacancies and assessment"
  ],
  "applyUrl": "https://diper.ogunstate.gov.ng/ogun-teach",
  "sourceUrl": "https://diper.ogunstate.gov.ng/ogun-teach",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "teaching-intern-ogunteach-ogun-state-government-ynnaph",
  "qualifications": [
   "NCE, education degree, PGDE or relevant technical qualification",
   "Teaching qualification required; TRCN not stated",
   "Not stated",
   "NCE with at least Merit, education degree, relevant degree plus PGDE, or relevant technical qualification",
   "Preference subjects include English, Mathematics, Physics, Chemistry and Computer",
   "Current OgunTEACh interns are not eligible"
  ]
 },
 {
  "id": 33,
  "title": "Resident Internal Control Officer, Ibadan",
  "company": "Moniepoint",
  "location": "Ibadan, Oyo, Nigeria",
  "category": "Finance Accounting Banking",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-11-30",
  "licence": "CBN Microfinance Certification, ACA or ACIB required; ACCA or CFE is an advantage",
  "experience": "Minimum 3 years internal control or internal audit in banking or fintech",
  "education": "Bachelor degree or HND in Accounting, Banking and Finance, Economics or related discipline",
  "summary": "Independent on-site control presence monitoring daily transaction integrity at the Ibadan branch.",
  "description": "Monitor cash, vault, teller, reconciliation, account servicing and electronic channel controls, investigate exceptions and report branch risk trends. This is a full time on site role in Ibadan, Oyo, Nigeria within Finance Accounting Banking. Day to day, the work centres on perform cash, vault, till and petty cash counts; Review transactions, exceptions, reversals and overrides; Verify reconciliations and control accounts. Applicants should be ready to evidence bachelor degree or HND in a relevant discipline; Minimum 3 years internal control or audit experience.",
  "responsibilities": [
   "Perform cash, vault, till and petty cash counts",
   "Review transactions, exceptions, reversals and overrides",
   "Verify reconciliations and control accounts",
   "Conduct surprise checks and investigations",
   "Submit daily, weekly and monthly control reports"
  ],
  "requirements": [
   "Bachelor degree or HND in a relevant discipline",
   "Minimum 3 years internal control or audit experience",
   "Required professional certification as stated",
   "Knowledge of CBN microfinance branch controls"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://job-boards.eu.greenhouse.io/moniepoint/jobs/5054907101",
  "sourceUrl": "https://job-boards.eu.greenhouse.io/moniepoint/jobs/5054907101",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "resident-internal-control-officer-ibadan-moniepoint-mr4jtk",
  "qualifications": [
   "Bachelor degree or HND in Accounting, Banking and Finance, Economics or related discipline",
   "CBN Microfinance Certification, ACA or ACIB required; ACCA or CFE is an advantage",
   "Minimum 3 years internal control or internal audit in banking or fintech",
   "Bachelor degree or HND in a relevant discipline",
   "Minimum 3 years internal control or audit experience",
   "Required professional certification as stated"
  ]
 },
 {
  "id": 34,
  "title": "Autonomous Maintenance Capability Coach",
  "company": "British American Tobacco Nigeria",
  "location": "Ibadan, Oyo, Nigeria",
  "category": "Operations",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-18",
  "licence": "",
  "experience": "3-8 years IWS and Autonomous Maintenance experience",
  "education": "Bachelor degree in Mechanical Engineering or related field",
  "summary": "Build Autonomous Maintenance capability and coach cross-functional deployment teams at the Ibadan factory.",
  "description": "Act as AM Deployment Lead for Ibadan, identify capability gaps, run coaching and workshops, embed standard work processes and maintain qualification evidence. This is a full time on site role in Ibadan, Oyo, Nigeria within Operations. Day to day, the work centres on coordinate AM capability across departmental teams; Support IWS Phase 1 readiness; Coach teams using train-the-trainer methods. Applicants should be ready to evidence bachelor degree in Mechanical Engineering or related field; 3-8 years IWS and Autonomous Maintenance experience.",
  "responsibilities": [
   "Coordinate AM capability across departmental teams",
   "Support IWS Phase 1 readiness",
   "Coach teams using train-the-trainer methods",
   "Identify capability gaps and learning priorities",
   "Maintain learning materials and qualification records"
  ],
  "requirements": [
   "Bachelor degree in Mechanical Engineering or related field",
   "3-8 years IWS and Autonomous Maintenance experience",
   "Coaching and train-the-trainer skills",
   "Diagnostic and problem-solving skills"
  ],
  "benefits": [
   "Market-leading annual performance bonus subject to eligibility",
   "Health plans and transportation support"
  ],
  "applyUrl": "https://careers.bat.com/en/job/ibadan/autonomous-maintenance-capability-coach/1045/47872992960",
  "sourceUrl": "https://careers.bat.com/en/job/ibadan/autonomous-maintenance-capability-coach/1045/47872992960",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "autonomous-maintenance-capability-coach-british-american-tobacco-nigeria-pzw124",
  "qualifications": [
   "Bachelor degree in Mechanical Engineering or related field",
   "3-8 years IWS and Autonomous Maintenance experience",
   "Coaching and train-the-trainer skills",
   "Diagnostic and problem-solving skills"
  ]
 },
 {
  "id": 35,
  "title": "Internal Control Senior, Industrial",
  "company": "HBM Nigeria Plc",
  "location": "Sagamu, Ogun, Nigeria",
  "category": "Finance Accounting Banking",
  "type": "Full time",
  "workMode": "On site",
  "salary": 0,
  "salaryDisplay": "Salary not stated",
  "deadline": null,
  "posted": "2026-12-23",
  "licence": "",
  "experience": "Minimum 3 years relevant experience in advert body; board header says 4-5 years",
  "education": "Graduate in any discipline",
  "summary": "Independent appraisal of industrial and logistics controls at Sagamu.",
  "description": "Plan audit assignments, assess key controls, perform verification procedures, report findings and follow action plans to closure, including logistics and depot controls. This is a full time on site role in Sagamu, Ogun, Nigeria within Finance Accounting Banking. Day to day, the work centres on plan and prepare audit assignments; Define and monitor key controls; Perform audit and verification procedures. Applicants should be ready to evidence graduate in any discipline; Relevant internal audit experience, preferably multinational or Big Four.",
  "responsibilities": [
   "Plan and prepare audit assignments",
   "Define and monitor key controls",
   "Perform audit and verification procedures",
   "Report to management and audit committee",
   "Follow up action plans and special investigations"
  ],
  "requirements": [
   "Graduate in any discipline",
   "Relevant internal audit experience, preferably multinational or Big Four",
   "Process review, testing and sampling skills",
   "Concise report writing"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://hbmngplcnigeria.zohorecruit.com/jobs/Careers/843568000006138029",
  "sourceUrl": "https://hbmngplcnigeria.zohorecruit.com/jobs/Careers/843568000006138029",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "internal-control-senior-industrial-hbm-nigeria-plc-8v8vzn",
  "qualifications": [
   "Graduate in any discipline",
   "Minimum 3 years relevant experience in advert body; board header says 4-5 years",
   "Relevant internal audit experience, preferably multinational or Big Four",
   "Process review, testing and sampling skills",
   "Concise report writing"
  ]
 },
 {
  "id": 36,
  "title": "Programme Manager",
  "company": "REFA, Rethinking Economic Futures for Africa",
  "location": "Remote within Nigeria, Lagos, Oyo, Edo, Ekiti or Abuja",
  "category": "NGO Development",
  "type": "Full time",
  "workMode": "Remote",
  "salary": 250000,
  "salaryDisplay": "₦250,000 to ₦350,000 per month, normally starting towards the lower end",
  "deadline": "2027-01-10",
  "posted": "2026-11-09",
  "licence": "",
  "experience": "Project, programme or event management across several workstreams",
  "education": "Postgraduate degree welcome but not required",
  "summary": "Central operational role across REFA research network, seminars, publications, partnerships, funding and planning.",
  "description": "Work with the Founder to keep the whole programme moving, prepare cluster meetings and policy events, manage publications, develop partnerships and funding proposals, and maintain plans and records. Both application steps must be completed by 10 January 2027. This is a full time remote role in Remote within Nigeria, Lagos, Oyo, Edo, Ekiti or Abuja within NGO Development. Day to day, the work centres on prepare cluster meetings, briefs and decision papers; Plan seminars, policy events and the Annual Assembly; Manage publications and communications pipeline. Applicants should be ready to evidence must live in Lagos, Oyo, Edo, Ekiti or Abuja; Experience managing projects, programmes or events.",
  "responsibilities": [
   "Prepare cluster meetings, briefs and decision papers",
   "Plan seminars, policy events and the Annual Assembly",
   "Manage publications and communications pipeline",
   "Develop partnership and funding proposals",
   "Maintain programme plan, deadlines and records"
  ],
  "requirements": [
   "Must live in Lagos, Oyo, Edo, Ekiti or Abuja",
   "Experience managing projects, programmes or events",
   "Clear writing and confident communication",
   "Reliable internet and availability during Nigerian working hours"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://refahub.org/programme-manager/",
  "sourceUrl": "https://refahub.org/programme-manager/",
  "featured": true,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "programme-manager-refa-rethinking-economic-futures-for-africa-b7life",
  "qualifications": [
   "Postgraduate degree welcome but not required",
   "Project, programme or event management across several workstreams",
   "Must live in Lagos, Oyo, Edo, Ekiti or Abuja",
   "Experience managing projects, programmes or events",
   "Clear writing and confident communication",
   "Reliable internet and availability during Nigerian working hours"
  ]
 },
 {
  "id": 37,
  "title": "Graphic Designer and Visual Content Creator",
  "company": "BusinessCabal",
  "location": "Remote, worldwide",
  "category": "Creative Media Design",
  "type": "Full time, part time or contract",
  "workMode": "Remote",
  "salary": 0,
  "salaryDisplay": "Competitive compensation, amount not stated",
  "deadline": "2027-02-28",
  "posted": "2026-12-22",
  "licence": "",
  "experience": "Demonstrable graphic design and visual communication ability",
  "education": "Accessible design portfolio required",
  "summary": "Create clear visual designs for BusinessCabal articles, social platforms, newsletters and campaigns.",
  "description": "Design carousels, charts, infographics and promotional graphics, maintain brand consistency and build reusable templates while respecting image licensing and factual accuracy. This is a full time, part time or contract remote role in Remote, worldwide within Creative Media Design. Day to day, the work centres on create visuals for articles, social, newsletters and campaigns; Design carousels, charts and infographics; Maintain brand consistency. Applicants should be ready to evidence canva, Figma, Adobe or similar tools; Typography, layout, colour and composition skills.",
  "responsibilities": [
   "Create visuals for articles, social, newsletters and campaigns",
   "Design carousels, charts and infographics",
   "Maintain brand consistency",
   "Build reusable design templates",
   "Prepare assets in platform-appropriate formats"
  ],
  "requirements": [
   "Canva, Figma, Adobe or similar tools",
   "Typography, layout, colour and composition skills",
   "Accessible work portfolio",
   "Attention to detail and reliability"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://businesscabal.com/careers/graphic-designer-visual-content-creator/",
  "sourceUrl": "https://businesscabal.com/careers/graphic-designer-visual-content-creator/",
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "graphic-designer-and-visual-content-creator-businesscabal-r55iu0",
  "qualifications": [
   "Accessible design portfolio required",
   "Demonstrable graphic design and visual communication ability",
   "Canva, Figma, Adobe or similar tools",
   "Typography, layout, colour and composition skills",
   "Accessible work portfolio",
   "Attention to detail and reliability"
  ]
 },
 {
  "title": "Pharmacist",
  "company": "David Umahi Federal University Teaching Hospital (DUFUTH)",
  "location": "Uburu, Ebonyi, Nigeria",
  "category": "Medicine Healthcare Nursing Pharmacy",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "CONHESS 9 (grade stated, amount not stated)",
  "deadline": "2027-01-07",
  "posted": "2026-12-24",
  "licence": "Practising licence where applicable",
  "experience": "Experience years not stated in the advert",
  "education": "Degree in a relevant discipline",
  "summary": "Pharmacist post on CONHESS 9 at the federal teaching hospital in Uburu, Ebonyi State.",
  "description": "David Umahi Federal University Teaching Hospital invited applications for a Pharmacist post under Category D, CONHESS 9, in its 24 December 2026 recruitment advert. The hospital is a tertiary teaching hospital in Uburu. The advert states the qualification and application documents in detail but does not publish a separate duty list for this post, so WorkNaija has not invented responsibilities. Shortlisted candidates will be contacted for examination and interview dates.",
  "responsibilities": [
   "The advert did not publish a separate duty list for this Pharmacist post.",
   "The post is a full-time CONHESS 9 appointment at DUFUTH, Uburu.",
   "Conditions of service are those applicable in the Federal Public Service, as stated in the advert.",
   "Only shortlisted candidates will be contacted for examination and interview."
  ],
  "requirements": [
   "Degree in a relevant discipline",
   "State and Local Government Area of origin stated, with a valid local government identification letter",
   "Detailed CV and photocopies of academic qualifications",
   "Professional certificates and practising licence where applicable",
   "Birth certificate or age declaration",
   "NYSC discharge or exemption certificate where applicable",
   "Letters from three referees addressed to the Chief Medical Director",
   "Do not submit multiple applications; holders of certificates higher than the advert requirement will be disqualified"
  ],
  "qualifications": [
   "Degree in a relevant discipline",
   "Practising licence where applicable",
   "NYSC discharge or exemption certificate where applicable"
  ],
  "benefits": [
   "CONHESS 9 salary grade",
   "Conditions of service applicable in the Federal Public Service",
   "Pension arrangements in accordance with the Pension Reform Act 2014, as reported from the advert"
  ],
  "applyUrl": "mailto:registry.cmd@dufuth.gov.ng",
  "sourceUrl": "https://www.myjobmag.com/job/pharmacist-david-umahi-federal-university-teaching-hospital",
  "id": 38,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "pharmacist-david-umahi-federal-university-teaching-hospital-dufuth"
 },
 {
  "title": "Legal Officer II",
  "company": "Nnamdi Azikiwe University (UNIZIK)",
  "location": "Awka, Anambra, Nigeria",
  "category": "Law Legal",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "CONTISS 08 (grade stated, amount not stated)",
  "deadline": "2027-01-29",
  "posted": "2026-12-18",
  "licence": "Professional certification where required",
  "experience": "Experience years not stated in the advert",
  "education": "Minimum BSc; relevant degree as applicable",
  "summary": "One full-time Legal Officer II appointment in the non-teaching Administrative cadre at Awka Campus, CONTISS 08.",
  "description": "Nnamdi Azikiwe University advertised one Legal Officer II vacancy, reference UNIZIK/2026/NACAD/008, in its non-teaching Administrative cadre at Awka Campus. The official portal states the grade, qualification and computer literacy requirement and checks eligibility automatically against the applicant profile. The portal does not publish a separate duty list for this post, so WorkNaija has not invented responsibilities.",
  "responsibilities": [
   "The official portal did not publish a separate duty list for this Legal Officer II post.",
   "The appointment is full time in the Administrative cadre at Awka Campus on CONTISS 08.",
   "Applications are assessed through the university portal eligibility check, certificate review, shortlisting and interview process."
  ],
  "requirements": [
   "Relevant degree as applicable to the position",
   "Professional certification where required",
   "Computer literacy is compulsory",
   "Eligibility is checked automatically against the applicant profile"
  ],
  "qualifications": [
   "Minimum BSc shown in the eligibility panel",
   "Relevant degree as applicable",
   "Professional certification where required"
  ],
  "benefits": [
   "CONTISS 08 salary grade",
   "Separate benefits were not stated on the official vacancy page. Confirm pension, health cover, leave and allowances with the university before accepting an offer."
  ],
  "applyUrl": "https://careers.unizik.edu.ng/vacancies/legal-officer-ii",
  "sourceUrl": "https://careers.unizik.edu.ng/vacancies/legal-officer-ii",
  "id": 39,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "legal-officer-ii-nnamdi-azikiwe-university-unizik"
 },
 {
  "title": "Data Engineer",
  "company": "QED.ai",
  "location": "Abuja, Nigeria",
  "category": "Tech Software Data AI",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "Salary not stated",
  "deadline": "",
  "posted": "2026-12-16",
  "licence": "",
  "experience": "Programming and database or SQL experience; years not stated",
  "education": "No degree requirement stated",
  "summary": "Build medical data pipelines and analyse national-scale healthcare data for public health programmes.",
  "description": "QED.ai works on public health and food security in Sub-Saharan Africa, building digital and AI infrastructure for epidemiological surveillance, maternal and child health, and control of HIV, TB, malaria and vaccine-preventable diseases. The Abuja Data Engineer helps design data collection, build processing pipelines and present national-scale healthcare data clearly.",
  "responsibilities": [
   "Help design data collection forms",
   "Build medical data processing pipelines",
   "Analyse national-scale healthcare data",
   "Present data clearly through numbers, technology and visualisations"
  ],
  "requirements": [
   "Interest in public health and using data to improve health outcomes",
   "Strong logical reasoning, critical thinking, puzzle solving and attention to detail",
   "Experience with computer programming",
   "Experience with databases and writing SQL queries",
   "Fluency with Excel or Google Sheets and analysing numbers",
   "Clear spoken and written English",
   "Typing speed of at least 35 words per minute",
   "Full-time availability of at least 40 hours per week"
  ],
  "qualifications": [
   "No formal qualification stated; assessed on programming, SQL, spreadsheet and analytical skills",
   "Medicine, human health, basic statistics or monitoring and evaluation experience is an advantage"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer.",
   "Full-time employment of at least 40 hours per week"
  ],
  "applyUrl": "https://jobs.ashbyhq.com/qed-ai/4c424dd9-0a94-4c6f-982a-334a05ef1312",
  "sourceUrl": "https://jobs.ashbyhq.com/qed-ai/4c424dd9-0a94-4c6f-982a-334a05ef1312",
  "id": 40,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "data-engineer-qed-ai"
 },
 {
  "title": "Administrative Officer II",
  "company": "Federal University Oye-Ekiti (FUOYE)",
  "location": "Oye-Ekiti, Ekiti, Nigeria",
  "category": "Government Public Service",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "CONTISS 7 (grade stated, amount not stated)",
  "deadline": "2027-01-12",
  "posted": "2026-12-15",
  "licence": "NYSC discharge certificate required",
  "experience": "Experience years not stated in the advert retrieved",
  "education": "Bachelor degree, minimum Second Class Lower, in Humanities, Law, Social or Management Sciences",
  "summary": "Non-teaching Administrative Officer II post on CONTISS 7 through the FUOYE careers portal.",
  "description": "Federal University Oye-Ekiti advertised Administrative Officer II among its non-teaching vacancies, reference FUOYE/REG/PEO/ADV/04/Vol.2/240, dated 15 December 2026 with applications within four weeks. The advert states the degree, NYSC and computer competence requirements. It does not publish a separate duty list for this post in the text checked, so WorkNaija has not invented responsibilities. Applicants need a device with a working camera and microphone for the portal process.",
  "responsibilities": [
   "The advert text checked did not publish a separate duty list for this Administrative Officer II post.",
   "The appointment is a full-time non-teaching post on CONTISS 7 at FUOYE.",
   "Applications are submitted through the official FUOYE careers portal using a device with camera and microphone."
  ],
  "requirements": [
   "Bachelor degree with at least Second Class Lower from a recognised university",
   "Degree in Humanities, Law, Social Sciences or Management Sciences",
   "NYSC discharge certificate",
   "Competence in office operations and computer packages"
  ],
  "qualifications": [
   "Bachelor degree, minimum Second Class Lower, in Humanities, Law, Social or Management Sciences",
   "NYSC discharge certificate",
   "Computer competence"
  ],
  "benefits": [
   "CONTISS 7 salary grade",
   "Separate benefits were not stated in the advert checked. Confirm pension, health cover, leave and allowances with the university before accepting an offer."
  ],
  "applyUrl": "https://careers.fuoye.edu.ng/",
  "sourceUrl": "https://careers.fuoye.edu.ng/",
  "id": 41,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "administrative-officer-ii-federal-university-oye-ekiti-fuoye"
 },
 {
  "title": "Talent Manager",
  "company": "Dangote Cement Plc",
  "location": "Ibese, Ogun, Nigeria",
  "category": "HR Admin",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "Salary not stated",
  "deadline": "",
  "posted": "2026-12-23",
  "licence": "SPHR or CIPM is an advantage",
  "experience": "Minimum 10 years relevant experience",
  "education": "Bachelor degree plus Master degree in an HR-related discipline",
  "summary": "Lead talent, performance, career management and learning systems at Dangote Cement, Ibese.",
  "description": "The Talent Manager identifies, develops and retains high-performing employees so Dangote Cement Ibese has the talent for its strategic goals, working closely with the Head HAM and department heads on talent management strategy, performance, career management and learning. This is a full time on site role in Ibese, Ogun, Nigeria within HR Admin. Day to day, the work centres on implement talent management policies covering career management, performance management and learning and development; Coordinate the performance management process and communicate approved outcomes; Monitor appraisals and feedback against the agreed schedule. Applicants should be ready to evidence bachelor degree or equivalent in any discipline; Master degree in an HR-related discipline.",
  "responsibilities": [
   "Implement talent management policies covering career management, performance management and learning and development",
   "Coordinate the performance management process and communicate approved outcomes",
   "Monitor appraisals and feedback against the agreed schedule",
   "Drive compliance with the group mentorship system",
   "Coordinate appointments, redeployments, relief assignments and promotions",
   "Collate learning needs aligned to competency requirements and performance gaps",
   "Ensure approved training curricula and plans are adopted",
   "Evaluate third-party training providers and recommend selections"
  ],
  "requirements": [
   "Bachelor degree or equivalent in any discipline",
   "Master degree in an HR-related discipline",
   "Minimum ten years relevant work experience",
   "Strong knowledge of performance management, reward, recognition and retention",
   "Leadership, relationship management, communication and presentation skills",
   "High professionalism and integrity"
  ],
  "qualifications": [
   "Bachelor degree or equivalent",
   "Master degree in an HR-related discipline",
   "SPHR or CIPM is an added advantage"
  ],
  "benefits": [
   "Private health insurance",
   "Paid time off",
   "Training and development"
  ],
  "applyUrl": "https://careers.dangote.com/job/Ibese-DCT-Talent-Manager-Ibes/1368447257",
  "sourceUrl": "https://careers.dangote.com/job/Ibese-DCT-Talent-Manager-Ibes/1368447257",
  "id": 42,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "talent-manager-dangote-cement-plc"
 },
 {
  "title": "Farm Manager",
  "company": "Animal Care Services Konsult Nigeria Limited",
  "location": "Ogere, Ogun, Nigeria",
  "category": "Agriculture",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "Salary not stated",
  "deadline": "2027-01-07",
  "posted": "2026-12-17",
  "licence": "",
  "experience": "Relevant experience required; years not stated",
  "education": "Relevant qualification; level and field not stated",
  "summary": "Run day-to-day livestock farm production, staff, budgets, biosecurity and performance at Ogere.",
  "description": "Animal Care Services Konsult is an agro-allied business in livestock farming, feed milling, technical laboratory services and animal health products. The Farm Manager runs the Ogere farm production operation, improving productivity, cost control and efficiency while enforcing biosecurity and safety standards. This is a full time on site role in Ogere, Ogun, Nigeria within Agriculture. Day to day, the work centres on improve farm productivity, cost control and operational efficiency; Oversee and coordinate day-to-day farm operations; Supervise farm staff, assign duties and monitor performance. Applicants should be ready to evidence relevant qualification; Relevant farm management experience.",
  "responsibilities": [
   "Improve farm productivity, cost control and operational efficiency",
   "Oversee and coordinate day-to-day farm operations",
   "Supervise farm staff, assign duties and monitor performance",
   "Ensure facilities, machinery and equipment are maintained",
   "Manage budgets, inventory, equipment and operational resources",
   "Monitor production, livestock health and feeding programmes",
   "Track performance indicators, report operations and recommend improvements",
   "Enforce biosecurity, health, safety and environmental standards"
  ],
  "requirements": [
   "Relevant qualification",
   "Relevant farm management experience",
   "Ability to supervise staff and manage budgets and inventory",
   "Knowledge of livestock health, feeding and biosecurity practices"
  ],
  "qualifications": [
   "Relevant qualification, level and field not stated in the advert",
   "Relevant experience, years not stated"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "mailto:oawolesi@animalcare-ng.com",
  "sourceUrl": "https://www.jobzilla.ng/jobs/farm-manager-at-animal-care-services-konsult-nigeria-limited-367264",
  "id": 43,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "farm-manager-animal-care-services-konsult-nigeria-limited"
 },
 {
  "title": "Generator Operator",
  "company": "Mikano International Limited",
  "location": "Ogba, Lagos, Nigeria",
  "category": "Energy Oil Gas",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "₦172,000 to ₦250,000 net per month",
  "deadline": "2027-01-30",
  "posted": "2026-12-22",
  "licence": "Trade Test accepted as a qualification route",
  "experience": "Minimum 2 years generator operations",
  "education": "BSc, HND, OND or Trade Test in Mechanical or Electrical Engineering or related discipline",
  "summary": "Operate and maintain diesel and gas generators for uninterrupted power supply in Ogba, Lagos.",
  "description": "Mikano works in power generation, real estate and construction. The Generator Operator keeps diesel and gas generators supplying uninterrupted power, monitors load and fuel systems, troubleshoots faults, responds to outages and keeps accurate operating logs. This is a full time on site role in Ogba, Lagos, Nigeria within Energy Oil Gas. Day to day, the work centres on operate and monitor diesel or gas generators for uninterrupted power; Start, stop and regulate generator systems as operations require; Inspect generators, fuel, oil and cooling systems. Applicants should be ready to evidence bSc, HND, OND or Trade Test in Mechanical or Electrical Engineering or related discipline; Minimum two years generator operations experience.",
  "responsibilities": [
   "Operate and monitor diesel or gas generators for uninterrupted power",
   "Start, stop and regulate generator systems as operations require",
   "Inspect generators, fuel, oil and cooling systems",
   "Detect and troubleshoot faults or irregular performance",
   "Respond promptly to outages and restore supply",
   "Monitor load capacity and prevent overloading",
   "Carry out basic maintenance including oil changes and filter replacement",
   "Keep accurate logs of operations, fuel use and maintenance",
   "Coordinate major repairs with maintenance teams or engineers"
  ],
  "requirements": [
   "BSc, HND, OND or Trade Test in Mechanical or Electrical Engineering or related discipline",
   "Minimum two years generator operations experience",
   "Ability to troubleshoot generator faults and respond to outages",
   "Safe fuel storage and refuelling practice"
  ],
  "qualifications": [
   "BSc, HND, OND or Trade Test in Mechanical or Electrical Engineering or related discipline",
   "Minimum two years generator operations"
  ],
  "benefits": [
   "Leave allowance",
   "HMO",
   "Pension"
  ],
  "applyUrl": "mailto:careers@mikano.com",
  "sourceUrl": "https://www.jobzilla.ng/jobs/generator-operator-at-mikano-international-limited-368500",
  "id": 44,
  "salary": 172000,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "generator-operator-mikano-international-limited"
 },
 {
  "title": "Commercial Manager",
  "company": "Hilton",
  "location": "Abuja, Nigeria",
  "category": "Hospitality Tourism",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "Salary not stated",
  "deadline": "",
  "posted": "2026-12-19",
  "licence": "",
  "experience": "Mid-senior level; years not stated",
  "education": "Education not stated in the advert",
  "summary": "Lead commercial strategy across rooms, events, food and beverage, leisure and spa revenue streams in Abuja.",
  "description": "Hilton is hiring a Commercial Manager in Abuja to lead commercial strategy across Group, Conference and Events, Rooms, Food and Beverage, Leisure and Spa, partnering with General Managers and Finance on pricing, forecasting, demand and profit delivery. This is a full time on site role in Abuja, Nigeria within Hospitality Tourism. Day to day, the work centres on own commercial strategy across Group, Conference and Events, Rooms, Food and Beverage, Leisure and Spa; Partner with General Managers and Finance on revenue, cost of sales, profit and margin targets; Lead revenue management, pricing, rate strategy, demand forecasting and business reviews. Applicants should be ready to evidence passion for hospitality and memorable guest experiences; Integrity and accountable ownership.",
  "responsibilities": [
   "Own commercial strategy across Group, Conference and Events, Rooms, Food and Beverage, Leisure and Spa",
   "Partner with General Managers and Finance on revenue, cost of sales, profit and margin targets",
   "Lead revenue management, pricing, rate strategy, demand forecasting and business reviews",
   "Align sales, marketing, eCommerce and public relations to drive demand",
   "Monitor market trends and competitors and adjust strategy",
   "Build relationships with owners, operators, Hilton teams and external partners",
   "Develop a high-performing team through performance management and recognition"
  ],
  "requirements": [
   "Passion for hospitality and memorable guest experiences",
   "Integrity and accountable ownership",
   "Leadership that inspires others",
   "Teamwork, urgency and discipline",
   "Commercial strategy, pricing and forecasting capability for a mid-senior hotel role"
  ],
  "qualifications": [
   "Education not stated in the advert",
   "Mid-senior commercial leadership experience; years not stated"
  ],
  "benefits": [
   "The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer."
  ],
  "applyUrl": "https://www.linkedin.com/jobs/view/commercial-manager-at-hilton-4504348393",
  "sourceUrl": "https://www.linkedin.com/jobs/view/commercial-manager-at-hilton-4504348393",
  "id": 45,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "commercial-manager-hilton"
 },
 {
  "title": "Process Lead (Non-Mgmt)",
  "company": "British American Tobacco Nigeria",
  "location": "Ibadan, Oyo, Nigeria",
  "category": "Engineering Construction",
  "type": "Full time",
  "workMode": "On site",
  "salaryDisplay": "Salary not stated",
  "deadline": "",
  "posted": "2026-12-17",
  "licence": "",
  "experience": "2 to 4 years production or manufacturing",
  "education": "Bachelor degree in engineering, preferably Production, Process or Manufacturing",
  "summary": "Own centreline, changeover and line-loss systems and coach operating teams in Ibadan.",
  "description": "BAT Nigeria Ibadan needs a Process Lead to build operating teams technical understanding and process control mastery. The role owns Centreline, Changeover and Change Management daily systems, line event data integrity and analytics on line losses. This is a full time on site role in Ibadan, Oyo, Nigeria within Engineering Construction. Day to day, the work centres on own the Centreline Management system, targets, limits and audit frequency; Establish changeover standards for all product SKUs; Analyse line data and prioritise loss elimination using loss trees. Applicants should be ready to evidence bachelor degree in engineering, preferably Production, Process or Manufacturing; Two to four years relevant production or manufacturing experience.",
  "responsibilities": [
   "Own the Centreline Management system, targets, limits and audit frequency",
   "Establish changeover standards for all product SKUs",
   "Analyse line data and prioritise loss elimination using loss trees",
   "Use reliability engineering tools to drive centreline and loss elimination",
   "Own integrity of the Line Event Data System",
   "Lead root-cause problem solving on chronic line losses",
   "Coach teams in structured problem-solving tools",
   "Build team capability in process troubleshooting"
  ],
  "requirements": [
   "Bachelor degree in engineering, preferably Production, Process or Manufacturing",
   "Two to four years relevant production or manufacturing experience",
   "Ability to assimilate technical data and support recommendations",
   "Leadership of a small project team",
   "Strong collaboration and communication skills",
   "Intermediate Microsoft Excel and problem-solving skills"
  ],
  "qualifications": [
   "Bachelor degree in engineering, preferably Production, Process or Manufacturing",
   "Two to four years manufacturing experience"
  ],
  "benefits": [
   "Annual performance bonus subject to eligibility",
   "Health plans",
   "Work-life balance initiatives and transportation support",
   "Flexible holiday plan",
   "Online learning and personalised growth programmes"
  ],
  "applyUrl": "https://careers.bat.com/en/job/ibadan/process-lead-non-mgmt/1045/47847942208",
  "sourceUrl": "https://careers.bat.com/en/job/ibadan/process-lead-non-mgmt/1045/47847942208",
  "id": 46,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "process-lead-non-mgmt-british-american-tobacco-nigeria"
 },
 {
  "title": "Senior Software Engineer (Backend)",
  "company": "Canonical",
  "location": "Remote, Lagos, Nigeria",
  "category": "Remote Worldwide",
  "type": "Full time",
  "workMode": "Remote",
  "salaryDisplay": "Salary not stated; pay by geography, experience and performance",
  "deadline": "",
  "posted": "2026-12-24",
  "licence": "",
  "experience": "Senior, Staff or Lead level; years not stated",
  "education": "Bachelor degree or equivalent in Computer Science, STEM or similar; no-degree route stated",
  "summary": "Senior backend engineer for Canonical Launchpad, remote in EMEA including Nigeria, Python and large-scale web systems.",
  "description": "Canonical, publisher of Ubuntu, is hiring a Senior, Staff or Lead Engineer for Launchpad, its platform for code hosting and review, bug tracking, package building and translations. The engineer architects and refines a mature Python system supporting Ubuntu and other open-source projects, expanding package-building capability and modernising developer workflows.",
  "responsibilities": [
   "Influence design, architecture and feature decisions across distributed teams",
   "Write high-quality API-first Python code with unit tests",
   "Diagnose complex technical challenges and improve performance and reliability",
   "Mentor engineers and lead code reviews",
   "Travel internationally two to four times a year for team and industry events"
  ],
  "requirements": [
   "Proven technical excellence in Python and production-ready code",
   "Experience maintaining large-scale web applications and databases, PostgreSQL an advantage",
   "Understanding of integration, infrastructure and operations in distributed environments",
   "Security-focused development mindset",
   "Familiarity with Ubuntu and Debian or Ubuntu packaging",
   "Leadership, collaboration, curiosity and adaptability"
  ],
  "qualifications": [
   "Bachelor degree or equivalent in Computer Science, STEM or similar field",
   "Canonical states it has hired people without a degree and allows a no-degree entry"
  ],
  "benefits": [
   "Distributed remote work with twice-yearly in-person team sprints",
   "USD 2,000 yearly personal learning and development budget",
   "Annual compensation review and performance-driven bonus or commission",
   "Annual holiday, maternity and paternity leave",
   "Team Member Assistance Program and Wellness Platform",
   "Priority Pass and travel upgrades for long-haul company events"
  ],
  "applyUrl": "https://job-boards.greenhouse.io/canonical/jobs/3142044",
  "sourceUrl": "https://job-boards.greenhouse.io/canonical/jobs/3142044",
  "id": 47,
  "salary": 0,
  "featured": false,
  "verifiedEmployer": true,
  "verifiedDate": "2026-12-26",
  "slug": "senior-software-engineer-backend-canonical"
 }
];

;
/* WorkNaija Daily browser Supabase helper.
   Public config comes from /api/public-config (Vercel env vars). Only the anon
   key ever reaches the browser; Row Level Security is the access control.
   Inserts use return=minimal with client-generated UUIDs so anonymous
   pending_review / private rows never need a public SELECT policy. */
(function () {
  'use strict';

  var configPromise = null;
  var CV_BUCKET = 'cv-uploads';
  var MAX_CV_BYTES = 5 * 1024 * 1024;

  var EMPLOYER_PACKAGES = {
    free: { label: 'Free Basic', amountKobo: 0 },
    featured: { label: 'Featured', amountKobo: 1500000 },
    urgent: { label: 'Urgent', amountKobo: 2500000 },
    branding: { label: 'Employer Branding (monthly)', amountKobo: 5000000 }
  };

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    var bytes = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
  }

  function isUuid(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
  }

  function getConfig() {
    if (!configPromise) {
      configPromise = fetch('/api/public-config', { headers: { Accept: 'application/json' } })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (data && data.configured && data.supabaseUrl && data.supabaseAnonKey) {
            return { configured: true, url: String(data.supabaseUrl).replace(/\/+$/, ''), anonKey: data.supabaseAnonKey };
          }
          return { configured: false, url: null, anonKey: null };
        })
        .catch(function () { return { configured: false, url: null, anonKey: null }; });
    }
    return configPromise;
  }

  function isConfigured() {
    return getConfig().then(function (c) { return c.configured; });
  }

  function headers(config, extra) {
    var h = {
      apikey: config.anonKey,
      Authorization: 'Bearer ' + config.anonKey,
      Accept: 'application/json'
    };
    Object.assign(h, extra || {});
    return h;
  }

  function restError(status, body) {
    var message = (body && (body.message || body.error_description || body.error || body.hint)) || ('Request failed (' + status + ')');
    var err = new Error(message);
    err.status = status;
    err.code = body && body.code;
    err.body = body;
    return err;
  }

  function parseBody(res) {
    return res.text().then(function (text) {
      if (!text) return null;
      try { return JSON.parse(text); } catch (e) { return { message: text }; }
    });
  }

  function restGet(config, path) {
    return fetch(config.url + '/rest/v1/' + path, { headers: headers(config) }).then(function (res) {
      return parseBody(res).then(function (body) {
        if (!res.ok) throw restError(res.status, body);
        return body;
      });
    });
  }

  function restInsert(config, table, payload, options) {
    return fetch(config.url + '/rest/v1/' + table, {
      method: 'POST',
      headers: headers(config, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify(payload),
      keepalive: Boolean(options && options.keepalive)
    }).then(function (res) {
      return parseBody(res).then(function (body) {
        if (!res.ok) throw restError(res.status, body);
        return payload;
      });
    });
  }

  /* Try the richest payload first; if the deployed schema lacks some optional
     columns, PostgREST rejects the whole insert (nothing is written), so it is
     safe to retry with progressively smaller payloads. Any other error
     (RLS, validation, network) is surfaced immediately. */
  function isMissingColumnError(err) {
    return err && (err.code === 'PGRST204' || err.code === '42703' ||
      /column .* does not exist|could not find the .* column/i.test(err.message || ''));
  }

  function insertWithFallbacks(config, table, payloads) {
    var attempt = function (index) {
      return restInsert(config, table, payloads[index]).catch(function (err) {
        if (isMissingColumnError(err) && index + 1 < payloads.length) return attempt(index + 1);
        throw err;
      });
    };
    return attempt(0);
  }

  function requireConfig() {
    return getConfig().then(function (config) {
      if (!config.configured) {
        var err = new Error('Supabase is not configured yet.');
        err.code = 'NOT_CONFIGURED';
        throw err;
      }
      return config;
    });
  }

  /* ---------- Job mapping: database row -> current UI shape ---------- */

  function slugify(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
  }

  function toList(value) {
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    if (!value) return [];
    return String(value).split(/\r?\n|;/).map(function (s) { return s.replace(/^[-•*\s]+/, '').trim(); }).filter(Boolean);
  }

  function dateOnly(value) {
    if (!value) return '';
    return String(value).slice(0, 10);
  }

  function salaryDisplay(row) {
    if (row.salary_display) return row.salary_display;
    if (row.salary_text) return row.salary_text;
    var min = Number(row.salary_min || 0), max = Number(row.salary_max || 0);
    var fmt = function (n) { return '₦' + n.toLocaleString('en-NG'); };
    if (min && max && max !== min) return fmt(min) + ' – ' + fmt(max) + ' per month';
    if (min || max) return fmt(min || max) + ' per month';
    return 'Salary not stated';
  }

  function mapJob(row, categoryNames) {
    var type = row.work_type || row.type || row.employment_type || 'Full time';
    var description = row.description || '';
    var summary = row.summary || (description.length > 220 ? description.slice(0, 217).trim() + '…' : description);
    var category = row.category || row.category_name ||
      (row.category_id && categoryNames ? categoryNames[row.category_id] : '') || 'General Jobs';
    var requirements = toList(row.requirements);
    return {
      id: row.id,
      dbId: isUuid(row.id) ? row.id : null,
      slug: row.slug || slugify(row.title + ' ' + row.company) || String(row.id),
      title: row.title || 'Untitled role',
      company: row.company || 'Employer',
      location: row.location || 'Nigeria',
      category: category,
      type: type,
      workMode: row.work_mode || row.workMode || (/remote/i.test(type) ? 'Remote' : /hybrid/i.test(type) ? 'Hybrid' : 'On site'),
      salary: Number(row.salary_min || row.salary_max || row.salary || 0),
      salaryMax: Number(row.salary_max || row.salary_min || row.salary || 0),
      salaryDisplay: salaryDisplay(row),
      deadline: dateOnly(row.deadline),
      posted: dateOnly(row.posted_at || row.posted),
      licence: row.licence_gate || row.licence || '',
      experience: row.experience || 'See requirements',
      // Keep only the stored Admin choice here. WN_LEVEL.classify/label apply
      // the wording fallback solely when this is blank.
      experienceLevel: row.experience_level || '',
      education: row.education || '',
      summary: summary,
      description: description || summary,
      responsibilities: toList(row.responsibilities).length ? toList(row.responsibilities) : ['The employer did not publish a separate responsibilities list. The role description above is the complete summary checked by WorkNaija.'],
      requirements: requirements.length ? requirements : ['The employer did not publish a separate requirements list. Check the education, experience and licence facts on this page before applying.'],
      benefits: toList(row.benefits).length ? toList(row.benefits) : ['The employer did not state separate benefits in the advert checked by WorkNaija. Confirm pension, health cover, leave and allowances with the employer before accepting an offer.'],
      qualifications: toList(row.qualifications).length ? toList(row.qualifications) : [row.education, row.licence_gate || row.licence].concat(requirements).filter(Boolean),
      howToApply: toList(row.how_to_apply || row.howToApply).length
        ? toList(row.how_to_apply || row.howToApply)
        : ['Open the official employer application page.', 'Complete the application honestly with your real qualifications.', 'Never pay any application fee.'],
      applyUrl: row.apply_url || row.applyUrl || '',
      sourceUrl: row.source_url || row.sourceUrl || row.apply_url || '',
      featured: Boolean(row.featured),
      verifiedEmployer: row.verified_employer !== false && row.verifiedEmployer !== false,
      verifiedDate: dateOnly(row.verified_at || row.verified_date || row.updated_at || row.created_at || row.posted_at),
      legacyId: row.legacy_id || null,
      employmentType: row.employment_type || type,
      verificationNote: row.verification_note || '',
      sourceType: row.source_type || row.sourceType || '',
      domainMismatchReason: row.domain_mismatch_reason || row.domainMismatchReason || '',
      feePosition: row.fee_position || row.feePosition || '',
      applyRouteType: row.apply_route_type || row.applyRouteType || '',
      applyEmail: row.apply_email || row.applyEmail || '',
      applySubject: row.apply_subject || row.applySubject || '',
      foundOnUrl: row.found_on_url || row.foundOnUrl || '',
      contentBasis: row.content_basis || row.contentBasis || '',
      experienceMinYears: row.experience_min_years ?? row.experienceMinYears ?? null,
      experienceMaxYears: row.experience_max_years ?? row.experienceMaxYears ?? null,
      identityConfirmed: Boolean(row.identity_confirmed || row.identityConfirmed),
      employerId: row.employer_id || row.employerId || null,
      employer: row.employer || null,
      status: row.status || 'published'
    };
  }

  function fetchCategoryNames(config) {
    return restGet(config, 'categories?select=id,name')
      .then(function (rows) {
        var map = {};
        (rows || []).forEach(function (r) { map[r.id] = r.name; });
        return map;
      })
      .catch(function () { return {}; });
  }

  function fetchPublishedJobs() {
    return requireConfig().then(function (config) {
      var path = 'jobs?select=*&status=eq.published' +
        '&order=featured.desc,posted_at.desc.nullslast,created_at.desc&limit=200';
      return Promise.all([restGet(config, path), fetchCategoryNames(config)]).then(function (parts) {
        return (parts[0] || []).map(function (row) { return mapJob(row, parts[1]); });
      });
    });
  }

  function fetchPublishedJob(idOrSlug) {
    if (!idOrSlug) return Promise.resolve(null);
    return requireConfig().then(function (config) {
      var filter = isUuid(idOrSlug)
        ? 'id=eq.' + encodeURIComponent(idOrSlug)
        : 'slug=eq.' + encodeURIComponent(idOrSlug);
      return Promise.all([
        restGet(config, 'jobs?select=*&status=eq.published&' + filter + '&limit=1'),
        fetchCategoryNames(config)
      ]).then(function (parts) {
        var row = parts[0] && parts[0][0];
        if (!row) return null;
        var employerFilter = row.employer_id
          ? 'id=eq.' + encodeURIComponent(row.employer_id)
          : 'slug=eq.' + encodeURIComponent(String(row.company || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
        return restGet(config, 'employers?select=id,name,slug,website,careers_url,profile_status,warning_note&' + employerFilter + '&limit=1')
          .then(function (employers) {
            var e = employers && employers[0];
            if (e) row.employer = { id: e.id, name: e.name, slug: e.slug, website: e.website || '', careersUrl: e.careers_url || '', profileStatus: e.profile_status || 'active', warningNote: e.warning_note || '' };
            return mapJob(row, parts[1]);
          })
          .catch(function () { return mapJob(row, parts[1]); });
      }).catch(function (err) {
        if (isMissingColumnError(err)) {
          return fetchPublishedJobs().then(function (jobs) {
            return jobs.find(function (j) { return String(j.id) === String(idOrSlug) || j.slug === idOrSlug; }) || null;
          });
        }
        throw err;
      });
    });
  }

  /* ---------- Analytics events (fire and forget) ---------- */

  var analyticsSeen = {};
  var analyticsLastApply = {};
  var fallbackSessionId = null;

  function analyticsOptedOut() {
    try { return localStorage.getItem('worknaijaAnalyticsOptOut') === '1'; }
    catch (e) { return false; }
  }

  function analyticsSessionId() {
    try {
      var sessionId = sessionStorage.getItem('worknaijaSessionId');
      if (!sessionId) { sessionId = uuid(); sessionStorage.setItem('worknaijaSessionId', sessionId); }
      return sessionId;
    } catch (e) {
      if (!fallbackSessionId) fallbackSessionId = uuid();
      return fallbackSessionId;
    }
  }

  function analyticsSource() {
    var q = new URLSearchParams(location.search);
    var clean = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 60); };
    var ref = clean(q.get('ref'));
    var utm = clean(q.get('utm_source'));
    var explicit = ref || utm || (q.get('s') ? 'whatsapp-share' : '');
    // Explicit tagged link always wins. Saved direct/internal must not hide
    // a later WhatsApp Channel / Status / X / LinkedIn click in this session.
    if (!explicit) {
      try {
        var saved = sessionStorage.getItem('worknaijaSource');
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    var host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    var source = explicit;
    if (source === 'twitter' || source === 't.co') source = 'x';
    if (source === 'google') source = 'google-search';
    if (source === 'whatsapp') source = 'whatsapp-other';
    if (!source) {
      if (/^(x\.com|twitter\.com|t\.co)$/.test(host)) source = 'x';
      else if (/linkedin\.com$/.test(host)) source = 'linkedin';
      else if (/whatsapp\.com$/.test(host)) source = 'whatsapp-other';
      else if (/google\./.test(host)) source = 'google-search';
      else if (/bing\.com$/.test(host)) source = 'bing-search';
      else if (host && host !== location.hostname) source = host.slice(0, 60);
      else source = host ? 'internal' : 'direct';
    }
    var out = { source: source, source_medium: clean(q.get('utm_medium')) || (ref ? 'referral' : ''), campaign: clean(q.get('utm_campaign')), landing_path: location.pathname, referrer_host: host };
    try { sessionStorage.setItem('worknaijaSource', JSON.stringify(out)); } catch (e) {}
    return out;
  }

  function trackEvent(eventType, job, metadata) {
    if (analyticsOptedOut() || /^\/admin/.test(location.pathname)) return Promise.resolve(false);
    var allowed = {page_view:1,job_view:1,apply_click:1,search:1,category_view:1,share_click:1,save_job:1,cv_request_started:1,cv_request_submitted:1,employer_lead:1,post_job_started:1,post_job_submitted:1,report_submitted:1};
    var typeMap = {cv_request:'cv_request_submitted', employer_submission:'post_job_submitted', scam_report:'report_submitted'};
    var type = allowed[eventType] ? eventType : typeMap[eventType];
    if (!type) return Promise.resolve(false);
    var jobKey = job ? String(job.slug || job.dbId || job.id || job.title || '') : '';
    if (type === 'page_view' || type === 'job_view') {
      var seenKey = type + ':' + (type === 'page_view' ? location.pathname : jobKey);
      if (analyticsSeen[seenKey]) return Promise.resolve(false);
      analyticsSeen[seenKey] = 1;
    }
    if (type === 'apply_click') {
      var now = Date.now();
      if (analyticsLastApply[jobKey] && now - analyticsLastApply[jobKey] < 1500) return Promise.resolve(false);
      analyticsLastApply[jobKey] = now;
    }
    return getConfig().then(function (config) {
      if (!config.configured) return false;
      var meta = Object.assign({}, analyticsSource(), {
        page: location.pathname,
        job_title: job ? job.title : undefined,
        company: job ? job.company : undefined,
        static_job_id: job && !job.dbId ? job.id : undefined,
        slug: job ? job.slug : undefined
      }, metadata || {});
      Object.keys(meta).forEach(function (k) { if (meta[k] === undefined) delete meta[k]; });
      var payload = { event_type: type, job_id: job && job.dbId ? job.dbId : null, session_id: analyticsSessionId(), path: location.pathname.slice(0,512), referrer: document.referrer ? document.referrer.slice(0,512) : null, metadata: meta };
      return restInsert(config, 'events', payload, { keepalive: true })
        .then(function () { return true; })
        .catch(function () { return false; });
    }).catch(function () { return false; });
  }

  // One page_view per public page load. Server-rendered job pages carry
  // data-analytics-job attributes so job_view and apply_click are counted
  // on the shared /jobs/<slug> route as well as the older /job page.
  try {
    trackEvent('page_view', null, {});
    var analyticsJobEl = document.querySelector('[data-analytics-job]');
    if (analyticsJobEl) {
      var analyticsJob = {
        dbId: analyticsJobEl.getAttribute('data-job-id') || null,
        id: analyticsJobEl.getAttribute('data-job-id') || null,
        slug: analyticsJobEl.getAttribute('data-job-slug') || '',
        title: analyticsJobEl.getAttribute('data-job-title') || '',
        company: analyticsJobEl.getAttribute('data-job-company') || '',
        applyUrl: analyticsJobEl.getAttribute('data-apply-url') || ''
      };
      if (!isUuid(analyticsJob.dbId)) analyticsJob.dbId = null;
      trackEvent('job_view', analyticsJob, {});
      document.addEventListener('click', function (event) {
        var link = event.target && event.target.closest ? event.target.closest('.applyLink') : null;
        if (link) trackEvent('apply_click', analyticsJob, { apply_url: link.href || analyticsJob.applyUrl });
        var share = event.target && event.target.closest ? event.target.closest('.waShare') : null;
        if (share) trackEvent('share_click', analyticsJob, { share_channel: 'whatsapp' });
      });
    }
  } catch (e) { /* analytics never blocks the page */ }

  /* ---------- CV Studio requests + private storage upload ---------- */

  function safeFileName(name) {
    return String(name || 'cv').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+/, '').slice(0, 80) || 'cv';
  }

  function uploadCvFile(config, requestId, file) {
    var ext = (String(file.name || '').match(/\.(pdf|doc|docx)$/i) || [,'pdf'])[1].toLowerCase();
    var path = 'requests/' + requestId + '/original.' + ext;
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    return fetch(config.url + '/storage/v1/object/' + CV_BUCKET + '/' + encoded, {
      method: 'POST',
      headers: headers(config, {
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'false',
        'cache-control': '3600'
      }),
      body: file
    }).then(function (res) {
      return parseBody(res).then(function (body) {
        if (!res.ok) throw restError(res.status, body);
        return path;
      });
    });
  }

  var CV_PACKAGES = {
    free: { packageType: 'free_basic', purpose: null, amountKobo: 0 },
    premium: { packageType: 'premium_tailored', purpose: 'cv_premium', amountKobo: 300000 },
    application: { packageType: 'application_pack', purpose: 'cv_application_pack', amountKobo: 500000 },
    pack: { packageType: 'application_pack', purpose: 'cv_application_pack', amountKobo: 500000 },
    interview: { packageType: 'interview_prep', purpose: 'cv_interview_prep', amountKobo: 750000 },
    combined: { packageType: 'application_interview_combined', purpose: 'cv_combined', amountKobo: 1000000 }
  };

  function submitCvRequest(input) {
    return requireConfig().then(function (config) {
      var requestId = uuid();
      var file = input.file || null;
      if (file && file.size > MAX_CV_BYTES) throw new Error('CV file is larger than 5MB. Please upload a smaller PDF or DOCX.');
      var pkg = CV_PACKAGES[input.packageKey] || CV_PACKAGES.free;
      var payload = {
        id: requestId,
        contact_name: input.fullName,
        contact_email: String(input.email || '').trim().toLowerCase(),
        profession: input.profession || null,
        package_type: pkg.packageType,
        status: 'queued',
        cv_text: input.cvText || null,
        job_description: input.jobDescription || null,
        target_job_id: isUuid(input.targetJobId) ? input.targetJobId : null,
        original_filename: file ? safeFileName(file.name) : null,
        consent_at: new Date().toISOString(),
        consent_version: 'v1'
      };
      return restInsert(config, 'cv_requests', payload).then(function () {
        var upload = file ? uploadCvFile(config, requestId, file) : Promise.resolve(null);
        return upload.then(function (storagePath) {
          var result = { id: requestId, storagePath: storagePath, payment: null };
          trackEvent('cv_request_submitted', null, { package: pkg.packageType, has_file: Boolean(file) });
          if (!pkg.amountKobo) return result;
          var reference = 'WN-CV-' + requestId.replace(/-/g, '').slice(0, 14).toUpperCase();
          return restInsert(config, 'payments', {
            id: uuid(), payer_name: input.fullName, payer_email: payload.contact_email,
            cv_request_id: requestId, purpose: pkg.purpose, amount_kobo: pkg.amountKobo,
            currency: 'NGN', provider: 'bank_transfer', reference: reference,
            status: 'pending', metadata: { method: 'bank_transfer_manual_review', package_type: pkg.packageType }
          }).then(function () {
            result.payment = { reference: reference, amountKobo: pkg.amountKobo, status: 'pending', provider: 'bank_transfer' };
            return result;
          }).catch(function (err) { result.paymentError = err.message; return result; });
        });
      });
    });
  }

  /* ---------- Employer job submission + manual payment record ---------- */

  function parseSalary(text) {
    var numbers = String(text || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
    if (!numbers) return { min: null, max: null };
    var values = numbers.map(function (n) {
      var v = parseFloat(n);
      if (/k\b/i.test(text) && v < 10000) v *= 1000;
      return Math.round(v);
    }).filter(function (v) { return v >= 1000; });
    if (!values.length) return { min: null, max: null };
    return { min: Math.min.apply(null, values), max: Math.max.apply(null, values) };
  }

  function lookupCategoryId(config, categoryName) {
    if (!categoryName) return Promise.resolve(null);
    return restGet(config, 'categories?select=id&name=eq.' + encodeURIComponent(categoryName) + '&limit=1')
      .then(function (rows) { return rows && rows[0] ? rows[0].id : null; })
      .catch(function () { return null; });
  }

  function submitEmployerJob(input) {
    return requireConfig().then(function (config) {
      var pkg = EMPLOYER_PACKAGES[input.packageKey] || EMPLOYER_PACKAGES.free;
      var packageType = input.packageKey === 'branding' ? 'employer_branding' : (input.packageKey || 'free');
      var purpose = input.packageKey === 'featured' ? 'featured_job' : input.packageKey === 'urgent' ? 'urgent_job' : input.packageKey === 'branding' ? 'employer_branding' : null;
      var jobId = uuid();
      var salary = parseSalary(input.salaryText);
      return lookupCategoryId(config, input.category).then(function (categoryId) {
        if (!categoryId) throw new Error('Please choose a valid job category.');
        var payload = {
          id: jobId, category_id: categoryId, title: input.title, company: input.company,
          location: input.location, work_type: input.workType || 'Full time',
          work_mode: /remote/i.test(input.workType || '') ? 'Remote' : /hybrid/i.test(input.workType || '') ? 'Hybrid' : 'On site',
          salary_min: salary.min, salary_max: salary.max,
          salary_currency: salary.min ? 'NGN' : null, salary_period: salary.min ? 'month' : null,
          salary_display: input.salaryText || 'Salary not stated',
          summary: String(input.description || '').slice(0, 500),
          description: input.description, requirements: input.requirements ? [input.requirements] : [],
          licence_gate: input.licenceGate || null, apply_url: input.applyUrl,
          source_url: input.applyUrl, deadline: input.deadline || null,
          status: 'pending_review', featured: false, urgent: false,
          package_type: packageType, submission_source: 'employer',
          slug: (slugify(input.title + ' ' + input.company) || 'job') + '-' + jobId.slice(0, 8)
        };
        return restInsert(config, 'jobs', payload).then(function () {
          return restInsert(config, 'job_submission_contacts', {
            job_id: jobId, contact_name: input.contactName || null,
            contact_email: String(input.contactEmail || '').trim().toLowerCase(),
            contact_phone: input.contactPhone || null
          }).then(function () {
            var result = { jobId: jobId, packageLabel: pkg.label, amountKobo: pkg.amountKobo, payment: null };
            trackEvent('post_job_submitted', null, { package: packageType });
            if (!pkg.amountKobo) return result;
            var reference = 'WN-' + jobId.replace(/-/g, '').slice(0, 16).toUpperCase();
            return restInsert(config, 'payments', {
              id: uuid(), job_id: jobId, payer_name: input.contactName || null,
              payer_email: String(input.contactEmail || '').trim().toLowerCase(),
              purpose: purpose, amount_kobo: pkg.amountKobo, currency: 'NGN',
              provider: 'bank_transfer', reference: reference, status: 'pending',
              metadata: { company: input.company, method: 'bank_transfer_manual_review', package_type: packageType }
            }).then(function () {
              result.payment = { reference: reference, amountKobo: pkg.amountKobo, status: 'pending', provider: 'bank_transfer' };
              return result;
            }).catch(function (err) { result.paymentError = err.message; return result; });
          });
        });
      });
    });
  }

  /* ---------- Scam reports ---------- */

  function reportScam(job, details, options) {
    options = options || {};
    return requireConfig().then(function (config) {
      var resolveJobId = job && job.dbId ? Promise.resolve(job.dbId) :
        (job && job.slug && !Number.isInteger(Number(job.id)) ?
          restGet(config, 'jobs?select=id&slug=eq.' + encodeURIComponent(job.slug) + '&limit=1')
            .then(function (rows) { return rows && rows[0] ? rows[0].id : null; }) :
        (job && (job.legacyId || Number.isInteger(Number(job.id))) ?
          restGet(config, 'jobs?select=id&legacy_id=eq.' + encodeURIComponent(job.legacyId || job.id) + '&limit=1')
            .then(function (rows) { return rows && rows[0] ? rows[0].id : null; }) : Promise.resolve(null)));
      return resolveJobId.then(function (jobId) {
        if (!jobId) throw new Error('This listing is not in the live database yet, so the report could not be sent.');
        var text = details || ('Scam report for "' + (job ? job.title : 'job') + '" at ' + (job ? job.company : 'employer') + '.');
        var allowedReasons = {scam_fee:1,fake_job:1,expired:1,wrong_apply_link:1,discrimination:1,other:1};
        var payload = { id: uuid(), job_id: jobId, reason: allowedReasons[options.reason] ? options.reason : 'scam_fee', details: text, status: 'open' };
        if (options.reporterEmail) payload.reporter_email = String(options.reporterEmail).trim().toLowerCase();
        return restInsert(config, 'reports', payload).then(function () {
          trackEvent('report_submitted', job, {});
          return { id: payload.id };
        });
      });
    });
  }

  window.WorkNaijaSupabase = {
    getConfig: getConfig,
    isConfigured: isConfigured,
    fetchPublishedJobs: fetchPublishedJobs,
    fetchPublishedJob: fetchPublishedJob,
    trackEvent: trackEvent,
    submitCvRequest: submitCvRequest,
    submitEmployerJob: submitEmployerJob,
    reportScam: reportScam,
    mapJob: mapJob,
    isUuid: isUuid,
    employerPackages: EMPLOYER_PACKAGES,
    cvBucket: CV_BUCKET
  };
})();

;
/* Functioning hamburger menu: toggle, close button, link click,
   outside click, Escape, and resize past the mobile breakpoint.
   Runs after app.js and replaces its bare class toggle so
   aria-expanded, the icon and focus stay truthful. */
(function () {
  var btn = document.getElementById('menu');
  var nav = document.getElementById('mainNav');
  if (!btn || !nav) return;
  var closeBtn = document.getElementById('menuClose');

  function isOpen() { return nav.classList.contains('open'); }
  function setOpen(open, refocus) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    btn.textContent = '☰';
    if (open && closeBtn) closeBtn.focus();
    if (!open && refocus) btn.focus();
  }

  btn.onclick = function () { setOpen(!isOpen(), false); };
  if (closeBtn) closeBtn.onclick = function () { setOpen(false, true); };
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false, false); });
  });
  document.addEventListener('click', function (e) {
    if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) setOpen(false, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 820 && isOpen()) setOpen(false, false);
  });
})();

;
(function(){
const allJobs=window.WORKNAIJA_JOBS||[], expired=j=>Boolean(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date()), jobs=allJobs.filter(j=>!expired(j)), $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nice=v=>v?new Date(v+'T00:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}) :'Deadline not stated';
const status=j=>{const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'').toLowerCase()}catch(e){return ''}};const boards=['myjobmag.com','hotnigerianjobs.com','jobzilla.ng','linkedin.com','indeed.com','glassdoor.com','jobberman.com','ngcareers.com','reliefweb.int','hembarecruiter.com','myngojobs.com','entrylevel.ng'];const ats=['workable.com','greenhouse.io','lever.co','ashbyhq.com','smartrecruiters.com','bamboohr.com','zohorecruit.com','recruitee.com','breezy.hr','workdayjobs.com','avature.net','flair.hr','applytojob.com','simplicant.com','pageuppeople.com','icims.com','jobvite.com','teamtailor.com'];const root=h=>{const p=String(h||'').split('.').filter(Boolean);return p.length<=2?p.join('.'):(p[p.length-1].length===2&&['co','com','org','net','gov','ac','edu'].includes(p[p.length-2])?p.slice(-3).join('.'):p.slice(-2).join('.'))};const inList=(h,l)=>l.some(x=>root(h)===root(x));const src=host(j.sourceUrl||j.applyUrl),app=host(j.applyUrl),found=host(j.foundOnUrl);const d=j.verifiedDate?' · '+nice(j.verifiedDate).replace(/ \d{4}$/,''):'';if(j.feePosition==='requested_held'||(j.employer&&['recheck','scam_warning'].includes(j.employer.profileStatus)))return['Do not apply yet','warn'];if(j.applyRouteType==='third_party_listing'||inList(src,boards)||inList(found,boards))return['Third-party listing checked'+d,'third'];if(j.applyRouteType==='official_portal'||inList(app,ats)||/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$|(^|\.)nhs\.uk$/.test(app))return['Official portal checked'+d,'ok'];return['Employer website checked'+d,'ok']};
const trackerItems=()=>{try{const t=JSON.parse(localStorage.getItem('worknaijaTrackerV1')||'null');return t&&t.items&&typeof t.items==='object'?t.items:null}catch(e){return null}};const savedIds=()=>{const items=trackerItems();if(items)return Object.keys(items).filter(id=>!items[id].external&&(!items[id].stage||items[id].stage==='saved'));try{return [...new Set([].concat(JSON.parse(localStorage.getItem('worknaijaSavedJobs')||'[]'),JSON.parse(localStorage.getItem('wn-saved')||'[]')).map(String))]}catch(e){return[]}};const writeSaved=(set,id,on)=>{try{const items=trackerItems()||{};if(id){if(on)items[id]=Object.assign({},items[id],{stage:'saved',updatedAt:new Date().toISOString()});else if(items[id]&&(!items[id].stage||items[id].stage==='saved'))delete items[id];localStorage.setItem('worknaijaTrackerV1',JSON.stringify({version:1,items}));}localStorage.setItem('worknaijaSavedJobs',JSON.stringify([...set]));localStorage.setItem('wn-saved',JSON.stringify([...set]))}catch(e){}};
const lagosToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'});const deadlineDiff=v=>{if(!v)return null;const a=Date.parse(String(v).slice(0,10)+'T00:00:00Z'),b=Date.parse(lagosToday()+'T00:00:00Z');return Number.isNaN(a)||Number.isNaN(b)?null:Math.round((a-b)/864e5)};const closing48=j=>{const d=deadlineDiff(j&&j.deadline);return d===0||d===1};
const href=j=>j.slug?'/jobs/'+encodeURIComponent(j.slug):'/job?id='+encodeURIComponent(j.id);
const host=j=>{try{return new URL(j.sourceUrl||j.applyUrl).hostname.replace(/^www\./,'')}catch(e){return 'Source not confirmed'}};const initials=name=>{const w=String(name||'Employer').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return ((w[0]?.[0]||'W')+(w[1]?.[0]||w[0]?.[1]||'N')).toUpperCase()};
const ruleClass=j=>['rule-clay','rule-adire','rule-ochre',''][[...String(j.company||j.category||'')].reduce((a,c)=>a+c.charCodeAt(0),0)%4];
const card=j=>{const s=status(j);const saved=savedIds().includes(String(j.id));const pay=/salary not stated/i.test(j.salaryDisplay||'')?'Pay not stated':(j.salaryDisplay||'Pay not stated');const level=window.WN_LEVEL?window.WN_LEVEL.classify(j):'mid';const levelLabel=window.WN_LEVEL?window.WN_LEVEL.label(level):'Mid level';const meta=[j.workMode,j.type].filter((v,i,a)=>v&&!/not stated/i.test(v)&&a.findIndex(x=>String(x).toLowerCase()===String(v).toLowerCase())===i).join(' · ');return `<article class="rmJob ${ruleClass(j)}"><div class="rmJobTop"><span class="rmDeadline${closing48(j)?' rmClosing48':''}">${j.deadline?'Closes '+esc(nice(j.deadline).replace(/ \d{4}$/,'')):'No closing date'}${closing48(j)?' · 48 hours':''}</span><button type="button" class="rmSave${saved?' saved':''}" data-rm-save="${esc(j.id)}" aria-pressed="${String(saved)}" aria-label="${saved?'Remove saved job':'Save job'}: ${esc(j.title)}">${saved?'♥':'♡'}</button></div><div class="rmBrand"><span class="rmMark" aria-hidden="true">${esc(initials(j.company))}</span><p class="rmCompany">${esc(j.company)}</p></div><h3><a href="${href(j)}">${esc(j.title)}</a></h3><p class="rmMeta"><span class="rmLevel rmLevel-${level}">${esc(levelLabel)}</span>${meta?' · '+esc(meta):''}</p>${'<p class="cardStatus cardStatus-'+s[1]+'">'+esc(s[0])+'</p>'}<div class="rmJobFoot"><div><p class="rmPay${pay==='Pay not stated'?' muted':''}">${esc(pay)}</p><p class="rmPlace">${esc(j.location)}</p></div><a class="btn rmView" href="${href(j)}" aria-label="View job: ${esc(j.title)}">View job</a></div></article>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-rm-save]');if(!b)return;const id=String(b.dataset.rmSave);const set=new Set(savedIds());set.has(id)?set.delete(id):set.add(id);const on=set.has(id);writeSaved(set,id,on);b.classList.toggle('saved',on);b.textContent=on?'♥':'♡';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'Remove saved job: ':'Save job: ')+(b.getAttribute('aria-label')||'').replace(/^(Remove saved job|Save job): /,''));window.dispatchEvent(new CustomEvent('wn-saved-changed',{detail:{id:id,saved:on,count:set.size}}));});
const text=j=>[j.title,j.company,j.location,j.category,j.type,j.workMode,j.experience,j.education,j.licence,(j.requirements||[]).join(' '),(j.qualifications||[]).join(' ')].join(' ').toLowerCase();
/* Filters — Preview A find faster */
let jobsLive=jobs.slice();
const locSel=$('#rmLocation'),catSel=$('#rmCategory');
const SYN=[[/\bcustomer care\b|\bcall cent(?:er|re)\b|\bcustomer support\b/g,'customer service'],[/\bawaiting nysc\b|\bnysc awaiting\b/g,'nysc graduate trainee intern entry'],[/\bgraduate trainee\b|\bmanagement trainee\b/g,'graduate trainee management trainee intern'],[/\bremote nigeria\b|\bnigeria remote\b|\bremote in nigeria\b/g,'remote nigeria'],[/\bhr\b/g,'human resources hr admin'],[/\bbd\b/g,'business development sales'],[/\bea\b/g,'executive assistant admin'],[/\bva\b/g,'virtual assistant admin remote']];
const expand=q=>{let s=' '+q.toLowerCase().trim()+' ';SYN.forEach(([re,rep])=>{s=s.replace(re,' '+rep+' ')});return s.trim().split(/\s+/).filter(Boolean)};
const jobText=j=>text(j)+' '+(j.summary||'')+' '+(j.description||'').slice(0,600);
function kwMatch(j,kw){if(!kw)return true;const t=jobText(j).toLowerCase();const terms=expand(kw);if(/remote/.test(kw)&&/nigeria/.test(kw))return /remote/.test((j.workMode+' '+j.location+' '+j.type).toLowerCase())&&/nigeria|lagos|abuja|ibadan|ogun/.test(j.location.toLowerCase());if(/nysc/.test(kw))return /nysc|graduate trainee|management trainee|intern|entry.level|junior/.test(t)&&!/completed nysc|post.nysc|including nysc/.test(t);return terms.some(term=>t.includes(term))&&terms.filter(term=>t.includes(term)).length>=Math.min(2,terms.length)}
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=0;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
function didYouMean(kw){if(!kw||kw.length<4)return'';const words=[...new Set(jobsLive.flatMap(j=>(j.title+' '+j.company+' '+j.category).toLowerCase().split(/[^a-z]+/)).filter(w=>w.length>3))];let best='',score=3;words.forEach(w=>{const s=lev(kw.split(/\s+/)[0],w);if(s<score){score=s;best=w}});return score<=2&&best!==kw?best:''}
function buildOptions(){const levelSel=$('#rmExp');if(levelSel){const cur=levelSel.value;const count=v=>jobsLive.filter(j=>(window.WN_LEVEL?window.WN_LEVEL.classify(j):'mid')===v).length;levelSel.innerHTML='<option value="">All levels ('+jobsLive.length+')</option><option value="entry">Entry level ('+count('entry')+')</option><option value="experienced-junior">Experienced junior ('+count('experienced-junior')+')</option><option value="mid">Mid level ('+count('mid')+')</option><option value="senior">Senior ('+count('senior')+')</option>';levelSel.value=cur}
if(locSel){const cur=locSel.value;const places=['Lagos','Ibadan','Ogun','Abuja','Remote Nigeria'];const extra=[...new Set(jobsLive.flatMap(j=>j.location.split(',').map(x=>x.trim()).filter(x=>x&&!/^Nigeria$|^United Kingdom$/.test(x))))].sort().filter(v=>!places.includes(v));locSel.innerHTML='<option value="">All locations</option>'+[...places,...extra].map(v=>`<option${v===cur?' selected':''}>${esc(v)}</option>`).join('')}
 if(catSel){const cur=catSel.value;const all=(window.WORKNAIJA_CATEGORIES||[]).map(c=>c.name);const extra=[...new Set(jobsLive.map(j=>j.category))].filter(v=>!all.includes(v));catSel.innerHTML='<option value="">All industries</option>'+[...all,...extra].filter(v=>jobsLive.some(j=>j.category===v)).map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)} (${jobsLive.filter(j=>j.category===v).length})</option>`).join('')}}
function salaryBand(j,band){if(!band)return true;if(band==='stated')return !/not stated/i.test(j.salaryDisplay||'');const numeric=jobsLive.filter(x=>Number(x.salary)>0).length;if(!(numeric>=10&&numeric/jobsLive.length>=0.25))return true;if(band==='unstated')return /not stated/i.test(j.salaryDisplay||'');const n=Number(j.salary||0);if(!n)return false;const[a,b]=band.split('-').map(Number);return n>=a&&(!b||n<=b)}
function years(j){const m=String(j.experience||'').match(/(\d+)\s*(?:\+|years?|yrs?)/i);return m?Number(m[1]):null}
function qualMatch(j,q){const e=String(j.education||'').toLowerCase();if(q==='bachelor')return /bachelor|b\.ed|first degree|university degree|degree-level/.test(e);if(q==='master')return /master|advanced.*degree|postgraduate/.test(e);if(q==='phd')return /phd|doctorate/.test(e);if(q==='diploma')return /diploma|ond|hnd|nysc|ged/.test(e);if(q==='degree')return /degree|bachelor|master|phd|b\.ed/.test(e);return true}
function expMatch(j,x){if(['entry','experienced-junior','mid','senior'].includes(x))return (window.WN_LEVEL?window.WN_LEVEL.classify(j):'mid')===x;const y=years(j),t=(j.title+' '+j.experience+' '+jobText(j)).toLowerCase();if(x==='graduate')return /graduate trainee|management trainee|intern|junior|entry.level/.test(t)&&(y===null||y<=2);if(x==='awaiting-nysc')return /graduate trainee|management trainee|intern|entry.level|junior/.test(t)&&!/completed nysc|post.nysc|including nysc|serving corps/.test(t)&&(y===null||y<=2);if(x==='entry')return /junior|entry.level|intern|assistant|officer/.test(t)&&(y===null||y<=2);if(x==='junior')return /junior|entry.level|intern/.test(t);if(x==='experienced')return (y!==null&&y>=2)||/senior|lead|manager|head/.test(t);if(x==='senior')return /senior|head|director|lead|manager/.test(t)||(y!==null&&y>=5);const n=parseInt(x,10);return !Number.isNaN(n)&&y!==null&&y<=n}
function modeMatch(j,m){const type=String(j.type||'').toLowerCase(),mode=String(j.workMode||'').toLowerCase();if(m==='full-time')return type==='full time'||type==='full-time';if(m==='contract')return type==='contract';if(m==='remote')return mode.includes('remote')||type==='remote';if(m==='hybrid')return mode.includes('hybrid');if(m==='on site')return /on site|based|office/.test(mode);return true}
function locMatch(j,loc){if(!loc)return true;const s=(j.location+' '+j.workMode).toLowerCase();if(loc==='Remote Nigeria')return /remote/.test(s)&&/nigeria|lagos|abuja|ibadan|ogun/.test(s);if(loc==='Ogun')return /ogun|sagamu|abeokuta|ibese|ogere/.test(s);if(loc==='Ibadan')return /ibadan|oyo/.test(s);return j.location.split(',').map(x=>x.trim()).includes(loc)||s.includes(loc.toLowerCase())}
const FIELDS=[['rmKeyword','q','Search'],['rmLocation','loc','Place'],['rmCategory','cat','Category'],['rmSalary','sal','Salary'],['rmQual','qual','Qualification'],['rmExp','exp','Level'],['rmMode','mode','Work type'],['rmDeadline','dead','Closing'],['rmNysc','nysc','NYSC'],['rmLicence','lic','Licence'],['rmSort','sort','Sort']];
let edition='';
function state(){const o={};FIELDS.forEach(([id,key])=>{const el=document.getElementById(id);o[key]=el?el.value:''});o.edition=edition;return o}
function applyState(o){FIELDS.forEach(([id,key])=>{const el=document.getElementById(id);if(el&&o[key]!=null)el.value=o[key]});edition=o.edition||''}
function matches(j,o,skip){return (skip==='q'||kwMatch(j,(o.q||'').trim().toLowerCase()))&&(skip==='loc'||locMatch(j,o.loc))&&(skip==='cat'||!o.cat||j.category===o.cat)&&(skip==='sal'||salaryBand(j,o.sal))&&(skip==='qual'||qualMatch(j,o.qual))&&(skip==='exp'||!o.exp||expMatch(j,o.exp))&&(skip==='mode'||modeMatch(j,o.mode))&&(skip==='dead'||!o.dead||(()=>{const d=deadlineDiff(j.deadline);return d!==null&&d>=0&&d<Number(o.dead)})())&&(skip==='nysc'||!o.nysc||(o.nysc==='mentioned'?/nysc/.test(jobText(j).toLowerCase()):/graduate trainee|management trainee|entry.level|junior|intern/.test((j.title+' '+j.experience).toLowerCase())&&(years(j)===null||years(j)<=2)))&&(skip==='lic'||!o.lic||(o.lic==='stated'?Boolean(j.licence):!j.licence))&&(skip==='edition'||!o.edition||(o.edition==='48h'?closing48(j):o.edition==='closing'?Boolean(j.deadline)&&deadlineDiff(j.deadline)>=0:o.edition==='today'?j.verifiedDate===new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'}):true))}
function sorted(list,o){const arr=list.slice();if(o.sort==='closing'||o.edition==='closing'||o.edition==='48h')arr.sort((a,b)=>(a.deadline||'9999')<(b.deadline||'9999')?-1:1);else if(o.sort==='salary')arr.sort((a,b)=>(!/not stated/i.test(b.salaryDisplay||''))-(!/not stated/i.test(a.salaryDisplay||''))||String(b.verifiedDate||'').localeCompare(String(a.verifiedDate||'')));else arr.sort((a,b)=>String(b.verifiedDate||b.posted||'').localeCompare(String(a.verifiedDate||a.posted||'')));return arr}
function syncUrl(o){try{const u=new URL(location.href);FIELDS.forEach(([,key])=>{if(o[key]&&!(key==='sort'&&o[key]==='newest'))u.searchParams.set(key,o[key]);else u.searchParams.delete(key)});if(o.edition)u.searchParams.set('edition',o.edition);else u.searchParams.delete('edition');history.replaceState(null,'',u.pathname+(u.search?u.search:''))}catch(e){}}
function runFilters(){const out=$('#rmFilterResults');if(!out)return;const o=state();const list=sorted(jobsLive.filter(j=>matches(j,o)),o);
 const count=$('#rmFilterCount');if(count){count.setAttribute('aria-live','polite');count.textContent=list.length+' of '+jobsLive.length+' current listings match. Expired listings are excluded.'}
 const chips=$('#rmActiveFilters');if(chips){const active=FIELDS.filter(([id,key])=>o[key]&&!(key==='sort'&&o[key]==='newest')).map(([id,key,label])=>`<button type="button" class="rmChip" data-rm-clear="${key}" aria-label="Remove ${esc(label)} filter">${esc(label)}: ${esc(key==='exp'&&window.WN_LEVEL?window.WN_LEVEL.label(o[key]):o[key])} ×</button>`);if(o.edition)active.push(`<button type="button" class="rmChip" data-rm-clear="edition">${o.edition==='48h'?'Closing in 48 hours':o.edition==='closing'?'Closing soon':'Checked today'} ×</button>`);chips.innerHTML=active.length?active.join('')+'<button type="button" class="rmChip rmChipClear" data-rm-clear="all">Clear all</button>':''}
 document.querySelectorAll('[data-rm-edition]').forEach(b=>{b.classList.toggle('active',(b.dataset.rmEdition||'')===edition);b.setAttribute('aria-pressed',String((b.dataset.rmEdition||'')===edition));if(b.dataset.rmEdition==='48h')b.textContent='Closing in 48 hours ('+jobsLive.filter(closing48).length+')'});
 const show=$('#rmShowJobs');if(show)show.textContent='Show '+list.length+' job'+(list.length===1?'':'s');
 if(list.length){out.innerHTML=list.map(card).join('')}else{const sugg=FIELDS.filter(([,key])=>o[key]&&key!=='sort').map(([,key,label])=>({key,label,n:jobsLive.filter(j=>matches(j,o,key)).length})).filter(x=>x.n>0);const dym=didYouMean((o.q||'').trim().toLowerCase());out.innerHTML='<div class="rmNote rmZero"><h3>No current job matches all of that.</h3><p>We will not fill this with old or fake jobs. Try removing one filter:</p>'+(sugg.length?sugg.map(s=>`<button type="button" class="rmChip" data-rm-clear="${s.key}">Remove ${esc(s.label)} · ${s.n} job${s.n===1?'':'s'}</button>`).join(' '):'<button type="button" class="rmChip" data-rm-clear="all">Clear all filters</button>')+(dym?`<p>Did you mean <button type="button" class="rmChip" data-rm-dym="${esc(dym)}">${esc(dym)}</button>?</p>`:'')+'<p><a href="/jobs?edition=48h">See closing in 48 hours</a> · <a href="/jobs?edition=closing">See closing soon</a> · <a href="/jobs">See newest checked</a> · <a href="/categories">Browse categories</a></p></div>'}
 syncUrl(o)}
document.addEventListener('click',e=>{const c=e.target.closest('[data-rm-clear]');if(c){const k=c.dataset.rmClear;if(k==='all'){applyState({sort:'newest'})}else if(k==='edition'){edition=''}else{const f=FIELDS.find(x=>x[1]===k);const el=f&&document.getElementById(f[0]);if(el)el.value=k==='sort'?'newest':''}runFilters();return}
 const d=e.target.closest('[data-rm-dym]');if(d){const el=$('#rmKeyword');if(el)el.value=d.dataset.rmDym;runFilters();return}
 const ed=e.target.closest('[data-rm-edition]');if(ed){edition=ed.dataset.rmEdition||'';runFilters();return}
 const show=e.target.closest('#rmShowJobs');if(show){document.querySelector('.rmFilters')?.classList.toggle('rmFiltersOpen');$('#rmFilterResults')?.scrollIntoView({behavior:'smooth',block:'start'})}});
FIELDS.forEach(([id])=>document.getElementById(id)?.addEventListener(id==='rmKeyword'?'input':'change',runFilters));
try{const params=new URLSearchParams(location.search);const init={};FIELDS.forEach(([,key])=>{if(params.get(key))init[key]=params.get(key)});init.edition=params.get('edition')||'';applyState(init)}catch(e){}
buildOptions();runFilters();
try{const y=sessionStorage.getItem('wnJobsScroll');if(y&&location.pathname==='/jobs'){sessionStorage.removeItem('wnJobsScroll');setTimeout(()=>scrollTo(0,Number(y)||0),50)}document.addEventListener('click',e=>{if(e.target.closest('#rmFilterResults a'))sessionStorage.setItem('wnJobsScroll',String(scrollY))})}catch(e){}
if(window.WorkNaijaSupabase&&window.WorkNaijaSupabase.fetchPublishedJobs&&$('#rmFilterResults')){window.WorkNaijaSupabase.fetchPublishedJobs().then(dbJobs=>{if(dbJobs&&dbJobs.length){jobsLive=dbJobs.filter(j=>!expired(j));buildOptions();runFilters()}}).catch(()=>{})}

/* Graduate NYSC */
const grad=jobs.filter(j=>/junior|entry.level|intern/i.test(j.title)&&(years(j)===null||years(j)<=1));
const gn=$('#rmGraduate');if(gn)gn.innerHTML=grad.length?grad.map(card).join(''):'<p class="rmNote">No graduate listing in the current checked set.</p>';
const gc=$('#rmGraduateCount');if(gc)gc.textContent=grad.length+' early-career listing'+(grad.length===1?'':'s')+' in the current checked set. There is no confirmed NYSC placement here unless an employer states it. A management trainee role requiring two years including NYSC is not presented as an awaiting-deployment placement.';
/* Government tracker */
const gov=jobs.filter(j=>j.category==='Government Public Service'||/kaduna state|zamfara state|federal|state government/i.test(j.company+' '+j.location));
const gv=$('#rmGov');if(gv)gv.innerHTML=gov.length?gov.map(card).join(''):'<p class="rmNote">No government listing in the current set.</p>';
/* Saved jobs, device only */
const savedWrap=$('#rmSaved');
if(savedWrap){const savedList=savedIds();
 const saved=jobs.filter(j=>savedList.includes(String(j.id)));
 savedWrap.innerHTML=saved.length?saved.map(card).join(''):'<p class="rmNote">No jobs saved in this browser yet. Open a listing and tap Save job. Saved jobs are not synced to an account.</p>';}
/* Job match */
$('#rmMatchForm')?.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const skills=String(f.skills||'').toLowerCase().split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
 const scored=jobs.map(j=>{const t=text(j);let score=0,possible=0;const why=[],gap=[];
  const m=window.WN_SKILL_MATCH?window.WN_SKILL_MATCH.matchSkills(skills,t):{exact:skills.filter(s=>t.includes(s)),related:[]};const hits=m.exact;
  if(skills.length){possible+=40;if(hits.length){score+=Math.min(40,hits.length*15);why.push('Your stated skills appear in the advert: '+hits.join(', '))}if(m.related.length){score+=Math.min(15,m.related.length*6);why.push('Related wording in the advert: '+m.related.map(r=>r.skill+' / '+r.advertTerm).join(', ')+'. Related wording is not proof of the same skill')}if(!hits.length&&!m.related.length)gap.push('None of your listed skills or named related terms appear in the advert')}
  if(f.location){possible+=20;if(j.location.toLowerCase().includes(String(f.location).toLowerCase())){score+=20;why.push('Location matches '+f.location)}else gap.push('Location is '+j.location+', not '+f.location)}
  if(f.qualification){possible+=20;if(t.includes(String(f.qualification).toLowerCase())){score+=20;why.push('Qualification wording matches: '+f.qualification)}else gap.push('Advert asks: '+(j.education||'qualification not stated'))}
  const nyscText=/nysc/.test(t);
  if(f.nysc){possible+=10;if(nyscText){why.push('NYSC is mentioned by the employer; read the exact requirement');if(/completed|including nysc/i.test(t)&&/awaiting|serving/i.test(f.nysc))gap.push('Advert wording suggests completed NYSC or experience including NYSC, which may not fit your status: '+f.nysc);else score+=10}else gap.push('NYSC not mentioned in the advert, so eligibility for your status ('+f.nysc+') is unconfirmed')}
  if(f.salary){possible+=10;if(Number(j.salary)>=Number(f.salary)){score+=10;why.push('Stated naira salary meets your minimum')}else gap.push('Salary is “'+(j.salaryDisplay||'not stated')+'”, so a naira minimum cannot be confirmed from this advert')}
  if(j.licence)gap.push('Licence gate: '+j.licence);
  const pct=possible?Math.round(score/possible*100):0;const band=!possible?'Add skills or preferences':pct>=70?'Strong wording match':pct>=45?'Possible match':'Weak wording match';
  return{j,score:pct,band,possible,why,gap}}).filter(x=>x.possible!==0).sort((a,b)=>b.score-a.score).slice(0,5);
 const mr=$('#rmMatchResults');mr.setAttribute('aria-live','polite');mr.innerHTML=scored.map(x=>`<article class="rmJob rmMatch"><div class="rmMatchScore">${esc(x.band)}<small>${x.score}% of the checks you supplied</small></div><h3><a href="${href(x.j)}">${esc(x.j.title)}</a></h3><p><b>${esc(x.j.company)}</b> · ${esc(x.j.location)}</p><p>${esc(x.j.salaryDisplay||'Salary not stated')} · ${x.j.deadline?'Deadline '+esc(nice(x.j.deadline)):'Deadline not stated'}</p><b>Why</b><ul>${x.why.map(v=>`<li>${esc(v)}</li>`).join('')||'<li>Base relevance only</li>'}</ul><b>Check or missing</b><ul>${x.gap.map(v=>`<li>${esc(v)}</li>`).join('')}</ul><a class="btn" href="${href(x.j)}">View job →</a></article>`).join('')+'<p class="rmNote rmWide">Score method: only checks you supplied count. Exact skill words, named related terms at lower weight, location, qualification wording, NYSC status and stated naira salary. Expired listings are excluded. Related wording is not proof of the same skill. The score is not a promise of shortlisting.</p>'});
})();

;(()=>{const f=document.getElementById('job-alerts');if(!f)return;const msg=document.getElementById('jobAlertsMsg');const q=new URLSearchParams(location.search);
if(q.get('confirmed'))msg.textContent='Confirmed. Your job alerts are on.';
if(q.get('unsubscribed'))msg.textContent='Unsubscribed. No more job alerts.';
const title=()=>{const loc=document.getElementById('rmLocation'),cat=document.getElementById('rmCategory');const l=loc&&loc.value?loc.options[loc.selectedIndex].text:'';const c=cat&&cat.value?cat.options[cat.selectedIndex].text:'';document.getElementById('jobAlertsTitle').textContent=[l,c].filter(Boolean).join(' ')+(l||c?' jobs by email':'Jobs by email')};
['rmLocation','rmCategory'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('change',title)});title();
f.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(f);const email=String(fd.get('email')||'').trim();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg.textContent='Type a valid email address.';return}
msg.textContent='Sending confirm email...';
try{const r=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,consent:true,preferences:{location:document.getElementById('rmLocation')?.value||'',category:document.getElementById('rmCategory')?.value||'',frequency:fd.get('frequency')||'daily'}})});const d=await r.json().catch(()=>({}));msg.textContent=d.message||d.error||'Try again.'}catch{msg.textContent='Alerts are not switched on yet.'}})})();

;
/* WorkNaija Application Tracker: no login, device only.
   Extends Saved Jobs. Storage: worknaijaTrackerV1 plus the existing
   saved keys (worknaijaSavedJobs / wn-saved) kept in sync for hearts/dock. */
(function (root) {
  'use strict';
  var STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
  var LABELS = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' };

  function cleanItem(raw, fallbackStage) {
    raw = raw || {};
    var stage = STAGES.indexOf(raw.stage) >= 0 ? raw.stage : (fallbackStage || 'saved');
    var item = { stage: stage, notes: String(raw.notes || ''), deadline: String(raw.deadline || ''),
      addedAt: raw.addedAt || null, updatedAt: raw.updatedAt || null };
    if (raw.external && typeof raw.external === 'object') {
      item.external = { title: String(raw.external.title || ''), company: String(raw.external.company || ''),
        location: String(raw.external.location || ''), category: String(raw.external.category || ''),
        url: String(raw.external.url || '') };
    }
    return item;
  }
  /* Merge existing saved ids (both old keys) into tracker items.
     Existing tracker entries keep their stage/notes; new saved ids enter as Saved. */
  function mergeSaved(items, savedIds) {
    var out = {};
    Object.keys(items || {}).forEach(function (id) { out[String(id)] = cleanItem(items[id]); });
    (savedIds || []).forEach(function (id) {
      id = String(id);
      if (!out[id]) out[id] = cleanItem({}, 'saved');
    });
    return out;
  }
  function stageCounts(items) {
    var counts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    Object.keys(items || {}).forEach(function (id) { counts[cleanItem(items[id]).stage]++; });
    return counts;
  }
  function lagosToday(now) {
    return (now || new Date()).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
  }
  function deadlineDiffDays(deadline, now) {
    if (!deadline) return null;
    var a = Date.parse(String(deadline).slice(0, 10) + 'T00:00:00Z');
    var b = Date.parse(lagosToday(now) + 'T00:00:00Z');
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    return Math.round((a - b) / 86400000);
  }
  function isClosing48(deadline, now) {
    var d = deadlineDiffDays(deadline, now);
    return d === 0 || d === 1;
  }
  var api = { STAGES: STAGES, LABELS: LABELS, cleanItem: cleanItem, mergeSaved: mergeSaved,
    stageCounts: stageCounts, deadlineDiffDays: deadlineDiffDays, isClosing48: isClosing48 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WN_TRACKER = api;
  if (typeof document === 'undefined') return;

  var wrap = document.getElementById('rmSaved');
  if (!wrap) return;
  var jobs = root.WORKNAIJA_JOBS || [];
  var byId = {};
  jobs.forEach(function (j) { byId[String(j.id)] = j; });
  var KEY = 'worknaijaTrackerV1';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var read = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var savedIds = function () {
    return Array.from(new Set([].concat(read('worknaijaSavedJobs', []), read('wn-saved', [])).map(String)));
  };
  var store = read(KEY, {});
  var items = mergeSaved(store && store.items, savedIds());
  var activeStage = 'saved';

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 1, items: items }));
      /* Saved keys mirror the Saved stage only, so hearts, the Saved
         filter and the dock badge always match the Saved tab count.
         Applied/interview/offer/rejected jobs stay in the tracker
         without inflating the saved count. */
      var ids = Object.keys(items).filter(function (id) {
        return !items[id].external && items[id].stage === 'saved';
      });
      localStorage.setItem('worknaijaSavedJobs', JSON.stringify(ids));
      localStorage.setItem('wn-saved', JSON.stringify(ids));
    } catch (e) { /* storage full/blocked: tracker still works this visit */ }
    try { window.dispatchEvent(new CustomEvent('wn-saved-changed')); } catch (e) { /* older browser: dock refreshes on next page */ }
  }
  function nice(v) {
    return v ? new Date(v + 'T00:00:00').toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }
  function deadlineOf(id, item) {
    if (item.deadline) return item.deadline;
    var j = byId[id];
    return (j && j.deadline) || '';
  }
  function view(id, item) {
    if (item.external) return item.external;
    var j = byId[id];
    if (j) return { title: j.title, company: j.company, location: j.location, category: j.category,
      url: j.slug ? '/jobs/' + encodeURIComponent(j.slug) : '/job?id=' + encodeURIComponent(j.id), job: j };
    return { title: 'Saved listing no longer on WorkNaija', company: '', location: '', category: '', url: '' };
  }
  function card(id) {
    var item = items[id], v = view(id, item), dl = deadlineOf(id, item);
    var expired = dl && new Date(dl + 'T23:59:59+01:00') < new Date();
    var opts = STAGES.map(function (s) {
      return '<option value="' + s + '"' + (s === item.stage ? ' selected' : '') + '>' + LABELS[s] + '</option>';
    }).join('');
    var cv = v.job
      ? '<button type="button" class="trkLink" data-trk-cv="' + esc(id) + '">Check CV</button>' +
        '<button type="button" class="trkLink" data-trk-interview="' + esc(id) + '">Practise interview</button>'
      : '<a class="trkLink" href="/cv-studio#instant-match">Check CV</a>' +
        '<a class="trkLink" href="/prepare-interview#practice">Practise interview</a>';
    return '<article class="trkCard">' +
      '<div class="trkMain"><h3>' + (v.url ? '<a href="' + esc(v.url) + '"' + (item.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(v.title) + '</a>' : esc(v.title)) + '</h3>' +
      '<p class="trkMeta">' + esc([v.company, v.location].filter(Boolean).join(' · ')) +
      (item.external ? ' <span class="trkTag">Added by you</span>' : '') + '</p>' +
      '<p class="trkDeadline' + (expired ? ' trkExpired' : '') + '">' +
      (dl ? (expired ? 'Deadline passed ' : 'Closes ') + esc(nice(dl)) : 'Deadline not stated') + '</p></div>' +
      '<label class="trkStage"><span>Stage</span><select data-trk-stage="' + esc(id) + '" aria-label="Stage for ' + esc(v.title) + '">' + opts + '</select></label>' +
      '<div class="trkActions">' + (v.url && !item.external ? '<a class="btn trkView" href="' + esc(v.url) + '">View job →</a>' : '') + cv + '</div>' +
      '<details class="trkFold"><summary>Notes and deadline</summary>' +
      '<label>Your deadline<input type="date" data-trk-deadline="' + esc(id) + '" value="' + esc(item.deadline || dl) + '"></label>' +
      '<label>Notes<textarea rows="2" data-trk-notes="' + esc(id) + '" placeholder="e.g. Applied 26 Dec, waiting for reply">' + esc(item.notes) + '</textarea></label>' +
      '<button type="button" class="trkRemove" data-trk-remove="' + esc(id) + '">Remove from tracker</button></details></article>';
  }
  function render() {
    var counts = stageCounts(items);
    var tabs = STAGES.map(function (s) {
      return '<button type="button" class="trkTab' + (s === activeStage ? ' active' : '') + '" data-trk-tab="' + s +
        '" aria-pressed="' + String(s === activeStage) + '">' + LABELS[s] + ' <b>' + counts[s] + '</b></button>';
    }).join('');
    var ids = Object.keys(items).filter(function (id) { return items[id].stage === activeStage; })
      .sort(function (a, b) {
        var da = deadlineOf(a, items[a]) || '9999', db = deadlineOf(b, items[b]) || '9999';
        return da < db ? -1 : da > db ? 1 : 0;
      });
    var list = ids.length ? ids.map(card).join('')
      : '<p class="rmNote">Nothing in ' + LABELS[activeStage] + ' yet. ' +
        (activeStage === 'saved' ? 'Tap the heart on any listing, or add an application below.' :
         'Move a job here when its stage changes.') + '</p>';
    var closing = Object.keys(items).filter(function (id) {
      return items[id].stage === 'saved' && isClosing48(deadlineOf(id, items[id]));
    }).sort(function (a, b) {
      var da = deadlineOf(a, items[a]), db = deadlineOf(b, items[b]);
      return da < db ? -1 : da > db ? 1 : 0;
    });
    var strip = closing.length
      ? '<section class="trkClosing" aria-label="Saved jobs closing in 48 hours">' +
        '<h3>Saved jobs closing in 48 hours</h3><ul>' + closing.map(function (id) {
          var v = view(id, items[id]), dl = deadlineOf(id, items[id]);
          var when = deadlineDiffDays(dl) === 0 ? 'Closes today' : 'Closes tomorrow';
          return '<li><span><b>' + esc(v.title) + '</b>' +
            (v.company ? ' · ' + esc(v.company) : '') +
            '<small>' + when + ' · ' + esc(nice(dl)) + '</small></span>' +
            (v.url ? '<a href="' + esc(v.url) + '"' + (items[id].external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>View job →</a>' : '') +
            '</li>';
        }).join('') + '</ul></section>'
      : '';
    wrap.innerHTML = strip +
      '<div class="trkTabs" role="group" aria-label="Application stages">' + tabs + '</div>' +
      '<div class="trkList">' + list + '</div>' +
      '<details class="trkFold trkBox"><summary>Add an application from elsewhere</summary>' +
      '<form id="trkAdd" class="trkForm">' +
      '<label>Job title<input name="title" required maxlength="120" placeholder="e.g. Customer Service Officer"></label>' +
      '<label>Company<input name="company" required maxlength="120"></label>' +
      '<label>Location<input name="location" maxlength="80" placeholder="e.g. Lagos"></label>' +
      '<label>Deadline<input name="deadline" type="date"></label>' +
      '<label>Link (optional)<input name="url" type="url" placeholder="https://"></label>' +
      '<label>Stage<select name="stage">' + STAGES.map(function (s) {
        return '<option value="' + s + '"' + (s === 'applied' ? ' selected' : '') + '>' + LABELS[s] + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn accent" type="submit">Add to tracker</button>' +
      '<p class="trkSmall">WorkNaija has not checked vacancies you add yourself. Never pay an application fee.</p></form></details>';
    bind();
  }
  function touch(id) { items[id].updatedAt = new Date().toISOString(); persist(); }
  function bind() {
    wrap.querySelectorAll('[data-trk-tab]').forEach(function (b) {
      b.addEventListener('click', function () { activeStage = b.dataset.trkTab; render(); });
    });
    wrap.querySelectorAll('[data-trk-stage]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var id = sel.dataset.trkStage;
        items[id].stage = sel.value; touch(id); activeStage = sel.value; render();
      });
    });
    wrap.querySelectorAll('[data-trk-notes]').forEach(function (ta) {
      ta.addEventListener('change', function () { items[ta.dataset.trkNotes].notes = ta.value; touch(ta.dataset.trkNotes); });
    });
    wrap.querySelectorAll('[data-trk-deadline]').forEach(function (inp) {
      inp.addEventListener('change', function () { items[inp.dataset.trkDeadline].deadline = inp.value; touch(inp.dataset.trkDeadline); render(); });
    });
    wrap.querySelectorAll('[data-trk-remove]').forEach(function (b) {
      b.addEventListener('click', function () { delete items[b.dataset.trkRemove]; persist(); render(); });
    });
    wrap.querySelectorAll('[data-trk-cv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var j = byId[b.dataset.trkCv]; if (!j) return;
        try { localStorage.setItem('worknaijaCvTarget', JSON.stringify({ jobId: j.id, title: j.title, company: j.company,
          category: j.category, description: [j.summary, j.description, j.education ? 'Education: ' + j.education : '',
          j.licence ? 'Licence: ' + j.licence : '', 'Responsibilities:'].concat(j.responsibilities || [])
          .concat(['Requirements:'], j.requirements || []).filter(Boolean).join('\n') })); } catch (e) {}
        location.href = '/cv-studio#instant-match';
      });
    });
    wrap.querySelectorAll('[data-trk-interview]').forEach(function (b) {
      b.addEventListener('click', function () {
        var j = byId[b.dataset.trkInterview]; if (!j) return;
        try { localStorage.setItem('worknaijaInterviewTarget', JSON.stringify({ jobId: j.id, title: j.title,
          company: j.company, category: j.category, location: j.location, licence: j.licence || '',
          salary: j.salaryDisplay || '' })); } catch (e) {}
        location.href = '/prepare-interview#practice';
      });
    });
    var form = document.getElementById('trkAdd');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = Object.fromEntries(new FormData(form));
      var id = 'ext-' + Date.now().toString(36);
      items[id] = cleanItem({ stage: f.stage, deadline: f.deadline, addedAt: new Date().toISOString(),
        external: { title: f.title, company: f.company, location: f.location, url: f.url } });
      persist(); activeStage = items[id].stage; render();
    });
  }
  persist();
  render();
  if (root.WorkNaijaSupabase && root.WorkNaijaSupabase.fetchPublishedJobs) {
    root.WorkNaijaSupabase.fetchPublishedJobs().then(function (dbJobs) {
      if (!dbJobs || !dbJobs.length) return;
      dbJobs.forEach(function (j) { byId[String(j.id)] = j; if (j.legacyId) byId[String(j.legacyId)] = j; });
      render();
    }).catch(function () {});
  }
})(typeof window !== 'undefined' ? window : this);

;
/* Packed footer accordion.
   Explore, Popular categories, Employers & CV and Trust & legal stay packed
   under their headings. Clicking a heading rolls its links down; opening one
   closes the others so the footer never becomes long again. */
(function () {
  document.querySelectorAll('.siteFooter .footerGrid').forEach(function (grid, footerIndex) {
    var brand = grid.querySelector(':scope > .footerBrand');
    var columns = Array.prototype.filter.call(grid.children, function (child) {
      return child !== brand && child.querySelector(':scope > h3');
    });
    if (!brand || !columns.length) return;

    var accordion = document.createElement('div');
    accordion.className = 'footerAccordion';
    grid.insertBefore(accordion, columns[0]);

    columns.forEach(function (column, columnIndex) {
      var heading = column.querySelector(':scope > h3');
      var label = heading.textContent.trim();
      var panelId = 'footer-panel-' + footerIndex + '-' + columnIndex;
      var buttonId = 'footer-button-' + footerIndex + '-' + columnIndex;
      var panel = document.createElement('div');
      var inner = document.createElement('div');
      var button = document.createElement('button');
      var title = document.createElement('span');
      var chevron = document.createElement('span');

      column.classList.add('footerAccordionItem');
      panel.className = 'footerAccordionPanel';
      panel.id = panelId;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', buttonId);
      inner.className = 'footerAccordionPanelInner';

      Array.prototype.slice.call(column.children).forEach(function (child) {
        if (child !== heading) inner.appendChild(child);
      });
      panel.appendChild(inner);

      button.type = 'button';
      button.id = buttonId;
      button.className = 'footerAccordionButton';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', panelId);
      title.textContent = label;
      chevron.className = 'footerAccordionChevron';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.textContent = '⌄';
      button.appendChild(title);
      button.appendChild(chevron);
      heading.textContent = '';
      heading.appendChild(button);
      column.appendChild(panel);
      accordion.appendChild(column);

      button.addEventListener('click', function () {
        var willOpen = !column.classList.contains('isOpen');
        accordion.querySelectorAll('.footerAccordionItem.isOpen').forEach(function (openItem) {
          openItem.classList.remove('isOpen');
          openItem.querySelector('.footerAccordionButton').setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          column.classList.add('isOpen');
          button.setAttribute('aria-expanded', 'true');
        }
      });
    });

    /* Report stays visible and direct, never hidden inside the accordion. */
    if (!brand.querySelector('.footerReportDirect')) {
      var report = document.createElement('a');
      report.className = 'footerReportDirect';
      report.href = '/scam-checker#report';
      report.setAttribute('data-report-link', '');
      report.textContent = '🚩 Report a scam';
      brand.appendChild(report);
    }

    grid.closest('.siteFooter').classList.add('footerAccordionReady');
  });
})();

;
/* Reliable scam-report navigation.
   Production uses Vercel clean URLs, so report links go straight to
   /scam-checker#report instead of /scam-checker.html#report. The extra
   redirect from the .html URL can lose the #report fragment on some
   mobile browsers, landing people at the top of the checker or making
   the tap look dead. Local/preview copies still resolve to the sibling
   scam-checker.html file so the preview remains clickable. */
(function () {
  function reportUrl() {
    var path = window.location.pathname || '';
    var isFilePreview = window.location.protocol === 'file:' || /\.html$/i.test(path) || path.indexOf('/worknaija-daily-preview/') !== -1;
    return isFilePreview ? 'scam-checker.html#report' : '/scam-checker#report';
  }

  function goToReport(event) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.location.assign(reportUrl());
  }

  document.querySelectorAll('a[data-report-link], a.footerReport').forEach(function (link) {
    link.setAttribute('href', reportUrl());
    link.addEventListener('click', goToReport);
  });

  function showReportSection() {
    if (window.location.hash !== '#report') return;
    var target = document.getElementById('report');
    if (!target) return;
    target.classList.add('reportTarget');
    target.setAttribute('tabindex', '-1');
    window.setTimeout(function () {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }, 60);
    window.setTimeout(function () { target.classList.remove('reportTarget'); }, 2600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showReportSection);
  } else {
    showReportSection();
  }
  window.addEventListener('load', showReportSection);
  window.addEventListener('hashchange', showReportSection);
})();

;
/* Tool pages: trust chips in hero + staggered reveal. No data sent or stored. */
(function(){
  var hero=document.querySelector('.subHero');
  if(hero&&!hero.querySelector('.tpChips')){
    var chips=document.createElement('div');chips.className='tpChips';
    chips.innerHTML='<span>✓ Official routes checked</span><span>₦0 to apply</span><span>Salary as stated</span><span>Deadline shown</span>';
    hero.appendChild(chips);
  }
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tag(){
    var els=document.querySelectorAll('.subPage .rmCard,.subPage .rmJob,.subPage .intelCard,.subPage .intelStat,.subPage .empCard,.subPage .checkItem,.subPage .rmFilters,.subPage .rmForm,.subPage .privacyProse');
    els.forEach(function(el,i){
      if(el.classList.contains('tpReveal'))return;
      el.classList.add('tpReveal');
      el.style.transitionDelay=Math.min(i%9,8)*55+'ms';
      if(reduce||!('IntersectionObserver' in window)){el.classList.add('tpIn');return;}
      io.observe(el);
    });
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('tpIn');io.unobserve(e.target);}});
  },{threshold:.08}):null;
  tag();
  /* dynamic result cards render after data loads: re-tag on DOM changes, debounced */
  var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(tag,120);})
    .observe(document.querySelector('.subPage')||document.body,{childList:true,subtree:true});
})();

;
/* WorkNaija all-pages compact: fold secondary detail, keep the task open.
   Nothing entered is sent or stored. IDs and form controls are preserved. */
(function(){
"use strict";
function fold(el,title,open){
  if(!el||el.closest(".acFold"))return null;
  var d=document.createElement("details");d.className="acFold";if(open)d.open=true;
  try{d.style.order=getComputedStyle(el).order}catch(e){}
  var s=document.createElement("summary");s.textContent=title;
  var b=document.createElement("div");b.className="acFoldBody";
  el.parentNode.insertBefore(d,el);b.appendChild(el);d.appendChild(s);d.appendChild(b);
  return d;
}
function headingText(el,fallback){
  var h=el&&el.querySelector("h1,h2,h3");
  return h?h.textContent.replace(/\s+/g," ").trim():fallback;
}
var page=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"")||"index";
if(page==="jobs")page="find-jobs"; /* /jobs is the Find Jobs page */
function q(s,r){return (r||document).querySelector(s)}
function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

if(page==="index"){
  /* Hero, jobs, categories, stats, paths, tools, trust stay open.
     Long explanatory sections fold like the footer. */
  fold(q("#how"),"How we check job vacancies");
  fold(q("#career-tips"),"Advice for preparing stronger job applications");
  fold(q("#legal"),"Terms, privacy and refunds");
}
if(page==="find-jobs"){
  var filters=q(".rmFilters");
  if(filters){
    var labels=qa(":scope > label",filters);
    if(labels.length>4){
      var d=document.createElement("details");d.className="acFold";
      var s=document.createElement("summary");s.textContent="More filters";
      var b=document.createElement("div");b.className="acFoldBody rmFilters";
      b.style.border="0";b.style.boxShadow="none";b.style.padding="4px 0 8px";
      labels.slice(4).forEach(function(l){b.appendChild(l)});
      d.appendChild(s);d.appendChild(b);filters.appendChild(d);
    }
  }
}
if(page==="salary-intelligence"){
  var table=q(".intelTableWrap");
  fold(table,"See the stated-pay table");
  qa("main .section.roadmap").slice(1).forEach(function(sec){
    fold(sec,headingText(sec,"More salary detail"));
  });
}
if(page==="scam-checker"){
  /* Checklist, paste-check and Report it stay open; the four steps fold. */
  qa("main .section.roadmap").forEach(function(sec){
    if(/four steps/i.test(sec.textContent))fold(sec,"Verify it yourself in four steps");
  });
}
if(page==="privacy"){
  var prose=q(".privacyProse");
  if(prose){
    var heads=qa(":scope > h2",prose);
    heads.forEach(function(h,i){
      var nodes=[h],n=h.nextSibling;
      while(n&&!(n.nodeType===1&&n.tagName==="H2")){var next=n.nextSibling;nodes.push(n);n=next}
      var d=document.createElement("details");d.className="acFold";if(i===0)d.open=true;
      var s=document.createElement("summary");s.textContent=h.textContent.trim();
      var b=document.createElement("div");b.className="acFoldBody";
      h.parentNode.insertBefore(d,h);
      nodes.forEach(function(node){if(node!==h)b.appendChild(node)});
      h.remove();d.appendChild(s);d.appendChild(b);
    });
  }
}
if(page==="cv-studio"){
  /* Packages stay open on desktop, fold on phone/tablet so the
     request form is not followed by a long price list. */
  var pkg=q("main .cvPageAside .cvAsideBlock");
  if(pkg)fold(pkg,headingText(pkg,"Packages"),window.innerWidth>760);
}
if(page==="cv-studio"||page==="post-job"){
  /* Form stays open. Aside guidance and package panels fold. */
  qa("main aside .panel, main aside.panel").forEach(function(p){
    fold(p,headingText(p,"Guidance"));
  });
  qa("main section.panel").forEach(function(p){
    fold(p,headingText(p,"Packages"));
  });
}
if(page==="graduate-nysc"||page==="verification"||page==="job-match"||page==="employers"||page==="alerts"){
  qa("main .rmNote").forEach(function(note){
    fold(note,"Good to know");
  });
}
if(page==="job"){
  /* Job detail renders dynamically: fold safety/Muse side cards when present,
     keep apply card, facts, description and eligibility open. */
  var done=false;
  function foldSide(){
    if(done)return;
    var safety=q(".safetyCard"),muse=q(".museCard");
    if(safety)fold(safety,"Stay safe on this application");
    if(muse)fold(muse,"Tailor with Muse");
    if(safety||muse)done=true;
  }
  foldSide();
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){foldSide();if(done)mo.disconnect()});
    mo.observe(document.body,{childList:true,subtree:true});
    setTimeout(function(){mo.disconnect()},8000);
  }
}
/* Anchor links to folded sections open their fold. */
function openHash(){
  if(!location.hash)return;
  var t=document.getElementById(location.hash.slice(1));
  if(!t)return;
  var d=t.closest(".acFold");
  if(d)d.open=true;
  if(t.classList&&t.classList.contains("acFold"))t.open=true;
}
window.addEventListener("hashchange",openHash);openHash();
})();

;
/* WorkNaija advanced bottom navigation.
   One consistent dock everywhere: Jobs, Saved, CV, Interview.
   Real SVG icons, sliding active pill, saved-count badge.
   Stores nothing; reads only the saved-jobs list already on device. */
(function () {
  var nav = document.querySelector('.mobileBottomNav');
  if (!nav) return;

  var ICONS = {
    jobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="wnFill" x="3" y="7.5" width="18" height="12.5" rx="2.5" fill="none"/><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5"/><path d="M3 13h18"/></svg>',
    saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="wnFill" fill="none" d="M12 20.3 4.7 13a4.9 4.9 0 1 1 7.3-6.2A4.9 4.9 0 1 1 19.3 13Z"/></svg>',
    cv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="wnFill" fill="none" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13.5h6M9 17h4"/></svg>',
    interview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="wnFill" x="9" y="3" width="6" height="11" rx="3" fill="none"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/></svg>'
  };

  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page === '') page = 'index.html';
  /* Server pages (/jobs/<slug>, /category/<slug>, /location/<slug>)
     count as Jobs, same dock and active pill as the homepage. */
  if (/^\/(jobs?|category|location)\//.test(location.pathname)) page = 'job.html';
  var onHome = page === 'index.html';

  var ITEMS = [
    { key: 'jobs', label: 'Jobs', href: '/jobs', pages: ['index.html', 'find-jobs.html', 'job.html', 'job', 'find-jobs', 'jobs', ''] },
    { key: 'saved', label: 'Saved', href: '/alerts', pages: ['alerts.html', 'alerts'] },
    { key: 'cv', label: 'CV', href: '/cv-studio', pages: ['cv-studio.html', 'cv-studio'] },
    { key: 'interview', label: 'Interview', href: '/prepare-interview', pages: ['prepare-interview.html', 'prepare-interview'] }
  ];

  function readSavedCount() {
    try {
      /* Tracker Saved stage is the source of truth once it exists, so
         the badge matches the Tracker Saved tab exactly (including
         jobs added from elsewhere). Legacy saved keys are only the
         fallback before the tracker has ever run on this device. */
      var tracker = JSON.parse(localStorage.getItem('worknaijaTrackerV1') || 'null');
      if (tracker && tracker.items && typeof tracker.items === 'object') {
        return Object.keys(tracker.items).filter(function (id) {
          var item = tracker.items[id] || {};
          return !item.stage || item.stage === 'saved';
        }).length;
      }
      var saved = [].concat(JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]'),JSON.parse(localStorage.getItem('wn-saved') || '[]'));
      return new Set(saved.map(String)).size;
    } catch (e) { return 0; }
  }
  var savedCount = readSavedCount();

  nav.classList.add('wnDock');
  nav.setAttribute('aria-label', 'Main navigation');
  /* Pages outside the dock (Labour News, Categories, Tools, employers
     and the rest) keep the exact homepage dock colours: Jobs carries
     the emerald pill visually, without claiming aria-current. */
  var hasCurrent = ITEMS.some(function (item) { return item.pages.indexOf(page) !== -1; });
  nav.innerHTML = '<span class="wnDockPill" aria-hidden="true"></span>' + ITEMS.map(function (item) {
    var current = item.pages.indexOf(page) !== -1;
    var visualCurrent = current || (!hasCurrent && item.key === 'jobs');
    var badge = item.key === 'saved' && savedCount > 0
      ? '<span class="wnDockBadge" aria-label="' + savedCount + ' saved jobs">' + (savedCount > 9 ? '9+' : savedCount) + '</span>' : '';
    return '<a href="' + item.href + '" data-wn-key="' + item.key + '"' +
      (visualCurrent ? ' class="wnCurrent"' : '') +
      (current ? ' aria-current="page"' : '') + '>' +
      '<span class="wnDockIcon">' + ICONS[item.key] + badge + '</span>' +
      '<span class="wnDockLabel">' + item.label + '</span></a>';
  }).join('');

  var pill = nav.querySelector('.wnDockPill');
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));

  function movePill(link, animate) {
    if (!link) { pill.classList.remove('wnOn'); return; }
    if (!animate) pill.classList.add('wnNoAnim');
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    pill.classList.add('wnOn');
    if (!animate) requestAnimationFrame(function () { pill.classList.remove('wnNoAnim'); });
  }

  function currentLink() { return nav.querySelector('a.wnCurrent'); }

  function place() { movePill(currentLink(), false); }
  place();
  window.addEventListener('resize', place);
  window.addEventListener('orientationchange', function () { setTimeout(place, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  /* Saved badge is live: unsaving a heart updates the dock count at
     once, without a page reload. Writers dispatch wn-saved-changed;
     storage covers other tabs, pageshow covers back/forward cache. */
  function updateSavedBadge() {
    savedCount = readSavedCount();
    var icon = nav.querySelector('a[data-wn-key="saved"] .wnDockIcon');
    if (!icon) return;
    var badge = icon.querySelector('.wnDockBadge');
    if (savedCount > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'wnDockBadge';
        icon.appendChild(badge);
      }
      badge.textContent = savedCount > 9 ? '9+' : String(savedCount);
      badge.setAttribute('aria-label', savedCount + ' saved jobs');
    } else if (badge) {
      badge.remove();
    }
  }
  window.WN_UPDATE_SAVED_BADGE = updateSavedBadge;
  window.addEventListener('wn-saved-changed', updateSavedBadge);
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key === 'worknaijaSavedJobs' || e.key === 'wn-saved' || e.key === 'worknaijaTrackerV1') updateSavedBadge();
  });
  window.addEventListener('pageshow', updateSavedBadge);

  links.forEach(function (link) {
    link.addEventListener('click', function () {
      links.forEach(function (l) { l.classList.remove('wnCurrent', 'wnPop'); });
      link.classList.add('wnCurrent', 'wnPop');
      movePill(link, true);
    });
  });
})();

/* Proper pages (26 Dec 2026): /jobs is the Find Jobs page, /categories
   and /tools are their own pages. They are real links now, never a
   homepage scroll. Old hash links land on the proper page; functional
   deep links (#instant-match, #practice, #report) open first, then the
   hash is stripped so shared/copied links stay clean. */
(function () {
  var HASH_PAGE = { jobs: '/jobs', categories: '/categories', 'roadmap-tools': '/tools', trust: '/verification', legal: '/privacy' };
  function scrollToId(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    return true;
  }
  if (location.hash.length > 1) {
    var hash = location.hash.slice(1);
    if (HASH_PAGE[hash] && location.pathname !== HASH_PAGE[hash]) {
      location.replace(HASH_PAGE[hash] + location.search);
      return;
    }
    setTimeout(function () {
      if (hash === 'home') {
        history.replaceState(null, '', '/' + location.search);
      } else if (document.getElementById(hash)) {
        scrollToId(hash, false);
        history.replaceState(null, '', location.pathname + location.search);
      }
    }, 700);
  }
  /* Same-page anchor clicks: scroll, no hash left in the address bar. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#' && href.length > 1 && document.getElementById(href.slice(1))) {
      e.preventDefault();
      scrollToId(href.slice(1), true);
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }
  });
})();

;
/* Editorial pass helpers: salary controls appear only when stated-pay data can support them. */
(function(){
"use strict";
var jobs=(window.WORKNAIJA_JOBS||[]).filter(function(j){return !(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date())});
var numeric=jobs.filter(function(j){return Number(j.salary)>0}).length;
var ready=numeric>=10&&jobs.length>0&&(numeric/jobs.length)>=0.25;
window.WORKNAIJA_SALARY_READY=ready;
window.WORKNAIJA_SALARY_EVIDENCE={numericNaira:numeric,liveJobs:jobs.length,minimumCount:10,minimumShare:0.25};
function hide(el){if(!el)return;el.hidden=true;el.setAttribute("aria-hidden","true");if("value" in el)el.value=el.id==="salaryFilter"||el.id==="fsSalary"?"0":"";}
function applySalaryRule(){
 if(ready)return;
 hide(document.getElementById("salaryFilter"));
 var sort=document.getElementById("sort");
 if(sort){var opt=sort.querySelector('option[value="salary"]');if(opt)opt.remove();if(sort.value==="salary")sort.value="new";}
 var rm=document.getElementById("rmSalary");if(rm)hide(rm.closest("label")||rm);
 var match=document.querySelector('input[name="salary"]');if(match)hide(match.closest("label")||match);
 document.querySelectorAll('[data-chip="salary"]').forEach(hide);
 var fs=document.getElementById("fsSalary");
 if(fs){hide(fs);var lab=document.querySelector('label[for="fsSalary"]');hide(lab);fs.value="0";}
 if(window.WN_FILTERS)window.WN_FILTERS.salaryStated=false;
}
document.querySelectorAll("[data-footer-category]").forEach(function(link){
 var category=link.getAttribute("data-footer-category");
 if(category)link.href="/category/"+encodeURIComponent(category.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""));
});
applySalaryRule();
if(window.MutationObserver){
 var observer=new MutationObserver(function(){applySalaryRule()});
 observer.observe(document.body,{childList:true,subtree:true});
 setTimeout(function(){observer.disconnect()},8000);
}
})();
/* Compact branded hamburger menu on every public page. */
(function(){
"use strict";
var btn=document.getElementById("menu"),nav=document.getElementById("mainNav");
if(!btn||!nav)return;
var closeBtn=document.getElementById("menuClose");
if(!nav.querySelector(".menuBrand")){
 var brand=document.createElement("div");brand.className="menuBrand";
 brand.innerHTML='<span class="menuLogo" aria-hidden="true">W</span><span class="menuWordmark">WorkNaija <b>Daily</b></span>';
 if(closeBtn)brand.appendChild(closeBtn);
 nav.insertBefore(brand,nav.firstChild);
}
btn.setAttribute("aria-controls","mainNav");
function markCurrent(){
 var path=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"");
 if(!path)path="index";
 var hash=location.hash;
 nav.querySelectorAll("a").forEach(function(a){
  var href=a.getAttribute("href")||"",page=href.split("#")[0].replace(/\.html$/,""),frag=href.indexOf("#")>=0?"#"+href.split("#")[1]:"";
  if(!page)page="index";
  var current=frag?(page===path&&frag===hash):(page===path);
  if(current)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
 });
}
markCurrent();
window.addEventListener("hashchange",markCurrent);
function isOpen(){return nav.classList.contains("open")}
function setOpen(open,refocus){
 nav.classList.toggle("open",open);
 btn.setAttribute("aria-expanded",String(open));
 btn.setAttribute("aria-label",open?"Close menu":"Open menu");
 btn.textContent="☰";
 if(open&&closeBtn)closeBtn.focus();
 if(!open&&refocus)btn.focus();
}
btn.onclick=function(){setOpen(!isOpen(),false)};
if(closeBtn)closeBtn.onclick=function(){setOpen(false,true)};
nav.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){setTimeout(markCurrent,0);setOpen(false,false)})});
document.addEventListener("click",function(e){if(isOpen()&&!nav.contains(e.target)&&!btn.contains(e.target))setOpen(false,false)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&isOpen())setOpen(false,true)});
window.addEventListener("resize",function(){if(window.innerWidth>820&&isOpen())setOpen(false,false)});
})();
/* Trust and safety carousel, matching the journey strip. */
(function(){
"use strict";
var trust=document.querySelector("#trust .trustCarouselSource");
if(!trust||trust.closest(".trustCarousel"))return;
var cards=Array.prototype.slice.call(trust.children);
if(!cards.length)return;
var carousel=document.createElement("div");carousel.className="trustCarousel";carousel.tabIndex=0;carousel.setAttribute("aria-label","Trust and safety");
var track=document.createElement("div");track.className="trustTrack";
var group=document.createElement("div");group.className="trustGroup";
cards.forEach(function(card){group.appendChild(card)});
var clone=group.cloneNode(true);clone.setAttribute("aria-hidden","true");
track.appendChild(group);track.appendChild(clone);carousel.appendChild(track);
trust.replaceWith(carousel);
})();

