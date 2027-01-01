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
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const staticJobs = window.WORKNAIJA_JOBS || [], cats = window.WORKNAIJA_CATEGORIES || [];
const isExpired=j=>Boolean(j.deadline&&new Date(String(j.deadline).slice(0,10)+'T23:59:59+01:00')<new Date());
let jobs = staticJobs.filter(j=>!isExpired(j));
let usingDatabase = false;
const db = window.WorkNaijaSupabase || null;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const salaryText = j => j.salaryDisplay || (j.salary ? '₦' + Number(j.salary).toLocaleString('en-NG') + ' per month' : 'Salary not stated');
const niceDate = v => {
  if (!v) return '';
  const d = new Date(String(v).slice(0, 10) + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-NG', {day:'numeric', month:'short', year:'numeric'});
};
const deadlineText = j => j.deadline ? 'Closes ' + niceDate(j.deadline) : 'Deadline not stated';
const sourceHost = j => { try { return new URL(j.sourceUrl || j.applyUrl).hostname.replace(/^www\./,''); } catch(e) { return 'Source not confirmed'; } };
const evidenceHtml = j => `<div class="evidenceLine"><span><b>${j.verifiedDate ? 'Checked ' + esc(niceDate(j.verifiedDate)) : 'Checked date not recorded'}</b></span></div>`;
const cardSalaryText = j => /salary not stated/i.test(j.salaryDisplay || '') ? 'Pay not stated' : salaryText(j);
const postedText = j => j.posted ? 'Posted ' + niceDate(j.posted) : (j.verifiedDate ? 'Checked ' + niceDate(j.verifiedDate) : 'Checked date not recorded');
const cardStatusLine=j=>{const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'').toLowerCase()}catch(e){return ''}};const boards=['myjobmag.com','hotnigerianjobs.com','jobzilla.ng','linkedin.com','indeed.com','glassdoor.com','jobberman.com','ngcareers.com','reliefweb.int','hembarecruiter.com','myngojobs.com','entrylevel.ng'];const ats=['workable.com','greenhouse.io','lever.co','ashbyhq.com','smartrecruiters.com','bamboohr.com','zohorecruit.com','recruitee.com','breezy.hr','workdayjobs.com','avature.net','flair.hr','applytojob.com','simplicant.com','pageuppeople.com','icims.com','jobvite.com','teamtailor.com'];const root=h=>{const p=String(h||'').split('.').filter(Boolean);return p.length<=2?p.join('.'):(p[p.length-1].length===2&&['co','com','org','net','gov','ac','edu'].includes(p[p.length-2])?p.slice(-3).join('.'):p.slice(-2).join('.'))};const inList=(h,l)=>l.some(x=>root(h)===root(x));const src=host(j.sourceUrl||j.applyUrl),app=host(j.applyUrl),found=host(j.foundOnUrl);const paused=j.feePosition==='requested_held'||(j.employer&&['recheck','scam_warning'].includes(j.employer.profileStatus));const c=paused?['Do not apply yet','warn']:(j.applyRouteType==='third_party_listing'||inList(src,boards)||inList(found,boards))?['Third-party listing checked','third']:(j.applyRouteType==='official_portal'||inList(app,ats)||/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$|(^|\.)nhs\.uk$/.test(app))?['Official portal checked','ok']:['Employer website checked','ok'];const d=j.verifiedDate?' · '+niceDate(j.verifiedDate).replace(/ \d{4}$/,''):'';return `<p class="cardStatus cardStatus-${c[1]}"><span class="cardStatusDot" aria-hidden="true"></span>${esc(c[0])}${esc(d)}</p>`;};
const jobHref = j => j.slug ? `/jobs/${encodeURIComponent(j.slug)}` : `/job?id=${encodeURIComponent(j.id)}`;


/* Advanced UI V2 helpers */
const industryOf=j=>({
 'Medicine Healthcare Nursing Pharmacy':'Healthcare','Law Legal':'Law & Compliance',
 'Engineering Construction':'Engineering & Energy','Energy Oil Gas':'Engineering & Energy',
 'Finance Accounting Banking':'Finance & Banking','Tech Software Data AI':'Tech, Data & AI',
 'Education':'Education & NGO','NGO Development':'Education & NGO',
 'Government Public Service':'Government & Public Service',
 'Remote Worldwide':'Remote & Relocation','Relocation Sponsorship':'Remote & Relocation',
 'Hospitality Tourism':'Hospitality & Customer Service','Customer Service':'Hospitality & Customer Service'
}[j.category]||'Business, Sales & Operations');
const expLevel=j=>window.WN_LEVEL?window.WN_LEVEL.label(j):'Mid level';
const refDate=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const daysUntil=v=>v?Math.round((new Date(String(v).slice(0,10)+'T00:00:00')-refDate())/864e5):null;
const daysSince=v=>v?Math.round((refDate()-new Date(String(v).slice(0,10)+'T00:00:00'))/864e5):null;
const monogram=c=>String(c||'W').replace(/[^A-Za-z ]/g,' ').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'W';
const urgencyHtml=j=>{const d=daysUntil(j.deadline);if(d===null||d>7||d<0)return '';
 const label=d===0?'Closes today':d===1?'1 day left':d+' days left';
 return `<span class="urgency${d<=3?' hot':''}">⏰ ${label}</span>`;};
const integrityHtml=j=>{
 const bits=[j.sourceUrl?'Source recorded':'Source not recorded'];
 if(/nigeria eligible|nigeria/i.test(j.location)&&/remote/i.test(j.type+j.location))bits.push('Nigeria eligible');
 else if(j.licence)bits.push('Licence stated');
 else bits.push(j.deadline?'Deadline stated':'Deadline not stated');
 return `<div class="integrityLine">${bits.map(b=>`<span>${b}</span>`).join('')}</div>`;};

function fillSelect(el, items) {
  items.forEach(x => { const o = document.createElement('option'); o.textContent = x; o.value = x; el.appendChild(o); });
}

const shortCategory = name => ({
  'Medicine Healthcare Nursing Pharmacy':'Medicine',
  'Law Legal':'Law',
  'Engineering Construction':'Engineering',
  'Finance Accounting Banking':'Finance',
  'Tech Software Data AI':'Tech & AI',
  'Government Public Service':'Government',
  'NGO Development':'NGO',
  'Creative Media Design':'Creative',
  'Sales Marketing':'Sales',
  'HR Admin':'HR & Admin',
  'Logistics Procurement Supply Chain':'Logistics',
  'Hospitality Tourism':'Hospitality',
  'Energy Oil Gas':'Energy',
  'Remote Worldwide':'Remote',
  'Relocation Sponsorship':'Relocation',
  'Internships Graduate Trainee':'Internships',
  'Freelance Contract':'Freelance',
  'Executive Leadership':'Executive'
}[name] || name);


