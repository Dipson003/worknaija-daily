'use strict';

const SOURCE_TYPES = {
  employer_careers: 'Employer careers page',
  employer_website: 'Employer website',
  government_portal: 'Government portal',
  job_board: 'Job board listing',
  direct_employer_message: 'Direct employer message'
};
const FEE_POSITIONS = ['none_requested', 'not_checked', 'requested_held'];
const JOB_BOARDS = [
  'myjobmag.com', 'hotnigerianjobs.com', 'jobzilla.ng', 'linkedin.com',
  'indeed.com', 'glassdoor.com', 'jobberman.com', 'careers24.com',
  'ngcareers.com', 'findajobinafrica.com', 'reliefweb.int', 'unjobs.org',
  'devex.com', 'idealist.org', 'jobberman.com.gh', 'brightermonday.co.ke',
  'fuzu.com', 'jobgurus.com.ng', 'nigerianjobhub.com', 'hotjobsng.com',
  'hembarecruiter.com', 'myngojobs.com', 'entrylevel.ng'
];
const ATS_HOSTS = [
  'workable.com', 'greenhouse.io', 'lever.co', 'ashbyhq.com',
  'smartrecruiters.com', 'bamboohr.com', 'zohorecruit.com', 'recruitee.com',
  'breezy.hr', 'workdayjobs.com', 'successfactors.com', 'taleo.net',
  'avature.net', 'flair.hr', 'applytojob.com', 'simplicant.com',
  'pageuppeople.com', 'icims.com', 'jobvite.com', 'teamtailor.com',
  'personio.com', 'jazzhr.com', 'applicantpro.com'
];

const hostOf = value => {
  try { return new URL(String(value || '')).hostname.replace(/^www\./, '').toLowerCase(); }
  catch (e) { return ''; }
};
const pathOf = value => {
  try { return new URL(String(value || '')).pathname.toLowerCase(); }
  catch (e) { return ''; }
};
function rootDomain(host) {
  const parts = String(host || '').toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const secondLevel = ['co', 'com', 'org', 'net', 'gov', 'ac', 'edu'];
  if (parts[parts.length - 1].length === 2 && secondLevel.includes(parts[parts.length - 2])) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}
const sameDomain = (a, b) => Boolean(a && b && rootDomain(a) === rootDomain(b));
const isKnown = (host, list) => list.some(item => sameDomain(host, item));

