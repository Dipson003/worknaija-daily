'use strict';
// Employer credibility profiles, built only from WorkNaija's own records:
// published job rows, employer records created in Admin, and (once SQL 012
// has run) the employer listing history table that keeps pay/deadline
// outcomes after an expired job is deleted. No ratings, no estimates.
const slugify = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160);
const dateOnly = v => v ? String(v).slice(0, 10) : '';
const hostOf = v => { try { return new URL(String(v || '')).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } };
const payStated = j => Boolean(j && j.salaryDisplay && !/salary not stated|pay not stated/i.test(j.salaryDisplay));

function normalizeEmployer(row) {
  if (!row) return null;
  return {
    id: row.id || null,
    name: row.name || '',
    slug: row.slug || slugify(row.name),
    sector: row.sector || '',
    location: row.location || '',
    website: row.website || '',
    careersUrl: row.careers_url || row.careersUrl || '',
    description: row.description || '',
    verificationStatus: row.verification_status || '',
    verifiedAt: dateOnly(row.verified_at),
    profileStatus: ['active', 'recheck', 'scam_warning'].includes(row.profile_status) ? row.profile_status : 'active',
    warningNote: row.warning_note || '',
    verificationNote: row.verification_note || '',
    updatedAt: row.updated_at || ''
  };
}

async function fetchEmployers() {
  const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!base || !key) return { employers: [], history: [] };
  const h = { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' };
  const get = async path => {
    try {
      const r = await fetch(base + path, { headers: h });
      if (!r.ok) return [];
      const rows = await r.json();
      return Array.isArray(rows) ? rows : [];
    } catch (e) { return []; }
  };
  const [employers, history] = await Promise.all([
    get('/rest/v1/employers?select=*&order=name.asc&limit=1000'),
    // Missing table (SQL 012 not run yet) returns an error body, not rows;
    // get() turns that into [] and profiles fall back to current job rows.
    get('/rest/v1/employer_listing_history?select=*&order=recorded_at.desc&limit=1000')
  ]);
  return { employers: employers.map(normalizeEmployer).filter(e => e && e.slug), history };
}

async function fetchEmployerForJob(job) {
  const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!base || !key || !job) return null;
  const filter = job.employerId
    ? 'id=eq.' + encodeURIComponent(job.employerId)
    : 'slug=eq.' + encodeURIComponent(slugify(job.company));
  try {
    const r = await fetch(base + '/rest/v1/employers?select=*&' + filter + '&limit=1', {
      headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' }
    });
    if (!r.ok) return null;
    const rows = await r.json();
    return Array.isArray(rows) && rows[0] ? normalizeEmployer(rows[0]) : null;
  } catch (e) { return null; }
}

// Group jobs (and history rows) into one profile per employer. A job links
// to an employer record by employer_id when set, otherwise by company slug,
// so current listings are backfilled on the page even before SQL 012 links
// the rows in the database.
function buildProfiles(jobs, employers, history, isExpired) {
  const bySlug = new Map();
  const byId = new Map();
  for (const e of employers || []) { bySlug.set(e.slug, { record: e, jobs: [], history: [] }); if (e.id) byId.set(e.id, bySlug.get(e.slug)); }
  const ensure = (slug, name) => {
    if (!bySlug.has(slug)) bySlug.set(slug, { record: normalizeEmployer({ name: name || slug, slug }), jobs: [], history: [] });
    return bySlug.get(slug);
  };
  for (const j of jobs || []) {
    const linked = (j.employerId && byId.get(j.employerId)) || ensure(slugify(j.company), j.company);
    linked.jobs.push(j);
  }
  for (const row of history || []) {
    const slug = row.employer_slug || slugify(row.company);
    if (!slug) continue;
    ensure(slug, row.company).history.push(row);
  }
  const profiles = [];
  for (const { record, jobs: list, history: hist } of bySlug.values()) {
    const open = list.filter(j => !isExpired(j));
    const closed = list.filter(j => isExpired(j));
    // History rows for jobs still present as rows would double count; the
    // history table is written when a job is deleted, so only count rows
    // whose job slug is no longer a live row.
    const liveSlugs = new Set(list.map(j => j.slug));
    const past = (hist || []).filter(r => !liveSlugs.has(r.job_slug));
    const checked = list.length + past.length;
    const payCount = list.filter(payStated).length + past.filter(r => r.pay_stated).length;
    const closedTotal = closed.length + past.length;
    const closedOnTime = closed.length + past.filter(r => r.deadline_outcome === 'closed_on_deadline').length;
    const extended = past.filter(r => r.deadline_outcome === 'extended').length;
    const removedEarly = past.filter(r => r.deadline_outcome === 'removed_early').length;
    const leftOpen = past.filter(r => r.deadline_outcome === 'left_open_past_deadline').length;
    const lastChecked = list.map(j => j.verifiedDate).filter(Boolean).sort().pop() || record.verifiedAt || '';
    const sourceHosts = [...new Set(list.map(j => hostOf(j.sourceUrl || j.applyUrl)).filter(Boolean))];
    const applyHosts = [...new Set(list.map(j => hostOf(j.applyUrl)).filter(Boolean))];
    const officialHost = hostOf(record.website || record.careersUrl);
    profiles.push({
      ...record,
      name: record.name || (list[0] && list[0].company) || record.slug,
      jobs: list, openJobs: open, closedJobs: closed, pastListings: past,
      openCount: open.length, checkedCount: checked,
      payStatedCount: payCount, closedTotal, closedOnTime, extended, removedEarly, leftOpen,
      lastChecked, sourceHosts, applyHosts, officialHost,
      domainMatch: officialHost ? applyHosts.includes(officialHost) : null,
      categories: [...new Set(list.map(j => j.category).filter(Boolean))],
      locations: [...new Set(list.map(j => j.location).filter(Boolean))]
    });
  }
  return profiles.sort((a, b) => b.openCount - a.openCount || a.name.localeCompare(b.name));
}

const employerUrl = (site, p) => `${site}/employers/${encodeURIComponent(p.slug)}`;
// Thin-profile guard: a one-job employer with no website, careers page or
// description stays reachable but out of the index and sitemap. Warning and
// recheck profiles stay indexable so people searching the name find them.
const isIndexableProfile = p => Boolean(p) && (
  p.profileStatus === 'recheck' || p.profileStatus === 'scam_warning' ||
  (p.openCount > 0 && (p.openCount >= 2 || Boolean(p.website || p.careersUrl || p.description)))
);

module.exports = { slugify, hostOf, payStated, normalizeEmployer, fetchEmployers, fetchEmployerForJob, buildProfiles, employerUrl, isIndexableProfile };