const categoryIcons = {
  'Medicine Healthcare Nursing Pharmacy':'<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9"/>',
  'Law Legal':'<path d="M12 4v16M6 20h12M12 7l-5 0M12 7l5 0M7 7l-2.5 5a3.5 3.5 0 0 0 5 0L7 7zm10 0l-2.5 5a3.5 3.5 0 0 0 5 0L17 7z"/>',
  'Engineering Construction':'<path d="M4 20h16M6 20V9l6-4 6 4v11M10 20v-5h4v5"/>',
  'Finance Accounting Banking':'<path d="M4 19V9M10 19V5M16 19v-8M21 19H3"/>',
  'Tech Software Data AI':'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/>',
  'Education':'<path d="M3 9l9-5 9 5-9 5-9-5zM7 11v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5M21 9v6"/>',
  'Government Public Service':'<path d="M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10l9-6 9 6H3z"/>',
  'NGO Development':'<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>',
  'Creative Media Design':'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="15.5" cy="10" r="1"/>',
  'Sales Marketing':'<path d="M4 11l14-6v14L4 13v-2zM7 13v6h3v-5"/>',
  'HR Admin':'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.7.8 2.5 2.5 2.5 5.2"/>',
  'Logistics Procurement Supply Chain':'<path d="M3 8h11v9H3zM14 11h4l3 3v3h-7z"/><circle cx="7" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/>',
  'Hospitality Tourism':'<path d="M4 20V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v14M3 20h18M8 8h2M8 12h2M13 8h1M13 12h1M10 20v-3h4v3"/>',
  'Agriculture':'<path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7zm0-2c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  'Energy Oil Gas':'<path d="M13 3L5 13h5l-1 8 8-10h-5l1-8z"/>',
  'Real Estate':'<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  'Customer Service':'<path d="M5 13a7 7 0 0 1 14 0M5 13v4a2 2 0 0 0 2 2h1v-7H7a2 2 0 0 0-2 1zm14 0v4a2 2 0 0 1-2 2h-1v-7h1a2 2 0 0 1 2 1zM16 19a4 4 0 0 1-4 2"/>',
  'Operations':'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
  'Remote Worldwide':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3z"/>',
  'Relocation Sponsorship':'<path d="M3 12l18-7-6 16-3-6-9-3zM12 15l9-10"/>',
  'Internships Graduate Trainee':'<path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h4"/>',
  'Freelance Contract':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  'Executive Leadership':'<path d="M4 18l-1-9 5 4 4-7 4 7 5-4-1 9H4zM5 21h14"/>'
};
const categoryIcon = name => `<span class="catIcon" aria-hidden="true"><svg viewBox="0 0 24 24">${categoryIcons[name] || '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>'}</svg></span>`;
const featuredCategories = ['NGO Development','Government Public Service','Education','Finance Accounting Banking','Engineering Construction','Medicine Healthcare Nursing Pharmacy','Tech Software Data AI','Logistics Procurement Supply Chain','Sales Marketing','HR Admin','Internships Graduate Trainee','Remote Worldwide','Law Legal','Operations','Customer Service','Creative Media Design','Agriculture','Energy Oil Gas','Hospitality Tourism','Relocation Sponsorship','Real Estate','Freelance Contract','Executive Leadership'];

function selectCategory(name) {
  $('#categoryFilter').value = name;
  if (!name) showAllJobs = true; /* explicit "All jobs" in the drawer shows every job */
  render();
  document.querySelectorAll('[data-cat]').forEach(el => {
    const active = el.dataset.cat === name;
    el.classList.toggle('active', active);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(active));
  });
  closeCategoryDrawer();
  document.querySelector('#jobs').scrollIntoView({ behavior:'smooth', block:'start' });
}

function openCategoryDrawer() {
  const drawer = $('#categoryDrawer'), overlay = $('#drawerOverlay');
  if (!drawer || !overlay) return;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  overlay.hidden = false;
  document.body.classList.add('drawerOpen');
  $('#closeCategoryDrawer').focus();
}

function closeCategoryDrawer() {
  const drawer = $('#categoryDrawer'), overlay = $('#drawerOverlay');
  if (!drawer || !overlay || !drawer.classList.contains('open')) return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  overlay.hidden = true;
  document.body.classList.remove('drawerOpen');
}

let heroRotateTimer=null,heroRotateIndex=0,heroRotateJobs=[];
function heroRotateShow(i){
  const slides=[...document.querySelectorAll('.heroSlide')];
  if(slides.length){heroRotateIndex=((i%slides.length)+slides.length)%slides.length;slides.forEach((img,n)=>img.classList.toggle('active',n===heroRotateIndex));}
  const el=$('#heroClosing'); if(!el||!heroRotateJobs.length)return;
  const job=heroRotateJobs[heroRotateIndex%heroRotateJobs.length];
  const link=el.querySelector('.closingJob');
  const paint=()=>{
    el.querySelector('.closingTitle').textContent=job.title;
    el.querySelector('.closingDate').textContent='· '+niceDate(job.deadline);
    link.href=jobHref(job);
    link.setAttribute('aria-label','Closing soon: '+job.title+', closes '+niceDate(job.deadline)+'. View job');
    link.classList.remove('fading');
  };
  if(link.textContent.trim()){link.classList.add('fading');setTimeout(paint,180);}else paint();
}
function renderHeroClosing(){
  const el=$('#heroClosing'); if(!el)return;
  heroRotateJobs=jobs.filter(j=>{const d=daysUntil(j.deadline);return d!==null&&d>=0;}).sort((x,y)=>String(x.deadline).localeCompare(String(y.deadline))).slice(0,4);
  if(!heroRotateJobs.length){el.hidden=true;return;}
  if(!el.dataset.ready){
    el.innerHTML='<a class="closingJob" href="#"><span class="closingDot"></span><span class="closingLabel">Closing soon</span><span class="closingTitle"></span><span class="closingDate"></span><span class="closingArrow" aria-hidden="true">→</span></a>';
    el.dataset.ready='1';
  }
  el.hidden=false; heroRotateShow(heroRotateIndex);
  if(heroRotateTimer)clearInterval(heroRotateTimer);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    heroRotateTimer=setInterval(()=>{if(!document.hidden)heroRotateShow(heroRotateIndex+1);},3500);
  }
}

function renderCategories() {
  renderHeroClosing();
  const filter = $('#categoryFilter');
  const selected = filter.value;
  const extra = [...new Set(jobs.map(j => j.category))].filter(name => name && !cats.some(c => c.name === name));
  filter.innerHTML = '<option value="">All categories</option>';
  fillSelect(filter, [...cats.map(c => c.name), ...extra]);
  filter.value = [...filter.options].some(o => o.value === selected) ? selected : '';

  const liveCount = $('#liveJobCount'); if (liveCount) liveCount.textContent = jobs.length;
  const catCount = $('#categoryCount'); if (catCount) catCount.textContent = cats.length;
  const latest = jobs.map(j => j.verifiedDate || j.posted || '').filter(Boolean).sort().pop();
  const updatedEl = $('#updatedDate');
  if (updatedEl) updatedEl.textContent = niceDate(usingDatabase && latest ? latest : window.WORKNAIJA_UPDATED);

  const selectedCategory = $('#categoryFilter').value;
  const categoryCount = name => jobs.filter(j => j.category === name).length;
  const priority = name => { const i = featuredCategories.indexOf(name); return i === -1 ? featuredCategories.length : i; };
  const shownCats = cats
    .map(c => ({ ...c, liveJobs: categoryCount(c.name) }))
    .filter(c => c.liveJobs > 0)
    .sort((a, b) => b.liveJobs - a.liveJobs || priority(a.name) - priority(b.name))
    .slice(0, 8)
    .sort((a, b) => priority(a.name) - priority(b.name));
  $('#categoryGrid').innerHTML = shownCats.map(c => {
    const n = categoryCount(c.name);
    return `<article class="cat${selectedCategory === c.name ? ' active' : ''}" data-cat="${esc(c.name)}" tabindex="0" role="button" aria-label="Show ${esc(c.name)} jobs">${categoryIcon(c.name)}<span class="catText"><b>${esc(shortCategory(c.name))}</b><span class="catCount">${n ? n + ' checked listing' + (n === 1 ? '' : 's') : 'No live listing yet'}</span></span></article>`;
  }).join('');
  const allCatBtn = $('#openCategoryDrawer'); if (allCatBtn) allCatBtn.textContent = 'All ' + cats.length + ' categories';
  const statJobs = $('#statJobs'); if (statJobs) statJobs.textContent = jobs.length;
  const statCats = $('#statCategories'); if (statCats) statCats.textContent = cats.length;
  const statEmployers = $('#statEmployers'); if (statEmployers) statEmployers.textContent = new Set(jobs.map(j => j.company).filter(Boolean)).size;
  const drawerGrid = $('#categoryDrawerGrid');
  if (drawerGrid) {
    drawerGrid.innerHTML = `<button class="drawerCat${selectedCategory ? '' : ' active'}" type="button" data-cat="" aria-pressed="${String(!selectedCategory)}"><b>All jobs</b><span>${jobs.length} checked</span></button>` + cats.map(c => {
      const n = categoryCount(c.name);
      return `<button class="drawerCat${selectedCategory === c.name ? ' active' : ''}" type="button" data-cat="${esc(c.name)}" aria-pressed="${String(selectedCategory === c.name)}"><b>${esc(shortCategory(c.name))}</b><span>${n ? n + ' checked' : 'none checked yet'}</span></button>`;
    }).join('');
  }
  $$('[data-cat]').forEach(el => {
    el.onclick = () => selectCategory(el.dataset.cat);
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectCategory(el.dataset.cat); } };
  });
}