function officialHosts(employer) {
  if (!employer) return [];
  return [...new Set([employer.website, employer.careersUrl, employer.careers_url]
    .map(hostOf).filter(Boolean))];
}
function domainState(job, employer) {
  const sourceHost = hostOf(job && (job.sourceUrl || job.source_url || job.applyUrl || job.apply_url));
  const official = officialHosts(employer);
  if (!official.length) return { state: 'no_official', sourceHost, officialHost: '' };
  const match = official.find(host => sameDomain(sourceHost, host));
  return match
    ? { state: 'match', sourceHost, officialHost: match }
    : { state: 'mismatch', sourceHost, officialHost: official[0] };
}
function inferSourceType(job, employer) {
  const stored = job && (job.sourceType || job.source_type);
  if (SOURCE_TYPES[stored]) return stored;
  const sourceUrl = job && (job.sourceUrl || job.source_url || job.applyUrl || job.apply_url);
  const host = hostOf(sourceUrl);
  if (!host) return '';
  if (isGov(host)) return 'government_portal';
  if (isKnown(host, JOB_BOARDS)) return 'job_board';
  if (isKnown(host, ATS_HOSTS)) return 'employer_careers';
  const domain = domainState(job, employer);
  if (domain.state === 'match') {
    return /career|vacanc|recruit|jobs?(\/|$)/.test(pathOf(sourceUrl))
      ? 'employer_careers' : 'employer_website';
  }
  return '';
}
function feePosition(job) {
  const stored = job && (job.feePosition || job.fee_position);
  if (FEE_POSITIONS.includes(stored)) return stored;
  const note = String((job && (job.verificationNote || job.verification_note)) || '').toLowerCase();
  if (/no fee[^.]{0,80}(bvn|otp)|(fee|bvn|otp)[^.]{0,80}none requested|never pay/.test(note)) {
    return 'none_requested';
  }
  return '';
}
function payStated(job) {
  const text = String((job && (job.salaryDisplay || job.salary_display || job.salary_text)) || '');
  return Boolean(text && !/salary not stated|pay not stated/i.test(text));
}
function buildReceipt(job, employer, options = {}) {
  const sourceUrl = job.sourceUrl || job.source_url || job.applyUrl || job.apply_url || '';
  const sourceHost = hostOf(sourceUrl);
  const sourceType = inferSourceType(job, employer);
  const domain = domainState(job, employer);
  const fee = feePosition(job);
  const profileStatus = employer && (employer.profileStatus || employer.profile_status) || 'active';
  const pausedReason = profileStatus === 'scam_warning'
    ? 'scam_warning'
    : profileStatus === 'recheck'
      ? 'recheck'
      : fee === 'requested_held' ? 'fee_requested' : '';
  const officialSource = ['employer_careers', 'employer_website', 'government_portal'].includes(sourceType);
  const stamp = pausedReason === 'scam_warning'
    ? 'SCAM WARNING'
    : pausedReason
      ? 'DO NOT APPLY YET'
      : options.expired
        ? 'DEADLINE PASSED'
        : domain.state === 'match' && officialSource && fee === 'none_requested'
          ? 'SOURCE CHECKED'
          : 'SOURCE RECORDED';
  return {
    sourceUrl,
    sourceHost,
    sourceType,
    sourceLabel: SOURCE_TYPES[sourceType] || 'Source recorded in Admin',
    domainState: domain.state,
    officialHost: domain.officialHost,
    mismatchReason: job.domainMismatchReason || job.domain_mismatch_reason || '',
    checkedDate: job.verifiedDate || job.verified_at || '',
    postedDate: job.posted || job.posted_at || '',
    salaryStated: payStated(job),
    salaryDisplay: job.salaryDisplay || job.salary_display || job.salary_text || 'Salary not stated',
    deadline: job.deadline || '',
    note: job.verificationNote || job.verification_note || '',
    feePosition: fee,
    profileStatus,
    warningNote: employer && (employer.warningNote || employer.warning_note) || '',
    paused: Boolean(pausedReason),
    pausedReason,
    stamp,
    employerSlug: employer && employer.slug || options.employerSlug || '',
    reportUrl: '/scam-checker?job=' + encodeURIComponent(job.slug || '') + '#report',
    route: applyRoute(job, employer)
  };
}

const BOARD_NAMES = {
  'myjobmag.com': 'MyJobMag', 'hotnigerianjobs.com': 'Hot Nigerian Jobs',
  'jobzilla.ng': 'Jobzilla', 'linkedin.com': 'LinkedIn',
  'hembarecruiter.com': 'HembaRecruiter', 'myngojobs.com': 'MyNGOJobs',
  'entrylevel.ng': 'EntryLevel', 'jobberman.com': 'Jobberman',
  'indeed.com': 'Indeed', 'glassdoor.com': 'Glassdoor',
  'ngcareers.com': 'NGCareers', 'reliefweb.int': 'ReliefWeb'
};
const boardName = host => BOARD_NAMES[rootDomain(host)] || host || 'the original site';
const isBoard = host => isKnown(host, JOB_BOARDS);
const isAts = host => isKnown(host, ATS_HOSTS);
const isGov = host => /(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$|(^|\.)nhs\.uk$/.test(host || '');

function extractEmails(text) {
  const found = String(text || '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
  return [...new Set(found.map(e => e.replace(/[.,;:]+$/, '')))]
    .filter(e => !/worknaija|adeyemildpp|example\.|@gmail\.com$/i.test(e) || /gmail/i.test(e))
    .filter(e => !/worknaija|adeyemildpp|example\./i.test(e));
}
function extractSubject(text, title) {
  const t = String(text || '');
  const patterns = [
    /subject(?:\s+line)?\s*(?:is|:|of)?\s*["“]([^"”]{3,90})["”]/i,
    /using\s+["“]?([^"”.,;]{3,90}?)["”]?\s+as\s+(?:the\s+)?subject/i,
    /with\s+(?:the\s+)?subject\s+["“]?([^"”.,;]{3,90})/i,
    /subject\s*:\s*([^\n.,;]{3,90})/i
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m && m[1] && !/@/.test(m[1])) return m[1].trim().replace(/\s+/g, ' ');
  }
  return '';
}
/* The apply route is generated from the actual destination, never typed by
   hand. A direct employer email recorded in the listing text outranks a
   third-party board button; the board stays as the original-vacancy link. */
