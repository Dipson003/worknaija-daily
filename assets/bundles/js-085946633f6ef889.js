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
/* Shared Paystack TEST checkout starter. No keys in the browser: the server
   creates the hosted checkout from the Supabase payment record. */
(function () {
  'use strict';
  function start(reference, email) {
    try { sessionStorage.setItem('worknaijaPayment', JSON.stringify({ reference: reference, email: email })); } catch (e) {}
    return fetch('/api/paystack/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: reference, email: email })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.authorizationUrl) {
          throw new Error(data.error || 'Paystack test checkout is not available yet. No payment was taken.');
        }
        window.location.href = data.authorizationUrl;
        return data;
      });
    });
  }
  window.WorkNaijaPaystack = { start: start };
})();

;
/* Pay + payment-return pages. Reference/email only; amount comes from server. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var menu = $('#menu');
  if (menu) menu.onclick = function () {
    var nav = document.querySelector('header nav');
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  };
  var params = new URLSearchParams(location.search);
  var stored = {};
  try { stored = JSON.parse(sessionStorage.getItem('worknaijaPayment') || '{}'); } catch (e) {}

  var payForm = $('#payForm');
  if (payForm) {
    $('#payReference').value = params.get('reference') || stored.reference || '';
    $('#payEmail').value = params.get('email') || stored.email || '';
    payForm.onsubmit = function (e) {
      e.preventDefault();
      var msg = $('#payMsg'), button = $('#paySubmit');
      button.disabled = true;
      msg.textContent = 'Opening secure Paystack test checkout…';
      window.WorkNaijaPaystack.start($('#payReference').value.trim(), $('#payEmail').value.trim())
        .catch(function (err) { msg.textContent = err.message; button.disabled = false; });
    };
  }

  var verifyForm = $('#verifyForm');
  if (verifyForm) {
    $('#verifyReference').value = params.get('payment') || stored.reference || '';
    $('#verifyEmail').value = stored.email || '';
    var run = function () {
      var msg = $('#verifyMsg');
      var reference = $('#verifyReference').value.trim();
      var email = $('#verifyEmail').value.trim();
      if (!reference || !email) { msg.textContent = 'Add the payment reference and the email used for the request.'; return; }
      msg.textContent = 'Checking the payment with Paystack…';
      fetch('/api/paystack/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: reference, email: email })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || 'Verification failed.');
          if (data.payment && data.payment.manualApproval === 'approved') {
            msg.textContent = 'Payment approved by WorkNaija. Reference ' + data.payment.reference + '.';
          } else if (data.paid || (data.payment && data.payment.paid)) {
            msg.textContent = 'Test payment recorded for ' + data.payment.label + ' (reference ' + data.payment.reference + '). WorkNaija manual approval is next; work or Featured placement starts only after that approval.';
          } else {
            msg.textContent = data.message || 'Payment not confirmed yet. If you just paid, wait a moment and check again.';
          }
        });
      }).catch(function (err) { msg.textContent = err.message; });
    };
    verifyForm.onsubmit = function (e) { e.preventDefault(); run(); };
    if ($('#verifyReference').value && $('#verifyEmail').value) run();
  }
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