function filtered() {
  const q = $('#q').value.toLowerCase(), loc = '', cat = $('#categoryFilter').value,
        type = $('#typeFilter').value, sal = +$('#salaryFilter').value, lic = $('#licenceFilter').value;
  const F = window.WN_FILTERS || {};
  const out = jobs.filter(j => {
    const du = daysUntil(j.deadline), ds = daysSince(j.posted || j.verifiedDate);
    return (!q || `${j.title} ${j.company} ${j.category} ${j.location}`.toLowerCase().includes(q)) &&
    (!loc || j.location.includes(loc) || j.type === loc || j.category.includes(loc)) &&
    (!cat || j.category === cat) &&
    (!type || j.type === type) &&
    (sal === 0 || (j.salary || 0) >= sal) &&
    (!lic || (lic === 'required' ? j.licence : !j.licence)) &&
    (!F.industry || industryOf(j) === F.industry) &&
    (!F.nature || j.type === F.nature || String(j.workMode||'').includes(F.nature)) &&
    (!F.experience || expLevel(j) === F.experience) &&
    (!F.posted || (ds !== null && ds <= parseInt(F.posted.replace(/\D/g,''),10))) &&
    (!F.deadline || (F.deadline==='Closing in 3 days' ? (du!==null&&du>=0&&du<=3) :
                      F.deadline==='Closing in 7 days' ? (du!==null&&du>=0&&du<=7) :
                      F.deadline==='Has deadline' ? Boolean(j.deadline) : !j.deadline)) &&
    (!F.closingSoon || (du !== null && du >= 0 && du <= 7)) &&
    (!F.salaryStated || (j.salaryDisplay && !/not stated/i.test(j.salaryDisplay))) &&
    (!F.savedOnly || (window.WN_SAVED && window.WN_SAVED.has(String(j.id))));
  });
  const sort = $('#sort').value;
  out.sort((a, b) =>
    sort === 'salary' ? (b.salary || 0) - (a.salary || 0) :
    sort === 'deadline' ? String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')) :
    String(b.posted || b.verifiedDate || '').localeCompare(String(a.posted || a.verifiedDate || '')));
  return out;
}

/* Homepage stays short: latest recommended jobs are capped at 6 until the
   visitor taps Load more / View all jobs. Any active search, category or
   filter shows its full result set straight away, so picking a category or
   searching never hides matching jobs behind the cap. */
const homeJobLimit = () => window.matchMedia('(max-width:680px)').matches ? 6 : 8;
let visibleJobCount = homeJobLimit();
let showAllJobs = false;
const filtersActive = () => { const F = window.WN_FILTERS || {}; return Boolean(
  $('#q').value.trim() || $('#categoryFilter').value ||
  $('#typeFilter').value || +$('#salaryFilter').value > 0 || $('#licenceFilter').value ||
  F.industry || F.nature || F.experience || F.posted || F.deadline || F.closingSoon || F.salaryStated || F.savedOnly
); };

function render() {
  const out = filtered();
  const active = filtersActive();
  const shown = (active || showAllJobs) ? out : out.slice(0, visibleJobCount);
  $('#resultCount').textContent = active
    ? `${out.length} listing${out.length === 1 ? '' : 's'} found`
    : shown.length < out.length
      ? `Showing ${shown.length} of ${out.length} listings`
      : `Showing all ${out.length} listing${out.length === 1 ? '' : 's'}`;
  const moreWrap = $('#jobsMore');
  if (moreWrap) {
    const remaining = out.length - shown.length;
    moreWrap.hidden = active || out.length <= homeJobLimit();
    const loadBtn = $('#loadMoreJobs');
    if (loadBtn) { loadBtn.hidden = remaining <= 0; loadBtn.textContent = 'Load more jobs'; }
  }
  const t = window.WN_T ? window.WN_T() : null;
  const initials = name => { const w = String(name || 'Employer').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); return ((w[0]?.[0] || 'W') + (w[1]?.[0] || w[0]?.[1] || 'N')).toUpperCase(); };
  const ruleClass = j => ['rule-clay','rule-adire','rule-ochre',''][[...String(j.company || j.category || '')].reduce((a,c) => a + c.charCodeAt(0), 0) % 4];
  $('#jobGrid').innerHTML = shown.map(j => { const saved = window.WN_SAVED && window.WN_SAVED.has(String(j.id));
    const pay = /salary not stated/i.test(j.salaryDisplay || '') ? 'Pay not stated' : (j.salaryDisplay || 'Pay not stated');
    const meta = [j.workMode, j.type].filter((v,i,a) => v && !/not stated/i.test(v) && a.findIndex(x => String(x).toLowerCase() === String(v).toLowerCase()) === i).join(' · ');
    return `<article class="job rmJob ${ruleClass(j)}">
    <div class="rmJobTop"><span class="rmDeadline">${j.deadline ? 'Closes ' + esc(niceDate(j.deadline).replace(/ \d{4}$/, '')) : 'No closing date'}</span><button type="button" class="rmSave${saved ? ' saved' : ''}" data-save="${esc(j.id)}" aria-pressed="${String(Boolean(saved))}" aria-label="${saved ? 'Remove saved job' : 'Save job'}: ${esc(j.title)}">${saved ? '♥' : '♡'}</button></div>
    <div class="rmBrand"><span class="rmMark" aria-hidden="true">${esc(initials(j.company))}</span><p class="rmCompany">${esc(j.company)}</p></div>
    <h3><a href="${jobHref(j)}">${esc(j.title)}</a></h3>
    <p class="rmMeta"><b>${esc(expLevel(j))}</b>${meta ? ' · ' + esc(meta) : ''}</p>
    ${cardStatusLine(j)}
    <div class="rmJobFoot"><div><p class="rmPay${pay === 'Pay not stated' ? ' muted' : ''}">${esc(pay)}</p><p class="rmPlace">${esc(j.location)}</p></div><a class="btn rmView" href="${jobHref(j)}" aria-label="View job: ${esc(j.title)}">View job</a></div>
  </article>`; }).join('') || `<div class="emptyState"><h3>${t?t.noJobs:'No jobs match these filters'}</h3><p>${t?t.noJobsP:''}</p><button type="button" class="btn ghost" onclick="window.WN_CLEAR_FILTERS&&window.WN_CLEAR_FILTERS()">${t?t.clear:'Clear all'}</button> <button type="button" class="btn" onclick="window.WN_OPEN_FILTERS&&window.WN_OPEN_FILTERS()">${t?t.saveAlert:'Save this search'}</button></div>`;
  $$('#jobGrid [data-save]').forEach(b=>b.onclick=()=>{const id=String(b.dataset.save);window.WN_TOGGLE_SAVE&&window.WN_TOGGLE_SAVE(id);});
}
['q','categoryFilter','typeFilter','salaryFilter','licenceFilter','sort'].forEach(id => $('#' + id).addEventListener('input', render));
const loadMoreBtn = $('#loadMoreJobs');
if (loadMoreBtn) loadMoreBtn.onclick = () => { visibleJobCount += homeJobLimit(); render(); };
document.querySelectorAll('[data-salary="0"]').forEach(b => b.addEventListener('click', () => { showAllJobs = true; }));
$('#searchForm').onsubmit = e => {
  e.preventDefault(); render(); document.querySelector('#jobs').scrollIntoView({behavior:'smooth',block:'start'});
  if (db) db.trackEvent('search', null, { query: $('#q').value.trim(), location: '', results: filtered().length });
};
window.WN_RENDER=render; window.WN_FILTERED_COUNT=()=>filtered().length; window.WN_JOBS=()=>jobs;
renderCategories();
render();

/* Published database jobs replace the static listings when Supabase
   is configured and returns jobs. Otherwise the checked listings in
   data.js stay on screen, labelled with their checked date. */