function applyRoute(job, employer) {
  job = job || {};
  const applyUrl = job.applyUrl || job.apply_url || '';
  const sourceUrl = job.sourceUrl || job.source_url || '';
  const foundOnUrl = job.foundOnUrl || job.found_on_url || (isBoard(hostOf(sourceUrl)) ? sourceUrl : isBoard(hostOf(applyUrl)) ? applyUrl : '');
  const text = [job.description, job.howToApply, job.how_to_apply, job.summary].filter(Boolean).join(' ');
  const buried = extractEmails(text);
  const storedType = job.applyRouteType || job.apply_route_type || '';
  const storedEmail = job.applyEmail || job.apply_email || '';
  const storedSubject = job.applySubject || job.apply_subject || '';
  const subject = storedSubject || extractSubject(text, job.title);
  const mailto = /^mailto:/i.test(applyUrl) ? applyUrl.slice(7).split('?')[0] : '';
  const email = storedEmail || mailto || (isBoard(hostOf(applyUrl)) || !applyUrl ? buried[0] || '' : '');
  const applyHost = hostOf(applyUrl);
  let type = '';
  if (['employer_email', 'employer_site', 'official_portal', 'third_party_listing', 'none_found'].includes(storedType)) type = storedType;
  else if (email) type = 'employer_email';
  else if (!applyUrl) type = 'none_found';
  else if (isBoard(applyHost)) type = 'third_party_listing';
  else if (isAts(applyHost) || isGov(applyHost)) type = 'official_portal';
  else type = 'employer_site';
  if (type === 'employer_email' && !email) type = applyUrl ? 'third_party_listing' : 'none_found';
  const foundHost = hostOf(foundOnUrl);
  const href = type === 'employer_email'
    ? 'mailto:' + email + (subject ? '?subject=' + encodeURIComponent(subject) : '')
    : applyUrl;
  const label = type === 'employer_email' ? 'Apply by email'
    : type === 'employer_site' ? 'Apply on employer site'
    : type === 'official_portal' ? 'Apply on official portal'
    : type === 'third_party_listing' ? 'View original vacancy on ' + boardName(applyHost || foundHost)
    : 'Apply route not recorded';
  const trustLabel = type === 'third_party_listing' || (foundHost && isBoard(foundHost))
    ? 'Third-party listing checked — employer website not independently confirmed'
    : type === 'official_portal'
      ? 'Official recruitment portal checked'
      : 'Employer website checked';
  return {
    type, label, href, email: type === 'employer_email' ? email : '',
    subject: type === 'employer_email' ? subject : '',
    applyUrl, applyHost, foundOnUrl, foundHost,
    foundName: foundHost ? boardName(foundHost) : '',
    trustLabel,
    identityConfirmed: Boolean(job.identityConfirmed || job.identity_confirmed ||
      (employer && (employer.identityConfirmed || employer.identity_confirmed))),
    buriedEmail: buried[0] || ''
  };
}

/* Short source status for job cards (variant A): one compact line under
   location. Same truth as the receipt, never a blanket verified claim. */
function cardStatus(job, employer) {
  const r = buildReceipt(job, employer);
  if (r.pausedReason === 'scam_warning') return { label: 'Scam warning: do not apply', tone: 'warn' };
  if (r.paused) return { label: 'Do not apply yet', tone: 'warn' };
  const t = r.route.trustLabel;
  if (/^Third-party/.test(t)) return { label: 'Third-party listing checked', tone: 'third' };
  if (/^Official/.test(t)) return { label: 'Official portal checked', tone: 'ok' };
  return { label: 'Employer website checked', tone: 'ok' };
}

module.exports = {
  SOURCE_TYPES, FEE_POSITIONS, hostOf, rootDomain, sameDomain,
  domainState, inferSourceType, feePosition, payStated, buildReceipt,
  JOB_BOARDS, ATS_HOSTS, BOARD_NAMES, boardName, isBoard, isAts, isGov,
  extractEmails, extractSubject, applyRoute, cardStatus
};
