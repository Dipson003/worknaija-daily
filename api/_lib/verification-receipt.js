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
  'fuzu.com', 'jobgurus.com.ng', 'nigerianjobhub.com', 'hotjobsng.com'
];
const ATS_HOSTS = [
  'workable.com', 'greenhouse.io', 'lever.co', 'ashbyhq.com',
  'smartrecruiters.com', 'bamboohr.com', 'zohorecruit.com', 'recruitee.com',
  'breezy.hr', 'workdayjobs.com', 'successfactors.com', 'taleo.net'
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
  if (/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$/.test(host)) return 'government_portal';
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
    reportUrl: '/scam-checker?job=' + encodeURIComponent(job.slug || '') + '#report'
  };
}

module.exports = {
  SOURCE_TYPES, FEE_POSITIONS, hostOf, rootDomain, sameDomain,
  domainState, inferSourceType, feePosition, payStated, buildReceipt
};