if (db) {
  db.fetchPublishedJobs().then(dbJobs => {
    if (dbJobs.length) {
      jobs = dbJobs.filter(j=>!isExpired(j));
      usingDatabase = true;
      const note = $('#liveNote');
      if (note) note.textContent = 'Each card shows when the listing was checked, its source and the deadline where stated. Open a job for salary, requirements and the official application route.';
      renderCategories();
      render();
      if(window.WN_REFRESH_LEVEL_COUNTS)window.WN_REFRESH_LEVEL_COUNTS();
    }
  }).catch(() => { /* keep static listings */ });
}

$('#menu').onclick = () => document.querySelector('nav').classList.toggle('open');
['openCategoryDrawer','bottomCategoryBtn'].forEach(id => { const el = document.getElementById(id); if (el) el.onclick = openCategoryDrawer; });
$('#closeCategoryDrawer').onclick = closeCategoryDrawer;
$('#drawerOverlay').onclick = closeCategoryDrawer;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCategoryDrawer(); });
$('#categoryFilter').addEventListener('change', e => {
  document.querySelectorAll('[data-cat]').forEach(el => {
    const active = el.dataset.cat === e.target.value;
    el.classList.toggle('active', active);
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(active));
  });
});
if (new URLSearchParams(location.search).get('drawer') === '1') openCategoryDrawer();

document.querySelectorAll('[data-footer-category]').forEach(link => {
  link.addEventListener('click', () => selectCategory(link.dataset.footerCategory));
});
document.querySelectorAll('[data-search]').forEach(el => {
  el.addEventListener('click', event => {
    event.preventDefault();
    const term = el.dataset.search;
    $('#q').value = ''; $('#categoryFilter').value = '';
    $('#typeFilter').value = ''; $('#salaryFilter').value = '0'; $('#licenceFilter').value = ''; const lf=$('#levelFilter'); if(lf){lf.value='';lf.classList.remove('levelActive');}
    if (window.WN_FILTERS) Object.keys(window.WN_FILTERS).forEach(key => { window.WN_FILTERS[key] = typeof window.WN_FILTERS[key] === 'boolean' ? false : ''; });
    if (term === 'Lagos') $('#q').value = 'Lagos';
    else if (term === 'Remote') $('#typeFilter').value = 'Remote';
    else if (term === 'Graduate') $('#categoryFilter').value = 'Internships Graduate Trainee';
    else if (term === 'NGO') $('#categoryFilter').value = 'NGO Development';
    else if (term === 'AI') $('#categoryFilter').value = 'Tech Software Data AI';
    else if (term === 'Relocation') $('#categoryFilter').value = 'Relocation Sponsorship';
    else $('#q').value = term;
    showAllJobs = false; visibleJobCount = homeJobLimit();
    renderCategories(); render();
    document.querySelector('#jobs').scrollIntoView({ behavior:'smooth', block:'start' });
  });
});
const requestedFooterCategory = new URLSearchParams(location.search).get('category');
if (requestedFooterCategory && cats.some(c => c.name === requestedFooterCategory)) {
  $('#categoryFilter').value = requestedFooterCategory;
  renderCategories();
  render();
}

;
/* Advanced UI V2 preview layer: language, typeahead, filter sheet/chips, saved jobs.
   Job descriptions stay in the employer's original language; only site chrome translates. */
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- Language switch ---------- */
const LANGS={en:'English',pcm:'Pidgin',yo:'Yorùbá',ha:'Hausa',ig:'Igbo'};
const T={
 en:{eyebrow:'Welcome to WorkNaija Daily',h1:'Find jobs across Nigeria. Know what you\'re applying for.',ph:'Job title or keyword',search:'Search jobs',popular:'Popular:',latest:'Browse vacancies currently accepting applications',rec:'Recently added vacancies',load:'Load more jobs',view:'View job →',allFilters:'All filters',saved:'Saved',recent:'Recent:',clear:'Clear all',verified:'Checked listings',noJobs:'No jobs match these filters',noJobsP:'Try removing one filter, or save this search on this device.',saveAlert:'Save this search',showJobs:n=>'Show '+n+' job'+(n===1?'':'s')},
 pcm:{eyebrow:'Welcome to WorkNaija Daily',h1:'Find work for Nigeria, remote and relocation.',ph:'Job title or keyword',search:'Search jobs',popular:'People dey search:',latest:'Browse vacancies currently accepting applications',rec:'Recently added vacancies',load:'Load more jobs',view:'See job →',allFilters:'All filters',saved:'Saved',recent:'Recent:',clear:'Clear all',verified:'Checked listings',noJobs:'No job match these filters',noJobsP:'Remove one filter try again, or save this search for this device.',saveAlert:'Save this search',showJobs:n=>'Show '+n+' job'+(n===1?'':'s')},
 yo:{eyebrow:'Káàbọ̀ sí WorkNaija Daily',h1:'Wá iṣẹ́ ní Nàìjíríà, remote àti relocation.',ph:'Orúkọ iṣẹ́ tàbí ọ̀rọ̀',search:'Wá iṣẹ́',popular:'Èyí tí wọ́n ń wá:',latest:'Iṣẹ́ tuntun',rec:'Àwọn iṣẹ́ tó wà lọ́wọ́lọ́wọ́',load:'Fi iṣẹ́ mìíràn hàn',view:'Wo iṣẹ́ →',allFilters:'Gbogbo àyẹ̀wò',saved:'Tí a fipamọ́',recent:'Èyí tó ṣẹ̀ṣẹ̀:',clear:'Pa gbogbo rẹ́',verified:'Àwọn iṣẹ́ tí a ṣàyẹ̀wò',noJobs:'Kò sí iṣẹ́ tó bá àyẹ̀wò yìí mu',noJobsP:'Yọ àyẹ̀wò kan kúrò, tàbí fipamọ́ ìwádìí yìí sí ẹ̀rọ yìí.',saveAlert:'Fipamọ́ ìwádìí yìí',showJobs:n=>'Fi iṣẹ́ '+n+' hàn'},
 ha:{eyebrow:'Barka da zuwa WorkNaija Daily',h1:'Nemo aiki a Najeriya, na nesa da na ƙaura.',ph:'Sunan aiki ko kalma',search:'Nemo ayyuka',popular:'Ana nema:',latest:'Sabbin ayyuka',rec:'Ayyukan da suke akwai yanzu',load:'Ƙara ayyuka',view:'Duba aiki →',allFilters:'Duk tacewa',saved:'An ajiye',recent:'Na baya-bayan nan:',clear:'Share duka',verified:'Ayyukan da aka tantance',noJobs:'Babu aikin da ya dace',noJobsP:'Cire tacewa ɗaya, ko ajiye wannan bincike a wannan na’ura.',saveAlert:'Ajiye wannan bincike',showJobs:n=>'Nuna ayyuka '+n},
 ig:{eyebrow:'Nnọọ na WorkNaija Daily',h1:'Chọọ ọrụ na Naịjirịa, remote na relocation.',ph:'Aha ọrụ ma ọ bụ okwu',search:'Chọọ ọrụ',popular:'Ihe a na-achọ:',latest:'Ọrụ ọhụrụ',rec:'Ọrụ dị ugbu a',load:'Budata ọrụ ọzọ',view:'Lee ọrụ →',allFilters:'Nzacha niile',saved:'Echekwara',recent:'Nke ọhụrụ:',clear:'Hichapụ niile',verified:'Ọrụ a kwadoro',noJobs:'Ọ dịghị ọrụ dabara',noJobsP:'Wepụ otu nzacha, ma ọ bụ chekwaa ọchụchọ a na ngwaọrụ a.',saveAlert:'Chekwaa ọchụchọ a',showJobs:n=>'Gosi ọrụ '+n}
};
let lang=store.get('wn-lang','en'); if(!T[lang])lang='en';
window.WN_T=()=>T[lang];
function applyLang(){
 const t=T[lang]; document.documentElement.lang=lang==='pcm'?'en':lang;
 const set=(sel,html)=>{const el=$(sel); if(el)el.innerHTML=html};
 set('.hero h1',t.eyebrow); set('.heroSub',t.h1);
 const q=$('#q'); if(q)q.placeholder=t.ph;
 set('#searchForm .btn',t.search);
 const pop=$('.popularSearches span'); if(pop)pop.textContent=t.popular;
 set('#jobs h2',t.latest); const lm=$('#loadMoreJobs'); if(lm)lm.textContent=t.load;
 $$('.langMenu button').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-checked',b.dataset.lang===lang)}); const lc=$('.langCurrent'); if(lc)lc.textContent=LANGS[lang];
 buildChips(); renderRecent();
 if(window.WN_RENDER)window.WN_RENDER();
}
const nav=$('header.top nav');
if(nav){const sw=document.createElement('div');sw.className='langSwitch';
 sw.innerHTML=`<button type="button" class="langToggle" aria-haspopup="menu" aria-expanded="false" aria-label="Language / Èdè / Harshe"><span class="langCurrent">${LANGS[lang]}</span><span class="langArrow" aria-hidden="true">▾</span></button><div class="langMenu" role="menu" hidden>${Object.entries(LANGS).map(([k,v])=>`<button type="button" role="menuitemradio" data-lang="${k}"><span>${v}</span><span class="langCheck" aria-hidden="true">✓</span></button>`).join('')}</div>`;
 nav.after(sw);
 const toggle=sw.querySelector('.langToggle'),menu=sw.querySelector('.langMenu');
 const close=()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false');sw.classList.remove('open')};
 toggle.addEventListener('click',e=>{e.stopPropagation();const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));sw.classList.toggle('open',open);});
 menu.addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(!b)return;lang=b.dataset.lang;store.set('wn-lang',lang);applyLang();close();toggle.focus();});
 document.addEventListener('click',e=>{if(!sw.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();toggle.focus()}});}

/* ---------- Extra filter state (read by app.js filtered()) ---------- */
window.WN_FILTERS={industry:'',nature:'',experience:'',posted:'',deadline:'',savedOnly:false,closingSoon:false};
/* Homepage All levels pill: third visible filter, synced with the sheet. */
function syncLevelPill(){const el=$('#levelFilter');if(!el)return;el.value=window.WN_FILTERS.experience||'';el.classList.toggle('levelActive',Boolean(el.value));}
function refreshLevelCounts(){const el=$('#levelFilter');if(!el||!window.WN_LEVEL)return;const jobs=(window.WN_JOBS?window.WN_JOBS():(window.WORKNAIJA_JOBS||[])).filter(j=>!(j.deadline&&new Date(String(j.deadline).slice(0,10)+'T23:59:59+01:00')<new Date()));const counts={'Entry level':0,'Experienced junior':0,'Mid level':0,'Senior':0};jobs.forEach(j=>{counts[window.WN_LEVEL.label(j)]+=1;});[...el.options].forEach(o=>{o.textContent=o.value?o.value+' ('+counts[o.value]+')':'All levels ('+jobs.length+')';});syncLevelPill();}
window.WN_REFRESH_LEVEL_COUNTS=refreshLevelCounts;
/* Saved stage in the tracker is the source of truth; the two legacy
   keys mirror it for hearts and the dock badge. Unsaving a heart must
   also remove the tracker entry, or the tracker would resurrect the
   job into the saved keys on the next visit and the counts split. */
function wnTrackerItems(){const t=store.get('worknaijaTrackerV1',null);return t&&t.items&&typeof t.items==='object'?t.items:null;}
function wnSavedIds(){const items=wnTrackerItems();if(items)return Object.keys(items).filter(id=>!items[id].external&&(!items[id].stage||items[id].stage==='saved'));return [...new Set([...store.get('wn-saved',[]),...store.get('worknaijaSavedJobs',[])].map(String))];}
window.WN_SAVED=new Set(wnSavedIds());store.set('wn-saved',[...window.WN_SAVED]);store.set('worknaijaSavedJobs',[...window.WN_SAVED]);
window.WN_TOGGLE_SAVE=function(id){id=String(id);const s=window.WN_SAVED;const on=!s.has(id);on?s.add(id):s.delete(id);const items=wnTrackerItems()||{};if(on){items[id]=Object.assign({},items[id],{stage:'saved',updatedAt:new Date().toISOString()});}else if(items[id]&&(!items[id].stage||items[id].stage==='saved')){delete items[id];}store.set('worknaijaTrackerV1',{version:1,items});store.set('wn-saved',[...s]);store.set('worknaijaSavedJobs',[...s]);buildChips();if(window.WN_RENDER)window.WN_RENDER();window.dispatchEvent(new CustomEvent('wn-saved-changed',{detail:{id:id,saved:on,count:s.size}}));};

/* ---------- Filter chips + active chips ---------- */
const jobsSection=$('#jobs'), filtersEl=$('.filters');
let bar,chipRow,activeRow;
function chipDefs(){const t=T[lang];return[
 {id:'all',label:t.allFilters,cls:'allFilters'},
 {id:'remote',label:'Remote',on:()=>$('#typeFilter').value==='Remote'},
 {id:'lagos',label:'Lagos',on:()=>$('#q').value.trim().toLowerCase()==='lagos'},
 {id:'closing',label:'Closing soon',on:()=>window.WN_FILTERS.closingSoon},
 {id:'nolicence',label:'No licence needed',on:()=>$('#licenceFilter').value==='none'},
 (((window.WORKNAIJA_JOBS||[]).filter(j=>!(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date()))).filter(j=>Number(j.salary)>0).length>=10&&((window.WORKNAIJA_JOBS||[]).filter(j=>!(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date()))).filter(j=>Number(j.salary)>0).length/(window.WORKNAIJA_JOBS||[1]).length>=0.25?{id:'salary',label:'Salary stated',on:()=>window.WN_FILTERS.salaryStated}:null),
 {id:'saved',label:t.saved+` <span class="savedCount">${window.WN_SAVED.size}</span>`,on:()=>window.WN_FILTERS.savedOnly}
].filter(Boolean);}
function buildChips(){
 syncLevelPill();
 if(!chipRow)return;
 chipRow.innerHTML=chipDefs().map(c=>`<button type="button" class="fchip ${c.cls||''} ${c.on&&c.on()?'active':''}" data-chip="${c.id}">${c.label}</button>`).join('');
 buildActive();
}
function activeList(){
 const F=window.WN_FILTERS,out=[];
 const add=(key,label)=>out.push({key,label});
 if($('#q').value.trim())add('q','“'+$('#q').value.trim()+'”');
 if($('#categoryFilter').value)add('category',$('#categoryFilter').value);
 if($('#typeFilter').value)add('type',$('#typeFilter').value);
 if(+$('#salaryFilter').value>0)add('salary','₦'+(+$('#salaryFilter').value/1000)+'k+');
 if($('#licenceFilter').value)add('licence',$('#licenceFilter').value==='required'?'Licence required':'No licence stated');
 if(F.industry)add('industry',F.industry);
 if(F.nature)add('nature',F.nature);
 if(F.experience)add('experience',F.experience);
 if(F.posted)add('posted','Posted: '+F.posted);
 if(F.deadline)add('deadline','Deadline: '+F.deadline);
 if(F.closingSoon)add('closing','Closing soon');
 if(F.salaryStated)add('salaryStated','Salary stated');
 if(F.savedOnly)add('saved','Saved only');
 return out;
}
function buildActive(){
 if(!activeRow)return;
 const list=activeList();
 const escA=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));activeRow.innerHTML=list.map(a=>`<span class="achip">${escA(a.label)}<button type="button" data-clear="${a.key}" aria-label="Remove ${escA(a.label)}">×</button></span>`).join('')
  +(list.length?`<button type="button" class="clearAll" data-clear="__all">${T[lang].clear}</button>`:'');
}
function clearKey(key){
 const F=window.WN_FILTERS;
 if(key==='__all'){['q','categoryFilter','typeFilter','licenceFilter','levelFilter'].forEach(id=>$('#'+id).value='');$('#salaryFilter').value='0';
   Object.assign(F,{industry:'',nature:'',experience:'',posted:'',deadline:'',savedOnly:false,closingSoon:false,salaryStated:false});}
 else if(key==='q')$('#q').value='';
 else if(key==='location')$('#q').value='';
 else if(key==='category')$('#categoryFilter').value='';
 else if(key==='type')$('#typeFilter').value='';
 else if(key==='salary')$('#salaryFilter').value='0';
 else if(key==='licence')$('#licenceFilter').value='';
 else if(key==='closing')F.closingSoon=false;
 else if(key==='saved')F.savedOnly=false;
 else F[key]='';
 syncSheet(); buildChips(); if(window.WN_RENDER)window.WN_RENDER();
}
window.WN_CLEAR_FILTERS=()=>clearKey('__all');
if(filtersEl){
 bar=document.createElement('div');bar.className='filterBar';
 chipRow=document.createElement('div');chipRow.className='filterChips';
 activeRow=document.createElement('div');activeRow.className='activeChips';
 bar.append(chipRow,activeRow); filtersEl.before(bar);
 chipRow.addEventListener('click',e=>{
  const b=e.target.closest('[data-chip]');if(!b)return;const F=window.WN_FILTERS;
  if(b.dataset.chip==='all'){openSheet();return;}
  if(b.dataset.chip==='remote')$('#typeFilter').value=$('#typeFilter').value==='Remote'?'':'Remote';
  if(b.dataset.chip==='lagos')$('#q').value=$('#q').value.trim().toLowerCase()==='lagos'?'':'Lagos';
  if(b.dataset.chip==='closing')F.closingSoon=!F.closingSoon;
  if(b.dataset.chip==='nolicence')$('#licenceFilter').value=$('#licenceFilter').value==='none'?'':'none';
  if(b.dataset.chip==='salary')F.salaryStated=!F.salaryStated;
  if(b.dataset.chip==='saved')F.savedOnly=!F.savedOnly;
  syncSheet();buildChips();if(window.WN_RENDER)window.WN_RENDER();
 });
 activeRow.addEventListener('click',e=>{const b=e.target.closest('[data-clear]');if(b)clearKey(b.dataset.clear);});
 ['q','categoryFilter','typeFilter','salaryFilter','licenceFilter'].forEach(id=>{
  const el=document.getElementById(id); if(el)el.addEventListener('input',()=>{buildChips();syncSheet();});});
 const levelEl=document.getElementById('levelFilter');
 if(levelEl)levelEl.addEventListener('input',()=>{window.WN_FILTERS.experience=levelEl.value;syncLevelPill();buildChips();syncSheet();if(window.WN_RENDER)window.WN_RENDER();});
 refreshLevelCounts();
}

/* ---------- All-filters sheet ---------- */
const INDUSTRIES=['Healthcare','Law & Compliance','Engineering & Energy','Finance & Banking','Tech, Data & AI','Education & NGO','Business, Sales & Operations','Hospitality & Customer Service','Government & Public Service','Remote & Relocation'];
let sheet,overlay;
function sheetSelect(id,label,options){
 return `<label for="${id}">${label}</label><select id="${id}"><option value="">Any</option>${options.map(o=>`<option>${o}</option>`).join('')}</select>`;
}
function buildSheet(){
 overlay=document.createElement('div');overlay.className='filterSheetOverlay';overlay.hidden=true;
 sheet=document.createElement('aside');sheet.className='filterSheet';sheet.hidden=true;
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','All filters');
 sheet.innerHTML=`<button class="sheetClose" type="button" aria-label="Close filters">×</button>
 <h3>All filters</h3><p style="color:#475569;margin:0">Salary is shown on each card as stated. Use filters to narrow by industry and nature of work.</p>
 ${sheetSelect('fsIndustry','Industry',INDUSTRIES)}
 ${sheetSelect('fsNature','Nature of work',['Full time','Contract','Internship','Remote','Hybrid','On site','Relocation'])}
 ${sheetSelect('fsExperience','Experience level',['Entry level','Experienced junior','Mid level','Senior'])}
 ${sheetSelect('fsPosted','Posted within',['Last 3 days','Last 7 days','Last 14 days'])}
 ${sheetSelect('fsDeadline','Deadline',['Closing in 3 days','Closing in 7 days','Has deadline','Open until filled'])}
 <label for="fsSalary">Minimum salary (stated pay only)</label>
 <select id="fsSalary"><option value="0">Any salary</option><option value="200000">₦200k+</option><option value="350000">₦350k+</option><option value="500000">₦500k+</option></select>
 <label for="fsLicence">Licence</label>
 <select id="fsLicence"><option value="">Licence: any</option><option value="none">No licence stated</option><option value="required">Licence required</option></select>
 <button type="button" class="btn ghost saveSearchBtn" id="saveSearchBtn">♥ Save this search on this device</button>
 <div class="sheetFoot"><button type="button" class="btn ghost" id="sheetClear">Clear all</button><button type="button" class="btn" id="sheetShow">Show jobs</button></div>`;
 document.body.append(overlay,sheet);
 overlay.onclick=closeSheet;
 sheet.querySelector('.sheetClose').onclick=closeSheet;
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
 const F=window.WN_FILTERS;
 const bind=(id,fn)=>{const el=document.getElementById(id);el.addEventListener('input',()=>{fn(el.value);buildChips();updateSheetCount();if(window.WN_RENDER)window.WN_RENDER();});};
 bind('fsIndustry',v=>F.industry=v);bind('fsNature',v=>F.nature=v);bind('fsExperience',v=>F.experience=v);
 bind('fsPosted',v=>F.posted=v);bind('fsDeadline',v=>F.deadline=v);
 bind('fsSalary',v=>{$('#salaryFilter').value=v;});
 bind('fsLicence',v=>{$('#licenceFilter').value=v;});
 document.getElementById('sheetClear').onclick=()=>clearKey('__all');
 document.getElementById('sheetShow').onclick=()=>{closeSheet();jobsSection.scrollIntoView({behavior:'smooth'});};
 document.getElementById('saveSearchBtn').onclick=function(){
   const saved=store.get('wn-saved-searches',[]);saved.push({filters:activeList().map(a=>a.label),at:new Date().toISOString()});
   store.set('wn-saved-searches',saved);this.textContent='✓ Search saved on this device.';};
}
function syncSheet(){
 if(!sheet)return;const F=window.WN_FILTERS;
 const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||'';};
 set('fsIndustry',F.industry);set('fsNature',F.nature);set('fsExperience',F.experience);
 set('fsPosted',F.posted);set('fsDeadline',F.deadline);
 set('fsSalary',$('#salaryFilter').value);set('fsLicence',$('#licenceFilter').value);
 updateSheetCount();
}
function updateSheetCount(){
 const btn=document.getElementById('sheetShow');if(!btn)return;
 const n=window.WN_FILTERED_COUNT?window.WN_FILTERED_COUNT():0;
 btn.textContent=T[lang].showJobs(n);
}
function openSheet(){if(!sheet)buildSheet();syncSheet();overlay.hidden=false;sheet.hidden=false;document.body.style.overflow='hidden';}
function closeSheet(){if(!sheet)return;overlay.hidden=true;sheet.hidden=true;document.body.style.overflow='';}
window.WN_OPEN_FILTERS=openSheet;

/* ---------- Search typeahead + recent searches ---------- */
const q=$('#q'),form=$('#searchForm');
let ta,recentEl,taIndex=-1,taItems=[];
function suggestions(term){
 const jobs=((window.WORKNAIJA_JOBS||[]).filter(j=>!(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date()))).filter(j=>!(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date())),out=[],seen=new Set();
 const push=(label,kind)=>{const k=label.toLowerCase();if(label&&!seen.has(k)&&k.includes(term)){seen.add(k);out.push({label,kind});}};
 jobs.forEach(j=>{push(j.title,'Job');push(j.company,'Company');push(j.category,'Category');push(j.location,'Location');});
 return out.slice(0,7);
}
function renderRecent(){
 if(!recentEl)return;
 const recent=store.get('wn-recent',[]);
 const escR=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));recentEl.innerHTML=recent.length?`<span>${T[lang].recent}</span>`+recent.map(r=>`<button type="button" data-recent="${escR(r)}">${escR(r)}</button>`).join(''):'';
}
if(q&&form){
 const wrap=document.createElement('div');wrap.className='searchWrap';
 form.before(wrap);wrap.append(form);
 ta=document.createElement('div');ta.className='typeahead';ta.hidden=true;ta.setAttribute('role','listbox');wrap.append(ta);
 recentEl=document.createElement('div');recentEl.className='recentSearches';wrap.after(recentEl);
 q.setAttribute('autocomplete','off');
 const hide=()=>{ta.hidden=true;taIndex=-1;};
 const show=()=>{
   const term=q.value.trim().toLowerCase();
   if(term.length<2){hide();return;}
   taItems=suggestions(term);
   if(!taItems.length){hide();return;}
   const escT=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));ta.innerHTML=taItems.map((s,i)=>`<button type="button" role="option" aria-selected="${i===taIndex}" data-i="${i}" class="${i===taIndex?'active':''}"><span>${escT(s.label)}</span><small>${escT(s.kind)}</small></button>`).join('');
   ta.hidden=false;
 };
 const choose=label=>{
   q.value=label;hide();
   const recent=[label,...store.get('wn-recent',[]).filter(r=>r!==label)].slice(0,5);
   store.set('wn-recent',recent);renderRecent();
   q.dispatchEvent(new Event('input',{bubbles:true}));
   document.getElementById('jobs').scrollIntoView({behavior:'smooth'});
 };
 q.addEventListener('input',show);
 q.addEventListener('focus',show);
 q.addEventListener('keydown',e=>{
   if(ta.hidden)return;
   if(e.key==='ArrowDown'){e.preventDefault();taIndex=Math.min(taIndex+1,taItems.length-1);show();}
   else if(e.key==='ArrowUp'){e.preventDefault();taIndex=Math.max(taIndex-1,0);show();}
   else if(e.key==='Enter'&&taIndex>=0){e.preventDefault();choose(taItems[taIndex].label);}
   else if(e.key==='Escape')hide();
 });
 ta.addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();choose(taItems[+b.dataset.i].label);}});
 document.addEventListener('click',e=>{if(!wrap.contains(e.target))hide();});
 form.addEventListener('submit',()=>{
   const v=q.value.trim();if(!v)return;
   const recent=[v,...store.get('wn-recent',[]).filter(r=>r!==v)].slice(0,5);
   store.set('wn-recent',recent);renderRecent();hide();
 });
 recentEl.addEventListener('click',e=>{const b=e.target.closest('[data-recent]');if(b)choose(b.dataset.recent);});
}
buildChips();applyLang();
})();

;
(function(){
 const main=document.getElementById('home'); if(!main)return;
 const journey=document.createElement('section');journey.className='wnJourney';journey.id='journey';
 const journeyCards=`<article class="wnStep"><i>⌕</i><b>Search</b><span>By profession, city, remote or relocation.</span><em>Current listings</em></article>
 <article class="wnStep"><i>♥</i><b>Save</b><span>Keep a listing in this browser.</span><em>Saved on device</em></article>
 <article class="wnStep"><i>✓</i><b>Apply</b><span>Use the official employer route.</span><em>Free application fee</em></article>
 <article class="wnStep"><i>◉</i><b>Check</b><span>Read salary, deadline, NYSC and licence wording.</span><em>Before you apply</em></article>
 <article class="wnStep"><i>✦</i><b>Prepare</b><span>CV review and no-face interview practice.</span><em>Free basic options</em></article>`;
 journey.innerHTML=`<div class="wnJourneyHead"><div><p class="eyebrow">Saved jobs</p><h2>Save a listing to read again.</h2></div><p>Saved in this browser.</p></div>
 <div class="wnCarousel" tabindex="0" aria-label="How WorkNaija works"><div class="wnTrack">${journeyCards}<div class="wnTrackClone" aria-hidden="true">${journeyCards}</div></div></div>`;
 const intent=document.querySelector('.intentPaths'); main.insertBefore(journey,intent||null);
 const toast=document.createElement('div');toast.className='wnToast';toast.setAttribute('role','status');document.body.appendChild(toast);
 document.addEventListener('click',e=>{const b=e.target.closest('.saveJob,.jobSave,[data-save],button[aria-label*="Save"]');if(!b)return;b.classList.remove('wnPop');void b.offsetWidth;b.classList.add('wnPop');const sid=b.dataset?b.dataset.save:null;setTimeout(()=>{toast.textContent=(sid&&window.WN_SAVED&&!window.WN_SAVED.has(String(sid)))?'Removed from saved jobs.':'Saved in this browser.';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200);},0);});
 const nav=[...document.querySelectorAll('.mobileBottomNav a')];const setActive=()=>{let current=nav[0];nav.forEach(a=>{const id=(a.getAttribute('href')||'').split('#')[1];const el=id&&document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=a;});nav.forEach(a=>a.classList.toggle('active',a===current));};addEventListener('scroll',setActive,{passive:true});setActive();
})();

;
(function(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Secondary sections reveal once; job text and body copy are never scroll-gated.
 const targets=document.querySelectorAll('.wnPassport,.wnJourney,.honestStats,.landingPaths,.cvPageAside .panel,.ivHeroCard');
 if(reduced||!('IntersectionObserver' in window)){targets.forEach(el=>el.classList.add('wnIn'));}
 else{
  targets.forEach(el=>el.classList.add('wnReveal'));
  const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('wnIn');io.unobserve(e.target);}});},{threshold:.18,rootMargin:'0px 0px -40px'});
  targets.forEach(el=>io.observe(el));
 }
 // Honest stats count once, from real values already in the page. Reduced motion: final value stays.
 const stats=document.querySelectorAll('#statJobs,#statCategories,#statEmployers');
 const count=el=>{const end=parseInt(el.textContent,10);if(!end||reduced)return;const t0=performance.now(),dur=900;
  const tick=t=>{const p=Math.min(1,(t-t0)/dur);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick);};
  requestAnimationFrame(tick);};
 if(stats.length&&'IntersectionObserver' in window&&!reduced){
  const sio=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){count(e.target);sio.unobserve(e.target);}});},{threshold:.5});
  stats.forEach(el=>sio.observe(el));
 }
 // CV match ring: sample honesty panel, inserted once in the aside.
 const aside=document.querySelector('.cvPageAside .panel');
 if(aside&&!document.querySelector('.wnMatch')){
  const m=document.createElement('div');m.className='wnMatch';
  m.innerHTML='<svg class="wnRing" viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="26"/><circle class="bar" cx="32" cy="32" r="26"/></svg><div><b>Honest keyword match</b><span>Sample ring. Muse shows matched and missing keywords, and never invents experience to raise the score.</span></div>';
  const before=aside.querySelector('.before');aside.insertBefore(m,before||null);
  if(reduced||!('IntersectionObserver' in window))m.classList.add('wnIn');
  else{const mio=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){m.classList.add('wnIn');mio.disconnect();}});},{threshold:.4});mio.observe(m);}
 }
 // Interview waveform follows the existing voice/text toggle; no recording is started here.
 const modeRow=document.querySelector('.modeRow');
 if(modeRow&&!document.querySelector('.wnWave')){
  const w=document.createElement('div');w.className='wnWave on';w.setAttribute('aria-hidden','true');
  w.innerHTML='<i></i>'.repeat(14);modeRow.after(w);
  const voice=document.getElementById('modeVoice'),text=document.getElementById('modeText');
  if(voice)voice.addEventListener('click',()=>w.classList.add('on'));
  if(text)text.addEventListener('click',()=>w.classList.remove('on'));
 }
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
(() => {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let revealed = false;

  const wrapCount = card => {
    const count = card.querySelector('.catCount');
    if (!count || count.querySelector('.catNum')) return;
    const match = count.textContent.match(/^(\d+)(.*)$/s);
    if (!match) return;
    count.innerHTML = '<span class="catNum">' + match[1] + '</span>' + match[2];
  };

  const animateCount = card => {
    const num = card.querySelector('.catNum');
    if (!num || reduced || num.dataset.counted) return;
    const target = parseInt(num.textContent, 10);
    if (!Number.isFinite(target) || target <= 0) return;
    num.dataset.counted = '1';
    const start = performance.now(), duration = 520;
    const tick = now => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      num.textContent = String(Math.max(1, Math.round(target * eased)));
      if (p < 1) requestAnimationFrame(tick); else num.textContent = String(target);
    };
    requestAnimationFrame(tick);
  };

  const prepare = () => {
    const cards = [...grid.querySelectorAll('.cat')];
    const cols = window.innerWidth <= 760 ? 2 : window.innerWidth <= 1000 ? 3 : 4;
    cards.forEach((card, i) => {
      card.style.setProperty('--cat-i', Math.min(i, 11));
      card.style.setProperty('--cat-col', i % cols);
      wrapCount(card);
      if (revealed) animateCount(card);
      if (card.dataset.motionBound) return;
      card.dataset.motionBound = '1';
      if (finePointer && !reduced) {
        card.addEventListener('pointermove', event => {
          const r = card.getBoundingClientRect();
          const x = (event.clientX - r.left) / r.width;
          const y = (event.clientY - r.top) / r.height;
          card.style.setProperty('--glow-x', (x * 100) + '%');
          card.style.setProperty('--glow-y', (y * 100) + '%');
          card.style.setProperty('--tilt-y', ((x - .5) * 5).toFixed(2) + 'deg');
          card.style.setProperty('--tilt-x', ((.5 - y) * 5).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--tilt-x', '0deg');
          card.style.setProperty('--tilt-y', '0deg');
        });
      }
      if (!reduced) {
        card.addEventListener('pointerdown', event => {
          const r = card.getBoundingClientRect();
          const ripple = document.createElement('span');
          ripple.className = 'catRipple';
          ripple.style.left = (event.clientX - r.left) + 'px';
          ripple.style.top = (event.clientY - r.top) + 'px';
          card.appendChild(ripple);
          setTimeout(() => ripple.remove(), 600);
        });
      }
    });
  };

  prepare();
  new MutationObserver(prepare).observe(grid, { childList: true });
  window.addEventListener('resize', prepare, { passive: true });

  const reveal = () => {
    revealed = true;
    grid.classList.add('catMotionIn');
    [...grid.querySelectorAll('.cat')].forEach((card, i) => {
      setTimeout(() => animateCount(card), reduced ? 0 : i * 58 + 160);
    });
  };
  if (reduced || !('IntersectionObserver' in window)) { reveal(); return; }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { reveal(); observer.disconnect(); }
  }, { threshold: 0.10, rootMargin: '0px 0px -4% 0px' });
  observer.observe(grid);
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

;
/* Job search and career tools carousel, matching the Trust and safety strip.
   Cards are links, so the duplicated loop group is hidden from assistive
   technology and removed from the tab order. */
(function(){
"use strict";
var grid=document.querySelector("#roadmap-tools .toolGrid");
if(!grid||grid.closest(".toolsCarousel"))return;
var cards=Array.prototype.slice.call(grid.children);
if(!cards.length)return;
var carousel=document.createElement("div");carousel.className="toolsCarousel";carousel.tabIndex=0;carousel.setAttribute("aria-label","Job search and career tools");
var track=document.createElement("div");track.className="toolsTrack";
var group=document.createElement("div");group.className="toolsGroup";
cards.forEach(function(card){group.appendChild(card)});
var clone=group.cloneNode(true);clone.setAttribute("aria-hidden","true");
clone.querySelectorAll("a").forEach(function(a){a.tabIndex=-1});
track.appendChild(group);track.appendChild(clone);carousel.appendChild(track);
grid.replaceWith(carousel);
})();

;
/* Homepage Labour News carousel: one weekly story, max 4 slides. */
(function () {
  'use strict';
  var root = document.getElementById('labourCarousel');
  if (!root) return;
  var track = document.getElementById('labourSlides');
  var dotsBox = document.getElementById('labourDots');
  var pauseBtn = document.getElementById('labourPause');
  var prevBtn = document.getElementById('labourPrev');
  var nextBtn = document.getElementById('labourNext');
  var stories = [];
  var index = 0, timer = null, paused = false;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nice(v) {
    if (!v) return '';
    var d = new Date(String(v).slice(0, 10) + 'T00:00:00Z');
    return isNaN(d) ? String(v) : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  function graph(story) {
    var data = (story.chart || []).slice(0, 5);
    if (story.heroImage) return '<img src="' + esc(story.heroImage) + '" alt="" loading="lazy" decoding="async">';
    if (!data.length) return '';
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.value) || 0; }).concat([1]));
    var y = 4, rows = data.map(function (d, i) {
      var words = String(d.label || '').split(/\s+/), lines = [''];
      words.forEach(function (word) { var last = lines.length - 1; if ((lines[last] + ' ' + word).trim().length > 34 && lines[last]) lines.push(word); else lines[last] = (lines[last] + ' ' + word).trim(); });
      var bw = Math.max(10, Math.round(520 * (Number(d.value) || 0) / max));
      var fill = i === data.length - 1 ? '#1d4a36' : '#c07f1d';
      var label = lines.map(function (line, j) { return '<tspan x="0" dy="' + (j ? 22 : 0) + '">' + esc(line) + '</tspan>'; }).join('');
      var out = '<text x="0" y="' + (y + 17) + '" style="font:600 18px Inter,Arial,sans-serif;fill:#243044">' + label + '</text>' +
        '<text x="0" y="' + (y + 17 + lines.length * 22) + '" style="font:800 19px Inter,Arial,sans-serif;fill:#132238">' + esc(d.display) + '</text>' +
        '<rect x="0" y="' + (y + 26 + lines.length * 22) + '" width="' + bw + '" height="16" rx="8" fill="' + fill + '"></rect>';
      y += 52 + lines.length * 22; return out;
    }).join(''), h = y + 6;
    return '<svg viewBox="0 0 520 ' + h + '" role="img" aria-label="' + esc(story.graphCaption || story.title) + '">' + rows + '</svg>';
  }
  function render() {
    if (!stories.length) { root.hidden = true; return; }
    root.hidden = false;
    track.innerHTML = stories.map(function (s, i) {
      return '<article class="labourSlide' + (i === index ? ' active' : '') + '" aria-hidden="' + (i !== index) + '">' +
        '<a class="labourSlideGraph" href="/labour-news/' + encodeURIComponent(s.slug) + '" aria-label="Read: ' + esc(s.title) + '" tabindex="' + (i === index ? '0' : '-1') + '">' + graph(s) + '</a>' +
        '<div class="labourSlideText"><p class="lnMeta"><span>' + esc(s.category) + '</span> · ' + esc(nice(s.publishedAt)) + '</p>' +
        '<h3><a href="/labour-news/' + encodeURIComponent(s.slug) + '" tabindex="' + (i === index ? '0' : '-1') + '">' + esc(s.title) + '</a></h3>' +
        '<p>' + esc(s.summary) + '</p><a class="lnRead" href="/labour-news/' + encodeURIComponent(s.slug) + '" tabindex="' + (i === index ? '0' : '-1') + '">Read story →</a></div></article>';
    }).join('');
    dotsBox.innerHTML = stories.map(function (s, i) {
      return '<button type="button" class="' + (i === index ? 'active' : '') + '" data-labour-dot="' + i + '" aria-label="Show story ' + (i + 1) + ': ' + esc(s.title) + '" aria-current="' + (i === index) + '"></button>';
    }).join('');
    dotsBox.querySelectorAll('[data-labour-dot]').forEach(function (b) {
      b.addEventListener('click', function () { go(Number(b.dataset.labourDot)); restart(); });
    });
    var single = stories.length < 2;
    [prevBtn, nextBtn, pauseBtn].forEach(function (b) { if (b) b.hidden = single; });
    dotsBox.hidden = single;
  }
  function go(next) { index = (next + stories.length) % stories.length; render(); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function start() {
    stop();
    if (paused || reduced || stories.length < 2 || document.hidden) return;
    timer = setInterval(function () { go(index + 1); }, 6000);
  }
  function restart() { start(); }
  function setPaused(value) {
    paused = value;
    if (pauseBtn) { pauseBtn.textContent = paused ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-pressed', String(paused)); }
    start();
  }
  if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); restart(); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); restart(); });
  if (pauseBtn) pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  document.addEventListener('visibilitychange', start);
  var touchX = null;
  root.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; stop(); }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (touchX == null) return;
    var dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
    start();
  }, { passive: true });
  if (reduced && pauseBtn) { paused = true; pauseBtn.textContent = 'Play'; pauseBtn.setAttribute('aria-pressed', 'true'); }

  fetch('/api/labour-news', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      stories = ((data && data.stories) || []).slice(0, 4);
      index = 0; render(); start();
    })
    .catch(function () { /* static fallback slide in the page stays visible */ });
})();

