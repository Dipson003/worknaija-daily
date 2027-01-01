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
/* WorkNaija Interview Confidence Coach. Transparent rule-based practice
feedback on this device. Not a human interviewer, not an accent judge,
and not presented as AI. */
(function(){'use strict';
var ROLE_BANK={
general:{label:'General / Graduate & NYSC',keywords:['experience','skill','learn','team','result','responsible','project'],questions:[
['Tell me about yourself.','Warm up','Present tense for who you are now, past tense for proof, future tense for why this role. 60 to 90 seconds.','present'],
['Tell me about a time you solved a difficult problem.','Proof story','STAR: Situation, Task, Action, Result. Past tense carries the story.','past'],
['Why do you want this role, and why this company?','Role fit','Name something specific about the employer. No generic praise.','present'],
['What is your greatest strength, with a real example?','Strength','Claim, example, result. One strength proved well beats five listed.','past'],
['How do you handle pressure or a tight deadline?','Working style','One real example, then your method.','past'],
['What salary are you expecting, and when can you start?','Close','Clear range, location plan and notice period. No apology.','future'],
['Do you have any questions for us?','Close','Ask about success in 90 days, the team and next steps.','future']]},
customer:{label:'Customer Service / Support',keywords:['customer','resolve','listen','complaint','satisfaction','ticket','empathy','follow up'],questions:[
['Tell me about yourself and your customer service experience.','Warm up','Who you are, where you served customers, one result.','present'],
['Tell me about an angry customer you calmed down.','Proof story','Past tense. What they said, what you did, how it ended.','past'],
['A customer is shouting and others are watching. What do you do?','Scenario','Listen, acknowledge, move, solve, follow up.','present'],
['How do you handle a problem you cannot solve immediately?','Escalation','Ownership: timeline, escalation, updates, no disappearing.','present'],
['Which tools have you used: CRM, ticketing, phone or chat systems?','Tools','Only tools you truly use. Say what you are learning honestly.','past'],
['Why should we trust you with our customers?','Trust','Proof of patience, accuracy and follow-through.','present'],
['What salary are you expecting, and can you work shifts?','Close','Be clear and honest about shifts and start date.','future']]},
admin:{label:'Admin / Operations / EA',keywords:['organise','schedule','record','document','deadline','coordinate','report','process','follow up'],questions:[
['Tell me about yourself and the operations work you have done.','Warm up','Scope, systems and one measurable result.','present'],
['Tell me about a time you fixed a broken process or messy record.','Proof story','Past tense STAR story with before and after.','past'],
['Your manager gives you five urgent tasks at once. How do you prioritise?','Scenario','Impact, deadline, owner, communication.','present'],
['How do you keep documents and records accurate?','Accuracy','Naming, checks, versions, backup, confidentiality.','present'],
['Which tools do you use: Excel, Google Workspace, email, calendars?','Tools','Real proficiency only, with examples.','past'],
['Tell me about a deadline you nearly missed. What happened?','Honesty','Own it, explain the fix, show the lesson.','past'],
['When can you start, and what salary range works for you?','Close','Clear and calm.','future']]},
sales:{label:'Sales / Business Development',keywords:['customer','target','pipeline','follow up','revenue','lead','close','relationship','product'],questions:[
['Sell yourself to me in one minute.','Warm up','Value, proof, fit. Confident, not boastful.','present'],
['Tell me about a difficult sale you closed, or one you lost.','Proof story','Past tense. Numbers only if they are real.','past'],
['A prospect says your price is too high. What do you say?','Objection','Value before discount. Ask, listen, reframe.','present'],
['How do you find and follow up new leads?','Pipeline','Daily method, records, follow-up rhythm.','present'],
['How do you handle rejection and slow months?','Resilience','Example plus system, not just motivation.','past'],
['What do you know about our product and customers?','Research','Specifics beat generic praise.','present'],
['What salary and commission structure are you expecting?','Close','Base, commission and target clarity.','future']]},
teaching:{label:'Teaching / Education',keywords:['student','lesson','class','curriculum','assess','parent','learning','discipline','subject'],questions:[
['Tell me about yourself as a teacher.','Warm up','Subject, levels taught, philosophy in one line.','present'],
['Tell me about a lesson that worked very well. Why did it work?','Proof story','Past tense: plan, activity, evidence of learning.','past'],
['A class is noisy and not listening. What do you do?','Scenario','Calm routine, positive discipline, no shouting match.','present'],
['How do you support a student who is falling behind?','Inclusion','Diagnose, scaffold, check, involve parents early.','present'],
['How do you assess learning beyond examinations?','Assessment','Questions, tasks, feedback, records.','present'],
['What is your NYSC and licence position, honestly?','Eligibility','State it plainly and say what you are doing about gaps.','present'],
['When can you start, and what salary are you expecting?','Close','Clear range and availability.','future']]},
hr:{label:'HR / People Operations',keywords:['employee','recruit','onboard','policy','confidential','performance','training','record','manager'],questions:[
['Tell me about your HR or people operations experience.','Warm up','Hiring, onboarding, records, reviews, payroll support.','present'],
['Tell me about a difficult employee issue you handled.','Proof story','Past tense, confidentiality protected, fair process.','past'],
['How would you run recruitment for a role you have never hired before?','Scenario','Brief, scorecard, sourcing, structured interviews.','future'],
['How do you keep employee records confidential and accurate?','Trust','Access control, checks, retention, discretion.','present'],
['A manager wants to skip the process for a favourite candidate. What do you do?','Integrity','Respectful pushback with policy and risk.','present'],
['Which HR tools or spreadsheets have you used?','Tools','Honest proficiency with examples.','past'],
['What salary are you expecting, and when can you start?','Close','Clear and professional.','future']]},
tech:{label:'Tech / Data / AI Support',keywords:['build','data','user','test','debug','tool','project','deploy','support','document'],questions:[
['Tell me about yourself and the products or systems you have built or supported.','Warm up','Users, problem, your part, result.','present'],
['Tell me about a hard bug or data problem you solved.','Proof story','Past tense: symptom, investigation, fix, prevention.','past'],
['A user reports a problem you cannot reproduce. What do you do?','Scenario','Questions, logs, environment, workaround, updates.','present'],
['How do you learn a new tool quickly?','Learning','Method plus a recent real example.','present'],
['Explain a technical issue to a non-technical manager.','Communication','Impact first, plain language, options, timeline.','present'],
['What are you building or practising right now?','Growth','Honest current level, no inflated titles.','present'],
['What salary are you expecting, and are you open to remote work?','Close','Range, timezone, availability.','future']]},
health:{label:'Healthcare / NGO / Programme',keywords:['patient','community','safeguarding','record','referral','programme','report','field','consent'],questions:[
['Tell me about yourself and your health or programme experience.','Warm up','Setting, population served, your responsibility.','present'],
['Tell me about a difficult field or patient situation you handled.','Proof story','Past tense, privacy protected, protocol followed.','past'],
['What do you do when you notice a safeguarding concern?','Safeguarding','Safety first, report properly, document.','present'],
['How do you keep accurate records under pressure?','Records','Contemporaneous notes, checks, confidentiality.','present'],
['How do you work with a community that does not trust your programme?','Community','Listen, local leaders, consistency, feedback.','present'],
['What licences or certifications do you hold, honestly?','Eligibility','Exact status, renewal dates, gaps stated plainly.','present'],
['When can you start, and are you willing to travel or relocate?','Close','Honest availability and location plan.','future']]}
};
var CATEGORY_BANK={
'Medicine Healthcare Nursing Pharmacy':{keywords:['patient','clinical','safety','record','referral','protocol','consent'],technical:['How do you assess a patient whose condition is changing quickly?','How do you prevent medication or documentation errors during a busy shift?','When would you escalate or refer a case beyond your scope?'],scenario:'A patient refuses treatment and the family is pressuring you. What do you do?',licence:'Which clinical licence or registration do you hold, and is it current?',employer:['What patient load and supervision should I expect?','How are emergencies and referrals handled here?']},
'Law Legal':{keywords:['client','case','evidence','deadline','confidential','draft','court','compliance'],technical:['How do you research and build advice on an unfamiliar legal issue?','How do you manage court, filing and client deadlines without missing one?','How do you protect confidentiality when a client asks for another party’s information?'],scenario:'A client wants you to hide a material fact. How do you respond?',licence:'What is your Call to Bar, practising or other legal qualification status?',employer:['What mix of advisory, drafting and court work does this role carry?','Who reviews work before it goes to clients or court?']},
'Engineering Construction':{keywords:['safety','design','site','quality','drawing','risk','maintenance','standard'],technical:['How do you check that work on site matches drawings and specifications?','Tell me how you diagnose a recurring technical fault.','How do you plan work so safety, quality and deadline are all protected?'],scenario:'A contractor wants to skip a safety or quality step to save time. What do you do?',licence:'Which engineering registration, trade certificate or safety certification do you hold?',employer:['What standards and permit-to-work system does the site use?','What tools, drawings and support will be available?']},
'Finance Accounting Banking':{keywords:['reconcile','control','audit','risk','report','accuracy','compliance','cash'],technical:['How do you investigate a reconciliation difference you cannot immediately explain?','Which controls prevent fraud, duplicate payment or unauthorised changes?','How do you explain a financial report to a non-finance manager?'],scenario:'You find a transaction that looks approved but has weak evidence. What do you do?',licence:'Which finance certification do you hold, such as ICAN, ACCA, ACA or ACIB, and what stage are you at?',employer:['What accounting system and approval limits does this role use?','How are audit findings tracked to closure?']},
'Tech Software Data AI':{keywords:['build','data','user','test','debug','deploy','document','support'],technical:['Tell me about a hard bug, data problem or system failure you solved.','How do you test work before release and handle a failed deployment?','How do you explain a technical risk to a non-technical manager?'],scenario:'A user reports a serious problem you cannot reproduce. What do you do?',licence:'Which technical certifications or portfolio proof can you show honestly?',employer:['What stack, data sources and review process does the team use?','How are incidents and on-call duties shared?']},
'Education':{keywords:['student','lesson','curriculum','assess','parent','learning','discipline'],technical:['How do you plan a lesson for learners at different levels?','How do you assess learning beyond examinations?','How do you support a student who is falling behind?'],scenario:'A class is noisy and not listening. What do you do?',licence:'What teaching qualification, TRCN status or subject qualification do you hold?',employer:['What class size, curriculum and teaching materials should I expect?','How are learner progress and parent communication handled?']},
'Government Public Service':{keywords:['policy','record','citizen','procedure','accountability','service','file'],technical:['How do you apply a policy fairly when a citizen asks for an exception?','How do you keep files, approvals and public records accurate?','How do you handle a service backlog without cutting corners?'],scenario:'A senior person pressures you to bypass procedure. What do you do?',licence:'Which public service, professional or eligibility requirements do you meet?',employer:['What does success in the first 90 days look like in this office?','Which procedures and reporting lines govern the role?']},
'NGO Development':{keywords:['community','programme','safeguarding','monitor','report','partner','budget'],technical:['How do you design activities around evidence from the community?','How do you monitor outcomes, not only activities completed?','What do you do when field reality makes the original plan unworkable?'],scenario:'You notice a safeguarding concern involving a partner or colleague. What do you do?',licence:'Which safeguarding, programme, M&E or sector certifications do you hold?',employer:['How are safeguarding reports handled and protected?','What indicators will this role own?']},
'Creative Media Design':{keywords:['audience','story','brand','content','design','deadline','feedback'],technical:['How do you turn a brief into content or design people understand quickly?','How do you handle feedback that weakens the original idea?','How do you protect accuracy, image rights and brand consistency?'],scenario:'A client wants a claim in the work that you cannot prove. What do you do?',licence:'Which tools and portfolio proof show your real level?',employer:['Who approves creative work and how fast are decisions made?','What audience result matters most for this role?']},
'Sales Marketing':{keywords:['customer','target','pipeline','lead','follow up','revenue','campaign'],technical:['How do you find, qualify and follow up leads?','A prospect says your price is too high. What do you say?','How do you know whether a campaign or sales activity is working?'],scenario:'You are behind target near month end. What is your plan?',licence:'Which sales, marketing or product certifications do you hold?',employer:['How are targets, commission and territory set?','What product training and lead support are provided?']},
'HR Admin':{keywords:['employee','recruit','onboard','policy','confidential','record','manager'],technical:['How would you run recruitment for a role you have never hired before?','How do you keep employee records confidential and accurate?','How do you handle a manager who wants to skip fair process?'],scenario:'An employee brings a sensitive complaint about their manager. What do you do?',licence:'Which HR qualification or membership do you hold, honestly?',employer:['Which HR systems and approval processes are already in place?','What people issues need attention first?']},
'Logistics Procurement Supply Chain':{keywords:['vendor','delivery','stock','route','cost','record','dispatch','quality'],technical:['How do you compare vendors beyond the lowest price?','How do you prevent stock loss, late delivery or wrong dispatch?','Tell me how you recovered when a delivery or supply failed.'],scenario:'A key supplier misses delivery on a critical day. What do you do?',licence:'Which procurement, logistics, driving or supply chain certification do you hold?',employer:['What inventory or transport system does the team use?','How are vendor performance and losses measured?']},
'Hospitality Tourism':{keywords:['guest','service','room','complaint','safety','team','standard'],technical:['How do you handle an unhappy guest while other guests are watching?','How do you keep service standards consistent across shifts?','How do you handle cash, bookings or guest property safely?'],scenario:'A guest reports missing property and accuses a staff member. What do you do?',licence:'Which hospitality, food safety or first aid certification do you hold?',employer:['What occupancy, shift pattern and service standards should I expect?','How are guest complaints escalated?']},
'Agriculture':{keywords:['farm','crop','livestock','soil','yield','season','record','safety'],technical:['How do you plan production around season, inputs and market demand?','How do you identify and respond to crop or livestock health problems?','How do you keep farm records that show cost, yield and loss?'],scenario:'Weather or pests threaten a major batch. What do you do first?',licence:'Which agriculture, veterinary, machinery or safety qualification do you hold?',employer:['What land, equipment, inputs and technical support are available?','How are yield and losses measured?']},
'Energy Oil Gas':{keywords:['safety','permit','plant','maintenance','risk','environment','procedure'],technical:['How do you prepare for high-risk work under a permit system?','Tell me how you diagnose equipment failure without creating new risk.','How do you report a near miss so it prevents a real incident?'],scenario:'Production pressure conflicts with a safety procedure. What do you do?',licence:'Which energy, HSE, engineering or operator certification do you hold?',employer:['What safety culture and stop-work authority does the site practise?','What rotation, location and emergency arrangements apply?']},
'Real Estate':{keywords:['client','property','inspection','negotiate','document','market','trust'],technical:['How do you qualify a buyer or tenant before inspection?','How do you verify property documents and ownership claims?','How do you handle a negotiation when both sides are far apart?'],scenario:'A client asks you to hide a defect or document problem. What do you do?',licence:'Which real estate, valuation or agency registration do you hold?',employer:['How are listings verified before agents market them?','How are commission, transport and inspection costs handled?']},
'Customer Service':{keywords:['customer','resolve','listen','complaint','ticket','follow up','satisfaction'],technical:['Tell me about an angry customer you calmed down.','How do you handle a problem you cannot solve immediately?','Which CRM, ticketing, phone or chat tools have you used?'],scenario:'A customer is shouting and others are watching. What do you do?',licence:'Which customer service or product certification do you hold?',employer:['What response time and quality targets does the team use?','How are difficult cases escalated?']},
'Operations':{keywords:['process','coordinate','deadline','record','report','team','improve'],technical:['Tell me about a broken process you fixed.','Five urgent tasks arrive at once. How do you prioritise?','How do you know an operation is improving, not only busy?'],scenario:'A key team member is absent on the busiest day. What do you do?',licence:'Which operations, project or quality certification do you hold?',employer:['Which process causes the most delay or rework now?','What authority does this role have to change process?']},
'Remote Worldwide':{keywords:['remote','timezone','communicate','document','deadline','internet','async'],technical:['How do you keep work visible when your manager is in another timezone?','Tell me about a remote project you delivered without close supervision.','How do you handle power, internet or tool failure during critical work?'],scenario:'Instructions are unclear and your manager is offline. What do you do?',licence:'Which remote tools, certifications or portfolio proof can you show?',employer:['What timezone overlap and meeting rhythm are required?','How is performance measured for remote staff?']},
'Relocation Sponsorship':{keywords:['relocate','visa','sponsor','document','adapt','language','start'],technical:['Why are you ready to relocate for this role and location?','How will you adapt to a new workplace, culture and possible language demands?','What documents can you provide now, and what is still pending?'],scenario:'Your visa or travel document is delayed after an offer. What do you communicate?',licence:'What passport, work permit, licence recognition or sponsorship do you need, honestly?',employer:['Is sponsorship confirmed for this exact role and location?','What relocation, housing and settling support is included?']},
'Internships Graduate Trainee':{keywords:['learn','project','team','mentor','skill','result','responsible'],technical:['What did you build, lead or improve during school, NYSC or personal projects?','How do you learn a new task quickly and prove you understood it?','Tell me about feedback that changed how you work.'],scenario:'You are given work you have never done and the deadline is close. What do you do?',licence:'What is your qualification, graduation year and exact NYSC position?',employer:['What training, rotation and mentorship does the programme provide?','How is conversion to a full role decided?']},
'Freelance Contract':{keywords:['client','scope','deadline','deliver','invoice','feedback','portfolio'],technical:['How do you define scope so extra work does not swallow the fee?','Tell me about a difficult client or late delivery you recovered.','How do you price work and handle revisions?'],scenario:'A client keeps adding work without changing the deadline or fee. What do you do?',licence:'Which portfolio, registration or certification proves your level?',employer:['What exact deliverable, deadline and approval process do you expect?','How and when is payment released?']},
'Executive Leadership':{keywords:['strategy','team','budget','risk','result','stakeholder','decision'],technical:['How would you improve this function in your first 90 days?','Tell me about a hard decision you made with incomplete information.','How do you build accountability without micromanaging senior staff?'],scenario:'Two departments blame each other for a failing result. What do you do?',licence:'Which executive, professional or governance qualification do you hold?',employer:['What decisions will this role truly own?','What result would make the first year a clear success?']}
};
function buildCategoryQuestions(category,setup){setup=setup||{};var bank=CATEGORY_BANK[category]||CATEGORY_BANK['Operations'];var role=String(setup.role||'').trim();var company=String(setup.company||'').trim();var exp=setup.experience||'3-5';var nysc={completed:'completed NYSC',serving:'currently serving in NYSC',yet:'yet to serve in NYSC',exempt:'exempted from NYSC',na:'NYSC not applicable'}[setup.nysc]||'NYSC status to state honestly';
var qs=[];
qs.push({q:'Tell me about yourself'+(role?' and why you fit the '+role+' role':'')+'.',tag:'Behavioural',group:'Behavioural',why:'The interviewer checks clarity, relevance and confidence.',hint:'Present tense for who you are now, past tense for proof, future tense for why this role. STAR: Situation, Task, Action, Result.',tense:'present'});
bank.technical.forEach(function(q){qs.push({q:q,tag:'Technical',group:'Technical',why:'This tests real category knowledge, not memorised claims.',hint:'Answer with method, then one real example. STAR: Situation, Task, Action, Result. Name tools only if you truly use them.',tense:'present'});});
qs.push({q:'Tell me about a difficult result you delivered in this kind of work.',tag:'Behavioural',group:'Behavioural',why:'Past behaviour is used as evidence for future performance.',hint:'Past tense STAR story: Situation, Task, Action, Result. Use honest numbers only.',tense:'past'});
qs.push({q:bank.scenario,tag:'Behavioural scenario',group:'Behavioural',why:'This tests judgement under pressure.',hint:'Stay calm, protect people and records, explain your first step, escalation and follow-up.',tense:'present'});
qs.push({q:bank.licence+' Also state your NYSC position.',tag:'Licence and eligibility',group:'Licence and eligibility',why:'The employer must confirm legal and programme eligibility before offer.',hint:'State exactly what you hold. Your setup says '+nysc+(setup.licence?'; licence entered: '+setup.licence:'')+'. Do not claim a licence, NYSC completion or years you do not have. Experience selected: '+exp+'.',tense:'present'});
qs.push({q:'What salary are you expecting, where are you based, and when can you start?',tag:'Salary and location',group:'Salary and location',why:'The employer checks budget, location and availability fit.',hint:'Give a clear range'+(setup.salary?' around '+setup.salary:'')+', location plan'+(setup.location?' from '+setup.location:'')+', notice period and start date. No apology.',tense:'future'});
qs.push({q:'What questions will you ask '+(company||'the employer')+' at the end?',tag:'Questions to ask employer',group:'Questions to ask employer',why:'Good questions show judgement and help you avoid a bad fit.',hint:'Choose two: '+bank.employer.join(' ')+' Ask about success in 90 days and next steps.',tense:'future'});
return qs;}
var FILLERS=['um','uh','erm','like','you know','actually','basically','literally','kind of','sort of','i mean'];
/* Grammar and tense engine: transparent rules, no fake AI. A verb lexicon
generates base / third-person / past / participle / -ing forms, then
pattern scans flag agreement, verb-form, tense, article, preposition and
word-choice errors with an exact corrected snippet for each one. */
var VERBS=('work handle manage help support serve teach sell build lead coordinate organise organize prepare check follow ensure provide deliver resolve respond listen communicate learn improve develop create write speak meet keep take make do go come see give find tell bring think feel choose send pay run begin grow win lose catch buy spend leave get know hear understand become hold call ask need want like love start finish open close move stay live study train recruit interview assess record report plan solve answer attend arrive discuss explain describe present perform achieve maintain monitor supervise process receive collect submit apply join visit travel drive read eat drink sit stand wait look watch try use show allow include involve depend belong consist happen occur exist matter seem remain continue change increase reduce save earn cost say mean deal set put cut hit forget break wear draw sing swim rise fall hide set shut spend lend borrow owe own prefer agree decide hope wish promise refuse offer manage fail attempt avoid enjoy finish practise practice remember stop suggest recommend admit deny imagine mind miss risk delay postpone complete review update design test debug deploy document analyse analyze graduate possess contain require deserve resemble lack focus participate concentrate specialise specialize emphasise emphasize highlight mention request enter return revert cope comprise consist congratulate accuse reply switch turn pick drop fill measure track target close sign approve reject verify confirm schedule arrange book order deliver dispatch load unload count audit inspect repair install operate drive ride fly swim climb jump walk talk laugh cry smile sleep wake die grow').split(' ');
var IRREGULAR={go:['went','gone'],come:['came','come'],see:['saw','seen'],take:['took','taken'],give:['gave','given'],make:['made','made'],do:['did','done'],run:['ran','run'],speak:['spoke','spoken'],write:['wrote','written'],choose:['chose','chosen'],bring:['brought','brought'],think:['thought','thought'],feel:['felt','felt'],keep:['kept','kept'],hold:['held','held'],send:['sent','sent'],pay:['paid','paid'],meet:['met','met'],begin:['began','begun'],grow:['grew','grown'],lead:['led','led'],win:['won','won'],lose:['lost','lost'],teach:['taught','taught'],catch:['caught','caught'],buy:['bought','bought'],sell:['sold','sold'],spend:['spent','spent'],leave:['left','left'],get:['got','got'],know:['knew','known'],hear:['heard','heard'],understand:['understood','understood'],become:['became','become'],find:['found','found'],tell:['told','told'],build:['built','built'],sit:['sat','sat'],stand:['stood','stood'],eat:['ate','eaten'],drink:['drank','drunk'],drive:['drove','driven'],forget:['forgot','forgotten'],break:['broke','broken'],wear:['wore','worn'],draw:['drew','drawn'],sing:['sang','sung'],swim:['swam','swum'],rise:['rose','risen'],fall:['fell','fallen'],hide:['hid','hidden'],say:['said','said'],mean:['meant','meant'],deal:['dealt','dealt'],lend:['lent','lent'],have:['had','had'],read:['read','read'],set:['set','set'],put:['put','put'],cut:['cut','cut'],hit:['hit','hit'],shut:['shut','shut'],ride:['rode','ridden'],fly:['flew','flown'],wake:['woke','woken'],sleep:['slept','slept']};
var DOUBLE_FINAL={plan:1,stop:1,submit:1,refer:1,prefer:1,admit:1,control:1,equip:1,drop:1,shop:1,chat:1,rob:1,occur:1,regret:1,permit:1};
function thirdForm(v){if(v==='have')return'has';if(v==='do')return'does';if(v==='go')return'goes';if(/(s|x|z|ch|sh)$/.test(v))return v+'es';if(/[^aeiou]y$/.test(v))return v.slice(0,-1)+'ies';return v+'s';}
function pastForm(v){if(IRREGULAR[v])return IRREGULAR[v][0];if(/e$/.test(v))return v+'d';if(/[^aeiou]y$/.test(v))return v.slice(0,-1)+'ied';if(DOUBLE_FINAL[v])return v+v.slice(-1)+'ed';return v+'ed';}
function participleForm(v){if(IRREGULAR[v])return IRREGULAR[v][1];return pastForm(v);}
function ingForm(v){if(/ie$/.test(v))return v.slice(0,-2)+'ying';if(v==='be')return'being';if(/[^aeiou]e$/.test(v)&&v.length>2)return v.slice(0,-1)+'ing';if(DOUBLE_FINAL[v])return v+v.slice(-1)+'ing';return v+'ing';}
var BASE_SET={},THIRD_TO_BASE={},PAST_TO_BASE={},PART_TO_BASE={},ING_TO_BASE={};
VERBS.forEach(function(v){if(BASE_SET[v])return;BASE_SET[v]=1;THIRD_TO_BASE[thirdForm(v)]=v;var p=pastForm(v);if(p!==v&&!PAST_TO_BASE[p])PAST_TO_BASE[p]=v;var pp=participleForm(v);if(!PART_TO_BASE[pp])PART_TO_BASE[pp]=v;ING_TO_BASE[ingForm(v)]=v;});
BASE_SET.have=1;THIRD_TO_BASE.has='have';PAST_TO_BASE.had='have';PART_TO_BASE.had='have';
function alt(list){return list.slice().sort(function(a,b){return b.length-a.length;}).join('|');}
var BASE_ALT=alt(Object.keys(BASE_SET)),THIRD_ALT=alt(Object.keys(THIRD_TO_BASE)),PAST_ALT=alt(Object.keys(PAST_TO_BASE)),PART_ALT=alt(Object.keys(PART_TO_BASE));
var NOUN_VERBS={work:1,help:1,support:1,change:1,report:1,record:1,process:1,plan:1,design:1,study:1,train:1,check:1,answer:1,call:1,visit:1,travel:1,use:1,show:1,order:1,count:1,review:1,test:1,close:1,open:1,move:1,start:1,hope:1,wish:1,promise:1,offer:1,attempt:1,practice:1,book:1,sign:1,load:1};
function capLike(snippet,replacement){if(!replacement)return replacement;if(/^[A-Z]/.test(snippet))return replacement.charAt(0).toUpperCase()+replacement.slice(1);return replacement;}
function grammarIssues(rawInput){
var raw=String(rawInput||''),text=raw.replace(/[’‘]/g,"'");
var found=[];
function add(start,end,category,note,replacement,severity){
if(start<0||end<=start)return;
var snippet=raw.slice(start,end);
found.push({snippet:snippet,category:category,note:note,fix:capLike(snippet,replacement),replacement:capLike(snippet,replacement),start:start,end:end,severity:severity||'major'});
}
function scan(re,fn){var m;re.lastIndex=0;while((m=re.exec(text))!==null){var r=fn(m);if(r)add(m.index,m.index+m[0].length,r[0],r[1],r[2],r[3]);if(m[0].length===0)re.lastIndex++;}}
function simple(re,category,note,replacement,severity){scan(re,function(){return[category,note,replacement,severity];});}
/* --- Combined patterns first (longest span wins in overlap removal) --- */
scan(new RegExp('\\b(he|she|it|customer|client|manager|supervisor|teacher|student|employee|worker|candidate|applicant|man|woman|boy|girl|person)\\s+(don\'t|do not)\\s+('+THIRD_ALT+'|'+PAST_ALT+'|'+BASE_ALT+')\\b','gi'),function(m){
var v=m[3].toLowerCase(),base=THIRD_TO_BASE[v]||PAST_TO_BASE[v]||v;
return['Agreement','A singular subject takes “doesn’t”, and the verb after it stays in base form.',m[1]+" doesn't "+base];});
scan(new RegExp('\\b(I|you|we|they)\\s+(doesn\'t|does not)\\s+('+THIRD_ALT+'|'+PAST_ALT+'|'+BASE_ALT+')\\b','gi'),function(m){
var v=m[3].toLowerCase(),base=THIRD_TO_BASE[v]||PAST_TO_BASE[v]||v;
return['Agreement','This subject takes “don’t”, and the verb after it stays in base form.',m[1]+" don't "+base];});
/* --- Subject and verb agreement --- */
scan(/\bI\s+(is|are|has|does|were)\b/gi,function(m){var map={is:'am',are:'am',has:'have',does:'do',were:'was'};return['Agreement','The verb does not match “I”.','I '+map[m[1].toLowerCase()]];});
scan(/\b(he|she|it)\s+(are|were|have|do|don't)\b/gi,function(m){var map={are:'is',were:'was',have:'has',do:'does',"don't":"doesn't"};return['Agreement','A singular subject needs its matching verb.',m[1]+' '+map[m[2].toLowerCase()]];});
scan(/\b(they|we|you)\s+(was|is|has|does|doesn't)\b/gi,function(m){var map={was:'were',is:'are',has:'have',does:'do',"doesn't":"don't"};return['Agreement','A plural subject needs its matching verb.',m[1]+' '+map[m[2].toLowerCase()]];});
scan(new RegExp('\\b(he|she|it|everyone|everybody|everything|someone|somebody|nobody|no one)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase();if(v==='be')return['Agreement','Use “is” after a singular subject.',m[1]+' is'];
return['Agreement','After he/she/it, the present-tense verb needs -s. Say it with the -s, every time.',m[1]+' '+thirdForm(v)];});
scan(new RegExp('\\b(I|you|we|they)\\s+('+THIRD_ALT+')\\b','gi'),function(m){
return['Agreement','This subject takes the base verb, without -s.',m[1]+' '+THIRD_TO_BASE[m[2].toLowerCase()]];});
scan(/\b(everyone|everybody|everything|someone|somebody|nobody|no one|each of them|each of us)\s+(are|were|have)\b/gi,function(m){
var map={are:'is',were:'was',have:'has'};return['Agreement','This subject is singular, so the verb must be singular.',m[1]+' '+map[m[2].toLowerCase()]];});
scan(/\bthere\s+is\s+(many|several|various|two|three|four|five|six|seven|eight|nine|ten|\d+)\b/gi,function(m){
return['Agreement','More than one thing needs “there are”.','there are '+m[1]];});
scan(/\bthere\s+are\s+(a|an|one)\b/gi,function(m){
return['Agreement','One thing needs “there is”.','there is '+m[1]];});

scan(/\b(I|he|she|it|we|they|you)\s+be\b/gi,function(m){var map={i:'am',he:'is',she:'is',it:'is',we:'are',they:'are',you:'are'};return['Agreement','Use the matching form of “be”.',m[1]+' '+map[m[1].toLowerCase()]];});
scan(new RegExp('\\b(customer|client|manager|supervisor|teacher|student|employee|worker|candidate|applicant|man|woman|person|company|school|bank|hospital)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase();return['Agreement','A singular subject needs -s on the present-tense verb.',m[1]+' '+thirdForm(v)];});
scan(new RegExp('\\b(customers|clients|managers|supervisors|teachers|students|employees|workers|candidates|applicants|men|women|people|children)\\s+('+THIRD_ALT+')\\b','gi'),function(m){
return['Agreement','A plural subject takes the base verb, without -s.',m[1]+' '+THIRD_TO_BASE[m[2].toLowerCase()]];});
scan(/\b(people|children|men|women)\s+(is|was|has|does)\b/gi,function(m){var map={is:'are',was:'were',has:'have',does:'do'};return['Agreement','This subject is plural, so the verb must be plural.',m[1]+' '+map[m[2].toLowerCase()]];});
scan(/\bnews\s+(are|were|have)\b/gi,function(m){var map={are:'is',were:'was',have:'has'};return['Agreement','“News” is singular here.','news '+map[m[1].toLowerCase()]];});
/* --- Verb form after modals, did, to, have, be --- */
scan(new RegExp('\\b(did|didn\'t|did not|doesn\'t|does not|don\'t|do not|can|could|will|would|shall|should|must|may|might|can\'t|cannot|couldn\'t|won\'t|wouldn\'t|shouldn\'t|let\'s)\\s+(to\\s+)?('+PAST_ALT+'|'+THIRD_ALT+')\\b','gi'),function(m){
var v=m[3].toLowerCase(),base=PAST_TO_BASE[v]||THIRD_TO_BASE[v];
return['Verb form','After “'+m[1]+'”, always use the base verb. The helper already carries the tense.',m[1]+' '+base];});
scan(new RegExp('\\b(can|could|will|would|shall|should|must|may|might)\\s+to\\s+('+BASE_ALT+')\\b','gi'),function(m){
return['Verb form','No “to” after a modal verb like “'+m[1]+'”.',m[1]+' '+m[2]];});
scan(new RegExp('\\bto\\s+('+PAST_ALT+'|'+THIRD_ALT+')\\b','gi'),function(m){
var v=m[1].toLowerCase(),base=PAST_TO_BASE[v]||THIRD_TO_BASE[v];
var nounThird={records:1,reports:1,works:1,leaves:1,lives:1,plans:1,designs:1,studies:1,trains:1,checks:1,answers:1,calls:1,visits:1,uses:1,shows:1,orders:1,counts:1,reviews:1,tests:1,moves:1,starts:1,finishes:1,hopes:1,wishes:1,promises:1,offers:1,attempts:1,practices:1,books:1,signs:1,loads:1,supports:1,helps:1,presents:1,monitors:1,processes:1,interviews:1,recruits:1,drinks:1,stands:1,looks:1,watches:1,changes:1,increases:1,costs:1,means:1,deals:1,sets:1,cuts:1,hits:1,breaks:1,draws:1,rises:1,falls:1,needs:1,wants:1,likes:1,loves:1,holds:1,asks:1,left:1};
if(nounThird[v])return null;
return['Verb form','After “to”, use the base verb.','to '+base];});
scan(new RegExp('\\b(have|has|had)\\s+('+PAST_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase(),base=PAST_TO_BASE[v];
if(participleForm(base)===v)return null;
return['Tense','After have/has/had, use the participle form, not the past simple.',m[1]+' '+participleForm(base)];});
scan(new RegExp('\\b(have|has)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase();if(NOUN_VERBS[v]||v==='to')return null;
return['Tense','After have/has, use the participle form.',m[1]+' '+participleForm(v)];});
scan(new RegExp('\\b(I|he|she|it|we|they|you|this|that)\\s+(am|is|are|was|were)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[3].toLowerCase();if(/^(it|this|that)$/i.test(m[1])&&NOUN_VERBS[v])return null;
return['Verb form','Continuous tense needs -ing after '+m[2]+', or drop “'+m[2]+'” for simple present.',m[1]+' '+m[2]+' '+ingForm(v)];});
scan(new RegExp('\\b(be|been)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase();return['Verb form','Continuous tense needs -ing after '+m[1]+'.',m[1]+' '+ingForm(v)];});
scan(new RegExp('\\b(am|is|are|was|were)\\s+('+PAST_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase(),base=PAST_TO_BASE[v];
if(participleForm(base)===v)return null;
return['Tense','Do not mix “'+m[1]+'” with the past simple. Say the past action directly.',v];});
scan(new RegExp('\\b(before|after|without|by|instead of)\\s+('+BASE_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase();if(NOUN_VERBS[v])return null;
return['Verb form','After “'+m[1]+'”, use the -ing form.',m[1]+' '+ingForm(v)];});
scan(new RegExp('\\b(want|need|expect|ask|tell)\\s+(me|him|her|us|them|you)\\s+('+BASE_ALT+')\\b','gi'),function(m){
return['Verb form','This verb needs “to” before the next verb.',m[1]+' '+m[2]+' to '+m[3]];});
scan(new RegExp('\\b(make|made|let)\\s+(me|him|her|us|them|you)\\s+to\\s+('+BASE_ALT+')\\b','gi'),function(m){
return['Verb form','No “to” after make/let plus a person.',m[1]+' '+m[2]+' '+m[3]];});
simple(/\bcan be able to\b/gi,'Word choice','“Can” and “be able to” say the same thing. Use one.','can');
scan(/\b(am|is|are)\s+having\s+(experience|knowledge|skills?)\b/gi,function(m){var map={am:'have',is:'has',are:'have'};return['Tense','Experience and knowledge take simple present, not continuous.',map[m[1].toLowerCase()]+' '+m[2]];});
/* --- Time markers and tense sequence --- */
var PAST_MARK='yesterday|last night|last week|last month|last year';
scan(new RegExp('\\b('+PAST_MARK+'),?\\s+(I|he|she|it|we|they|you)\\s+('+BASE_ALT+'|'+THIRD_ALT+')\\b','gi'),function(m){
var v=m[3].toLowerCase(),base=THIRD_TO_BASE[v]||v;
return['Tense','“'+m[1]+'” is finished time, so the verb must be past tense.',m[1]+' '+m[2]+' '+pastForm(base)];});
scan(new RegExp('\\b(I|he|she|it|we|they|you)\\s+('+BASE_ALT+'|'+THIRD_ALT+')\\b([^.!?]{0,40}?)\\b('+PAST_MARK+')\\b','gi'),function(m){
var v=m[2].toLowerCase(),base=THIRD_TO_BASE[v]||v;
if(/[,;]|\b(and|but|because|when|if|while)\b/i.test(m[3]))return null;if(/^(have|has)$/i.test(m[2])&&PART_TO_BASE[(m[3].trim().split(/\s+/)[0]||'').toLowerCase()])return null;
return['Tense','“'+m[4]+'” is finished time, so the verb must be past tense.',m[1]+' '+pastForm(base)+m[3]+m[4]];});
scan(new RegExp('\\b(tomorrow|next week|next month|next year),?\\s+(I|he|she|it|we|they|you)\\s+('+PAST_ALT+')\\b','gi'),function(m){
return['Tense','“'+m[1]+'” is future time. Use will plus the base verb.',m[1]+' '+m[2]+' will '+PAST_TO_BASE[m[3].toLowerCase()]];});
scan(new RegExp('\\b(have|has)\\s+('+PART_ALT+')\\b([^.!?]*?)\\b('+PAST_MARK+')\\b','gi'),function(m){
var base=PART_TO_BASE[m[2].toLowerCase()];if(!base||/[,;]|\b(and|but|because|when|if|while)\b/i.test(m[3]))return null;
return['Tense','Do not use have/has with “'+m[4]+'”. Finished time takes past simple.',pastForm(base)+m[3]+m[4]];});
scan(/\bsince\s+(two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(days|weeks|months|years)\b/gi,function(m){
return['Tense','Use “for” with a length of time, “since” with a starting point.','for '+m[1]+' '+m[2]];});
scan(/\b(am|is|are)\s+(\w+ing)(\s+(?:here|there))?\s+since\b/gi,function(m){
var map={am:'have been',is:'has been',are:'have been'};
return['Tense','An action that started in the past and continues needs have/has been plus -ing with “since”.',map[m[1].toLowerCase()]+' '+m[2]+(m[3]||'')+' since'];});
scan(new RegExp('\\b(I|you|we|they|he|she)\\s+('+BASE_ALT+'|'+THIRD_ALT+')(\\s+(?:here|there))?\\s+since\\s+(\\d{4}|january|february|march|april|may|june|july|august|september|october|november|december)\\b','gi'),function(m){
var v=m[2].toLowerCase(),base=THIRD_TO_BASE[v]||v,sing=/^(he|she)$/i.test(m[1]);
return['Tense','Work that started then and continues now needs have/has plus the participle with “since”.',m[1]+' '+(sing?'has':'have')+' '+participleForm(base)+(m[3]||'')+' since '+m[4]];});
scan(new RegExp('\\b(when|if|before|after|until|as soon as)\\s+(I|he|she|it|we|they|you)\\s+will\\s+('+BASE_ALT+')\\b','gi'),function(m){
var sing=/^(he|she|it)$/i.test(m[2]);
return['Tense','After '+m[1]+', use present tense for the future, not “will”.',m[1]+' '+m[2]+' '+(sing?thirdForm(m[3].toLowerCase()):m[3])];});
scan(new RegExp('\\bsince\\s+(I|he|she|it|we|they|you)\\s+('+BASE_ALT+'|'+THIRD_ALT+')\\b','gi'),function(m){
var v=m[2].toLowerCase(),base=THIRD_TO_BASE[v]||v;
return['Tense','“Since” points back to a finished starting action, so use past tense there.','since '+m[1]+' '+pastForm(base)];});
scan(/\bwish\s+(I|he|she|we|they|you)\s+can\b/gi,function(m){return['Tense','After “wish”, use “could” for an unreal hope.','wish '+m[1]+' could'];});
/* --- Articles, comparatives, possessives --- */
scan(/\ba\s+(hour|honest|heir|honour|honor)\b/gi,function(m){return['Article','Use “an” before a vowel sound.','an '+m[1]];});
scan(/\ban\s+(uni\w+|use\w*|one|once|euro\w*)\b/gi,function(m){return['Article','Use “a” before a “yoo” or “wun” sound.','a '+m[1]];});
scan(/\ba\s+([aeiou][a-z]+)\b/gi,function(m){
var w=m[1].toLowerCase();if(/^(uni|use|used|user|euro|one|once|eulo)/.test(w))return null;
if(/^(hour|honest|heir|honour|honor)/.test(w))return['Article','Use “an” before a vowel sound.','an '+m[1]];
return['Article','Use “an” before a vowel sound.','an '+m[1]];});
scan(/\ban\s+([bcdfgjklmnpqrstvwxyz][a-z]+)\b/gi,function(m){
var w=m[1].toLowerCase();if(/^(hour|honest|heir|honour|honor)/.test(w))return null;
if(/^(uni|use|used|user|euro|one|once|eulo)/.test(w))return['Article','Use “a” before a “yoo” or “wun” sound.','a '+m[1]];
return['Article','Use “a” before a consonant sound.','a '+m[1]];});
var COMPARATIVES='better|worse|easier|happier|faster|stronger|higher|lower|bigger|smaller|greater|harder|softer|quicker|slower|older|younger|longer|shorter|wider|deeper|cheaper|safer|smarter|busier|earlier|later|closer|further|farther';
scan(new RegExp('\\bmore\\s+('+COMPARATIVES+')\\b','gi'),function(m){return['Comparative','Double comparative. The -er word already means “more”.',m[1]];});
var SUPERLATIVES='best|worst|easiest|happiest|fastest|strongest|highest|lowest|biggest|smallest|greatest|hardest|quickest|slowest|oldest|youngest|longest|shortest|cheapest|safest|smartest|busiest|earliest|latest|closest';
scan(new RegExp('\\bmost\\s+('+SUPERLATIVES+')\\b','gi'),function(m){return['Comparative','Double superlative. The -est word already means “most”.',m[1]];});
simple(/\bmore good\b/gi,'Comparative','The comparative of good is “better”.','better');
simple(/\bmore bad\b/gi,'Comparative','The comparative of bad is “worse”.','worse');
simple(/\bmost good\b/gi,'Comparative','The superlative of good is “best”.','best');
simple(/\bvery better\b/gi,'Comparative','Say “much better”, not “very better”.','much better');
scan(/\b(very much|too much|much)\s+(happy|glad|proud|grateful|thankful|sure|ready)\b/gi,function(m){return['Word choice','Use “very” before this adjective.','very '+m[2]];});
scan(new RegExp('\\b('+COMPARATIVES+'|more|less)\\s+then\\b','gi'),function(m){return['Word choice','Comparison takes “than”, not “then”.',m[1]+' than'];});
scan(/\byour\s+(\w+ing)(?=\s+(?:to|the|a|an|my|your|his|her|their|our|in|on|at|for|with|without|because|and|but|so|very|really|not|never|always|often|now|today|tomorrow|here|there|home|back|away|out|up|down|off|well|hard|fast|together|alone|again|still|already|just|only|even|also|too)\b|\s*[.,;!?]|\s*$)/gi,function(m){if(!ING_TO_BASE[m[1].toLowerCase()])return null;return['Word choice','“You’re” means you are. “Your” shows possession.',"you're "+m[1]];});
scan(/\byou're\s+(book|cv|experience|work|team|manager|salary|role|job|name|answer|question)\b/gi,function(m){return['Word choice','Possession takes “your”, not “you’re”.','your '+m[1]];});
scan(/\btheir\s+(is|are|was|were)\b/gi,function(m){return['Word choice','“There” introduces existence. “Their” shows possession.','there '+m[1]];});
scan(/\bits\s+(a|an|the|very|important|true|clear|good|my|your)\b/gi,function(m){return['Word choice','“It’s” means it is. “Its” shows possession.',"it's "+m[1]];});
/* --- Countable nouns and quantity --- */
var UNCOUNTABLE={informations:'information',advices:'advice',equipments:'equipment',furnitures:'furniture',staffs:'staff',childrens:'children',peoples:'people',mans:'men',womans:'women',knowledges:'knowledge',feedbacks:'feedback',luggages:'luggage',homeworks:'homework'};
Object.keys(UNCOUNTABLE).forEach(function(w){simple(new RegExp('\\b'+w+'\\b','gi'),'Word choice','This noun does not take a plural -s here.',UNCOUNTABLE[w]);});
simple(/\bmany information\b/gi,'Word choice','Information is uncountable, so use “much”.','much information');
scan(/\bmuch\s+(people|students|customers|clients|employees|workers|teachers|candidates|applicants|children)\b/gi,function(m){return['Word choice','Countable plurals take “many”, not “much”.','many '+m[1]];});
scan(/\bless\s+(people|students|customers|clients|employees|workers|candidates|applicants|children)\b/gi,function(m){return['Word choice','Countable plurals take “fewer”, not “less”.','fewer '+m[1],'minor'];});
var SINGULAR_NOUNS={student:'students',customer:'customers',client:'clients',employee:'employees',worker:'workers',teacher:'teachers',manager:'managers',candidate:'candidates',applicant:'applicants',child:'children',man:'men',woman:'women',person:'people',day:'days',year:'years',month:'months',week:'weeks'};
scan(new RegExp('\\bone of the\\s+('+alt(Object.keys(SINGULAR_NOUNS))+')\\b','gi'),function(m){return['Agreement','“One of the” is followed by a plural noun.','one of the '+SINGULAR_NOUNS[m[1].toLowerCase()]];});
scan(new RegExp('\\b(each|every)\\s+('+alt(Object.keys(SINGULAR_NOUNS).map(function(k){return SINGULAR_NOUNS[k];}))+')\\b','gi'),function(m){
var sing=Object.keys(SINGULAR_NOUNS).filter(function(k){return SINGULAR_NOUNS[k]===m[2].toLowerCase();})[0];
return['Agreement','“'+m[1]+'” is followed by a singular noun.',m[1]+' '+sing];});
scan(new RegExp('\\b(many|several|various|few)\\s+('+alt(Object.keys(SINGULAR_NOUNS))+')\\b','gi'),function(m){return['Agreement','This quantity word needs a plural noun.',m[1]+' '+SINGULAR_NOUNS[m[2].toLowerCase()]];});
scan(/\b(two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(year|month|week|day)\s+(experience|work)\b/gi,function(m){
return['Word choice','Say the length of experience with a plural and “of”.',m[1]+' '+m[2]+'s of '+m[3]];});
/* --- Pronouns, missing words, double subjects --- */
scan(/(^|[.!?]\s+)(me and (?:my|the|a)\s+\w+)/gi,function(m){
var rest=m[2].replace(/^me and /i,'');rest=rest.charAt(0).toUpperCase()+rest.slice(1);
return['Pronoun','Put the other person first and use “I” as the subject.',m[1]+rest+' and I'];});
simple(/\bbetween you and I\b/gi,'Pronoun','After “between”, use “me”.','between you and me');
scan(/\b(for|to|with|from)\s+(he|she|they|we)\b(?=\s*(?:[.,;!?]|$|and\b|but\b|because\b))/gi,function(m){
var map={he:'him',she:'her',they:'them',we:'us'};
return['Pronoun','After a preposition, use the object pronoun.',m[1]+' '+map[m[2].toLowerCase()]];});
scan(/\band myself\s+(\w+)\b/gi,function(m){return['Pronoun','Use “I” as a subject. “Myself” needs “I” earlier in the sentence.','and I '+m[1]];});
scan(/\b(contact|call|email|message|reach)\s+myself\b/gi,function(m){return['Pronoun','Use “me” here. “Myself” is only for when you act on yourself.',m[1]+' me'];});
scan(/(^|[.!?]\s+)am\s+(a|an|the|very|not|happy|glad|sorry|ready|sure|from|in|at)\b/gi,function(m){
return['Missing word','Do not drop “I” at the start. Say the full sentence.',m[1]+'I am '+m[2]];});
scan(/\b(manager|supervisor|boss|customer|client|teacher|mother|father|director|officer),?\s+(he|she)\s+(\w+)\b/gi,function(m){
var v=m[3].toLowerCase(),past=PAST_TO_BASE[v]?v:(THIRD_TO_BASE[v]?v:(BASE_SET[v]?thirdForm(v):v));
return['Pronoun','Do not repeat the subject with he/she. One subject is enough.',m[1]+' '+past];});
scan(/(^|[.!?]\s+)me,?\s+I\b/gi,function(m){return['Pronoun','One subject is enough. Start with “I”.',m[1]+'I'];});
var PROFESSIONS='teacher|graduate|student|manager|supervisor|engineer|nurse|doctor|lawyer|accountant|officer|assistant|representative|consultant|designer|developer|analyst|technician|pharmacist|banker|driver|farmer|trader|lecturer|principal|secretary|clerk|cashier';
scan(new RegExp('\\b(am|is|are|was|were|as)\\s+('+PROFESSIONS+')\\b','gi'),function(m){
var art=/^[aeiou]/i.test(m[2])?'an':'a';
return['Article','A singular job or role needs “a” or “an” before it.',m[1]+' '+art+' '+m[2]];});
/* --- Prepositions and collocations --- */
var PHRASES=[
[/\bshould of\b/gi,'Word choice','Say “should have”, not “should of”.','should have'],
[/\bwould of\b/gi,'Word choice','Say “would have”, not “would of”.','would have'],
[/\bcould of\b/gi,'Word choice','Say “could have”, not “could of”.','could have'],
[/\bmust of\b/gi,'Word choice','Say “must have”, not “must of”.','must have'],
[/\bsuppose to\b/gi,'Verb form','Say “supposed to”.','supposed to'],
[/\bdidn't used to\b/gi,'Verb form','After “didn’t”, say “use to”.',"didn't use to"],
[/\b(discuss|discussed|discussing|discusses) about\b/gi,'Preposition','“Discuss” already means talk about. Drop “about”.','$1'],
[/\b(discuss|discussed|discussing|discusses) on\b/gi,'Preposition','“Discuss” takes the topic directly. Drop “on”.','$1'],
[/\b(mention|mentioned|mentioning|mentions) about\b/gi,'Preposition','“Mention” takes the thing directly. Drop “about”.','$1'],
[/\b(describe|described|describing|describes) about\b/gi,'Preposition','“Describe” takes the thing directly. Drop “about”.','$1'],
[/\b(emphasise|emphasised|emphasising|emphasises) on\b/gi,'Preposition','“Emphasise” takes the point directly. Drop “on”.','$1'],
[/\b(emphasize|emphasized|emphasizing|emphasizes) on\b/gi,'Preposition','“Emphasize” takes the point directly. Drop “on”.','$1'],
[/\b(stress|stressed|stressing|stresses) on\b/gi,'Preposition','“Stress” takes the point directly. Drop “on”.','$1'],
[/\b(return|returned|returning|returns) back\b/gi,'Word choice','“Return” already means go back. Drop “back”.','$1','minor'],
[/\b(revert|reverted|reverting|reverts) back\b/gi,'Word choice','“Revert” already means go back. Drop “back”.','$1','minor'],
[/\b(cope|coped|coping|copes) up with\b/gi,'Preposition','Say “cope with”.','$1 with'],
[/\b(comprises|comprise|comprised|comprising) of\b/gi,'Preposition','Say “comprises” or “is composed of”.','$1'],
,
[/\b(consist|consists|consisted|consisting) from\b/gi,'Preposition','Say “consist of”.','$1 of'],
,
[/\b(depend|depends|depended|depending) of\b/gi,'Preposition','Say “depend on”.','$1 on'],
,
[/\bmarried with\b/gi,'Preposition','Say “married to”.','married to'],
[/\bafraid from\b/gi,'Preposition','Say “afraid of”.','afraid of'],
[/\binterested on\b/gi,'Preposition','Say “interested in”.','interested in'],
[/\bresponsible of\b/gi,'Preposition','Say “responsible for”.','responsible for'],
[/\bcongratulate (him|her|them|you|me) for\b/gi,'Preposition','Say “congratulate someone on” something.',null],
[/\baccuse (him|her|them|me) for\b/gi,'Preposition','Say “accuse someone of” something.',null],
[/\b(participate|participates|participated|participating) on\b/gi,'Preposition','Say “participate in”.','$1 in'],
[/\b(seek|seeking|seeks) for\b/gi,'Preposition','“Seek” takes the thing directly. Drop “for”.','$1'],
[/\b(await|awaiting|awaits|awaited) for\b/gi,'Preposition','“Await” takes the thing directly. Drop “for”.','$1'],
[/\bdespite of\b/gi,'Preposition','Say “despite” or “in spite of”.','despite'],
[/\bin regards to\b/gi,'Preposition','Say “in regard to” or “regarding”.','in regard to'],
[/\bwith regards to\b/gi,'Preposition','Say “with regard to” or “regarding”.','with regard to'],
[/\birregardless\b/gi,'Word choice','Say “regardless”.','regardless'],
[/\bmake research\b/gi,'Word choice','Say “do research” or “conduct research”.','do research'],
[/\bmade research\b/gi,'Word choice','Say “did research” or “conducted research”.','did research'],
[/\bdo a mistake\b/gi,'Word choice','Say “make a mistake”.','make a mistake'],
[/\bdid a mistake\b/gi,'Word choice','Say “made a mistake”.','made a mistake'],
[/\bconduct a research\b/gi,'Word choice','Research is uncountable here. Drop “a”.','conduct research'],
[/\blisten me\b/gi,'Preposition','Say “listen to me”.','listen to me'],
[/\breply me\b/gi,'Preposition','Say “reply to me”.','reply to me'],
[/\bexplain me\b/gi,'Preposition','Say “explain to me”.','explain to me'],
[/\bhow is it like\b/gi,'Word choice','Ask “What is it like?”','what is it like'],
[/\breason is because\b/gi,'Word choice','Say “the reason is that”.','reason is that','minor'],
[/\baccording to me\b/gi,'Word choice','Say “in my opinion”.','in my opinion'],
[/\bas at now\b/gi,'Word choice','Say “as of now” or “currently”.','as of now'],
[/\bam matured\b/gi,'Word choice','The adjective is “mature”.','am mature'],
[/\bis matured\b/gi,'Word choice','The adjective is “mature”.','is mature'],
[/\bare matured\b/gi,'Word choice','The adjective is “mature”.','are mature'],
[/\bin the internet\b/gi,'Preposition','Say “on the internet”.','on the internet'],
[/\bon internet\b/gi,'Article','Say “on the internet”.','on the internet','minor'],
[/\bin social media\b/gi,'Preposition','Say “on social media”.','on social media'],
[/\bin home\b/gi,'Preposition','Say “at home”.','at home'],
[/\bgo to home\b/gi,'Preposition','Say “go home”, without “to”.','go home'],
[/\bcome to home\b/gi,'Preposition','Say “come home”, without “to”.','come home'],
[/\bgood in (english|maths|mathematics|science|history|geography|biology|chemistry|physics)\b/gi,'Preposition','Say “good at” a subject.',null],
[/\bapply to (the|a|this|that) (job|role|position|vacancy)\b/gi,'Preposition','Say “apply for” a job. You apply to a company.',null],
[/\bapplying to (the|a|this|that) (job|role|position|vacancy)\b/gi,'Preposition','Say “applying for” a job. You apply to a company.',null],
[/\bapplied to (the|a|this|that) (job|role|position|vacancy)\b/gi,'Preposition','Say “applied for” a job. You apply to a company.',null],
[/\bgraduated (the )?university\b/gi,'Preposition','Say “graduated from university”.',null],
[/\bborrow (me|him|her|us|them)\b/gi,'Word choice','The person giving lends. Say “lend me”.',null],
[/\boff the (light|fan|generator|television|tv)\b/gi,'Word choice','Say “switch off the…”.',null],
[/\bon the (light|fan)\b/gi,'Word choice','Say “switch on the…”.',null],
[/\bwrote (my|the|an?) exam\b/gi,'Word choice','In standard interview English, say “took my exam”.',null],
[/\bwrite (my|the|an?) exam\b/gi,'Word choice','In standard interview English, say “take my exam”.',null]
];
PHRASES.forEach(function(p){
if(p[3]){if(p[3].indexOf('$')!==-1){scan(p[0],function(m){return[p[1],p[2],m[0].replace(new RegExp(p[0].source,'i'),p[3]),p[4]];});}else simple(p[0],p[1],p[2],p[3],p[4]);return;}
scan(p[0],function(m){
var s=m[0],fix=s
.replace(/congratulate (\w+) for/i,'congratulate $1 on')
.replace(/accuse (\w+) for/i,'accuse $1 of')
.replace(/good in/i,'good at')
.replace(/apply to/i,'apply for').replace(/applying to/i,'applying for').replace(/applied to/i,'applied for')
.replace(/graduated (the )?university/i,'graduated from university')
.replace(/borrow (me|him|her|us|them)/i,'lend $1')
.replace(/^off the/i,'switch off the').replace(/^on the/i,'switch on the')
.replace(/wrote (my|the|an?) exam/i,'took $1 exam').replace(/write (my|the|an?) exam/i,'take $1 exam');
return[p[1],p[2],fix,p[4]];});
});
scan(new RegExp('\\bcapable to\\s+('+BASE_ALT+')\\b','gi'),function(m){return['Preposition','Say “capable of” plus -ing, or “able to” plus the base verb.','capable of '+ingForm(m[1].toLowerCase())];});
simple(/\bhave ability\b/gi,'Article','Say “have the ability”.','have the ability','minor');
simple(/\bto office\b/gi,'Article','Say “to the office”.','to the office','minor');
scan(/\b(arrive|arrives|arrived|arriving) to\b/gi,function(m){return['Preposition','Say “arrive at” a place, or “arrive in” a city or country.',m[1]+' at'];});
scan(/\b(enter|enters|entered|entering) into (the|a|my|our|your) (office|room|building|school|hospital|classroom|hall)\b/gi,function(m){
return['Preposition','“Enter” a place directly. “Enter into” is for agreements.',m[1]+' '+m[2]+' '+m[3]];});
scan(/\b(requested|request|requests|requesting) for\b/gi,function(m){return['Preposition','“Request” takes the thing directly. Drop “for”.',m[1]];});
scan(/\b(in|at) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,function(m){return['Preposition','Days of the week take “on”.','on '+m[2]];});
scan(/\bon (january|february|march|april|may|june|july|august|september|october|november|december)\b(?!\s+\d)/gi,function(m){return['Preposition','Months take “in”. A specific date takes “on”.','in '+m[1]];});
scan(/\bat (lagos|abuja|ibadan|abeokuta|kano|enugu|jos|kaduna|benin|owerri|uyo|ilorin|akure|osogbo)\b(\s+\w+)?/gi,function(m){
if(m[2]&&/^\s+(airport|university|hotel|office|branch|station|port|market|school|hospital|state)$/i.test(m[2]))return null;
return['Preposition','Cities take “in”, not “at”.','in '+m[1]+(m[2]||'')];});
/* --- Double negatives, although/but, because/so --- */
scan(/\b(don't|doesn't|didn't|can't|cannot|does not|do not|did not|can not)\s+(have|has|see|saw|know|knew|get|got|do|did|say|said)\s+(no|nothing|nobody|nowhere|never)\b/gi,function(m){
var map={no:'any',nothing:'anything',nobody:'anybody',nowhere:'anywhere',never:'ever'};
return['Word choice','One negative is enough. The second negative word changes to any- form.',m[1]+' '+m[2]+' '+map[m[3].toLowerCase()]];});
scan(/\balthough\b([^.!?]*?),\s*but\b/gi,function(m){
return['Word choice','“Although” and “but” do the same job. Use one.','although'+m[1]+',','minor'];});
scan(/(^|[.!?]\s+)because\b([^.!?]*?),\s*so\b/gi,function(m){
return['Word choice','“Because” and “so” do the same job. Use one.',m[1]+'because'+m[2]+',','minor'];});
/* --- Spelling of contractions and repeated words (minor) --- */
var CONTRACTIONS={dont:"don't",doesnt:"doesn't",didnt:"didn't",cant:"can't",wont:"won't",isnt:"isn't",arent:"aren't",wasnt:"wasn't",werent:"weren't",havent:"haven't",hasnt:"hasn't",couldnt:"couldn't",shouldnt:"shouldn't",wouldnt:"wouldn't",im:"I'm",ive:"I've",ill:"I'll",thats:"that's",whats:"what's"};
Object.keys(CONTRACTIONS).forEach(function(w){
if(w==='ill')return;
simple(new RegExp('\\b'+w+'\\b','gi'),'Spelling','Write the contraction with an apostrophe.',CONTRACTIONS[w],'minor');});
simple(/\bi\b/g,'Spelling','The pronoun “I” is always capital.','I','minor');
scan(/\b(\w+) \1\b/gi,function(m){
if(/^(ha|very|really|so|had|that)$/i.test(m[1]))return null;
return['Word choice','Repeated word. Say it once.',m[1],'minor'];});
/* Remove overlaps: earliest start wins, longest span wins ties. */
found.sort(function(a,b){return a.start-b.start||(b.end-b.start)-(a.end-a.start);});
var kept=[],lastEnd=-1;
found.forEach(function(i){if(i.start>=lastEnd){kept.push(i);lastEnd=i.end;}});
return kept;
}
function correctedText(raw,issues){
var out=String(raw||''),sorted=(issues||[]).slice().sort(function(a,b){return b.start-a.start;});
sorted.forEach(function(i){out=out.slice(0,i.start)+i.fix+out.slice(i.end);});
return out;
}
var PAST_MARKERS=Object.keys(PAST_TO_BASE).concat(['was','were','had','did','been']);
var PRESENT_MARKERS=['am','is','are','have','has','do','does'].concat(Object.keys(THIRD_TO_BASE));
var FUTURE_MARKERS=['will','going to','plan to','intend to','hope to','would like to','shall'];
var STAR=['situation','task','action','result','because','so i','then i','after that','as a result','improved','reduced','increased','resolved','completed','delivered'];
function wordsOf(t){return String(t||'').toLowerCase().match(/[a-z']+/g)||[];}
function countPhrase(t,p){var m=String(t||'').toLowerCase().match(new RegExp('\\b'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','g'));return m?m.length:0;}
function clamp(n){return Math.max(0,Math.min(100,Math.round(n)));}
function analyseAnswer(text,opts){opts=opts||{};var raw=String(text||'').trim(),lower=raw.toLowerCase(),words=wordsOf(raw),wc=words.length;
var sentences=raw.split(/[.!?]+/).map(function(s){return s.trim();}).filter(Boolean);
var sc=Math.max(sentences.length,wc?1:0),avg=sc?wc/sc:0,seconds=Number(opts.seconds||0);
var wpm=seconds>=8&&wc?Math.round(wc/(seconds/60)):0;
var fillers=0,detail=[];FILLERS.forEach(function(f){var c=countPhrase(lower,f);if(c){fillers+=c;detail.push(f+' ×'+c);}});
var like=countPhrase(lower,'like');if(like&&like<3){fillers-=like;detail=detail.filter(function(d){return d.indexOf('like')!==0;});}
var issues=grammarIssues(raw);
var past=PAST_MARKERS.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var present=PRESENT_MARKERS.reduce(function(a,w){return a+countPhrase(lower,w);},0)+(lower.match(new RegExp('\\b(i|you|we|they)\\s+('+BASE_ALT+')\\b','g'))||[]).length;
var future=FUTURE_MARKERS.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var tt=Math.max(past+present+future,1);
var tense={past:past,present:present,future:future,pastPct:Math.round(past/tt*100),presentPct:Math.round(present/tt*100),futurePct:Math.round(future/tt*100)};
var star=STAR.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var numbers=(raw.match(/\b\d[\d,.]*\s*(%|percent|people|customers|clients|days|weeks|months|years)?/gi)||[]).length;
var keywords=(opts.keywords||[]).filter(function(k){return lower.indexOf(k)!==-1;});
var completion=wc===0?0:clamp(wc/1.1);if(wc>0&&wc<35)completion=Math.min(completion,38);if(wc>260)completion=Math.max(55,completion-Math.round((wc-260)/12));
var grammarPenalty=issues.reduce(function(a,i){return a+(i.severity==='minor'?4:10);},0);
var grammar=wc===0?0:clamp(100-Math.min(grammarPenalty,90)-(avg>34?10:0)-(avg>0&&avg<5&&wc>40?8:0));
var structure=wc===0?0:clamp(28+Math.min(star,6)*10+(sc>=4?14:sc*3)+(avg>=9&&avg<=24?10:0));
var relevance=wc===0?0:clamp(30+keywords.length*11+Math.min(numbers,3)*9+Math.min(star,4)*5);
var delivery=wc===0?0:clamp(100-Math.max(0,fillers-2)*9-(wpm&&(wpm<75||wpm>185)?18:0)-(wpm&&(wpm<95||wpm>165)?8:0));
var confidence=clamp(completion*.24+grammar*.22+structure*.20+relevance*.22+delivery*.12);
var strengths=[],fixes=[];
if(wc>=70&&wc<=220)strengths.push('Good answer length: enough detail without rambling.');
if(star>=3)strengths.push('Clear story structure. The interviewer can follow what happened and what changed.');
if(numbers>=1)strengths.push('You used a concrete number or timeframe. Specific proof sounds confident.');
if(keywords.length>=3)strengths.push('Role language is present: '+keywords.slice(0,5).join(', ')+'.');
if(issues.length===0&&wc>=40)strengths.push('No common grammar or tense errors detected in this answer.');
if(fillers<=2&&wc>=40)strengths.push('Clean delivery with very few filler words.');
if(wpm>=105&&wpm<=160)strengths.push('Speaking pace looks comfortable at about '+wpm+' words per minute.');
if(wc>0&&wc<45)fixes.push('Too short to convince. Add one real example: what happened, what you did, and the result.');
if(wc>260)fixes.push('Too long. Cut to the strongest example and finish with the result.');
if(avg>34)fixes.push('Some sentences are very long. Break them into shorter sentences so you can breathe and stay in control.');
if(fillers>4)fixes.push('Filler words are weakening delivery ('+detail.join(', ')+'). Pause silently instead. A pause sounds confident.');
if(wpm>175)fixes.push('You are speaking fast, about '+wpm+' words per minute. Slow down slightly and land the result clearly.');
if(wpm&&wpm<85&&wc>=40)fixes.push('Pace is slow, about '+wpm+' words per minute. Keep sentences moving; confidence sounds steady, not rushed.');
if(numbers===0&&wc>=60)fixes.push('Add one honest number if you have it: people helped, time saved, records handled, or timeframe.');
if(keywords.length<2&&wc>=50)fixes.push('Connect the answer to this role more directly. Use the language of the job advert, honestly.');
var exp=opts.expectedTense||'present',note='';
if(exp==='past'&&wc>=45&&tense.pastPct<25)note='This question asks for a past story, but past tense is light ('+tense.pastPct+'% of tense markers). Tell it as finished action: “I handled… I resolved… the result was…”';
else if(exp==='past'&&tense.pastPct>=35)note='Tense fit is good: the story is told mainly in past tense ('+tense.pastPct+'%), as a completed example should be.';
else if(exp==='future'&&wc>=35&&future===0)note='This is a future or closing question. Add a clear future line: “I will…”, “I can start…”, “I would ask…”';
else if(exp==='present'&&wc>=45&&tense.presentPct<20)note='This question is about how you work now. Anchor it in present tense: “I handle… I check… I follow up…”';
else if(wc>=45)note='Tense mix: past '+tense.pastPct+'%, present '+tense.presentPct+'%, future '+tense.futurePct+'%. That balance suits this question.';
return{words:wc,sentences:sc,avgSentence:Math.round(avg*10)/10,seconds:seconds,wpm:wpm,fillers:fillers,fillerDetail:detail,issues:issues.slice(0,10),issueCount:issues.length,corrected:correctedText(raw,issues),tense:tense,tenseNote:note,star:star,numbers:numbers,keywords:keywords,scores:{confidence:confidence,completion:completion,grammar:grammar,structure:structure,relevance:relevance,delivery:delivery},strengths:strengths.slice(0,4),fixes:fixes.slice(0,4)};}
if(typeof module!=='undefined'&&module.exports)module.exports={analyseAnswer:analyseAnswer,grammarIssues:grammarIssues,correctedText:correctedText,ROLE_BANK:ROLE_BANK,CATEGORY_BANK:CATEGORY_BANK,buildCategoryQuestions:buildCategoryQuestions};
if(typeof document==='undefined')return;
var $=function(id){return document.getElementById(id);};
var params=new URLSearchParams(location.search);var target={};try{target=JSON.parse(localStorage.getItem('worknaijaInterviewTarget')||'{}');}catch(e){}
function pick(name,key){return params.get(name)||target[key]||'';}
var category=pick('category','category')||localStorage.getItem('wn-iv-category')||'Customer Service';if(!CATEGORY_BANK[category])category='Customer Service';
var roleKey=category;
var setup={role:pick('role','title')||localStorage.getItem('wn-iv-custom-role')||'',company:pick('company','company')||'',experience:localStorage.getItem('wn-iv-experience')||'3-5',nysc:localStorage.getItem('wn-iv-nysc')||'completed',location:pick('location','location')||localStorage.getItem('wn-iv-location')||'',licence:pick('licence','licence')||localStorage.getItem('wn-iv-licence')||'',salary:pick('salary','salary')||localStorage.getItem('wn-iv-salary')||''};
var customRole=setup.role;
var cur=0,store={},results={};
try{store=JSON.parse(localStorage.getItem('wn-iv-coach')||'{}');}catch(e){}
try{results=JSON.parse(localStorage.getItem('wn-iv-results')||'{}');}catch(e){}
function questions(){return buildCategoryQuestions(category,setup);}
function key(){return category+':'+setup.experience+':'+cur;}
function save(){if($('answer'))store[key()]=$('answer').value;localStorage.setItem('wn-iv-coach',JSON.stringify(store));localStorage.setItem('wn-iv-category',category);localStorage.setItem('wn-iv-custom-role',setup.role);localStorage.setItem('wn-iv-experience',setup.experience);localStorage.setItem('wn-iv-nysc',setup.nysc);localStorage.setItem('wn-iv-location',setup.location);localStorage.setItem('wn-iv-licence',setup.licence);localStorage.setItem('wn-iv-salary',setup.salary);}
var targetSecs=90,remain=90,elapsed=0,tick=null,running=false;
function drawTimer(){$('timer').textContent=String(Math.floor(remain/60)).padStart(2,'0')+':'+String(remain%60).padStart(2,'0');$('timer').classList.toggle('warn',remain<=15&&remain>0);$('timer').classList.toggle('done',remain===0);$('elapsed').textContent=elapsed?elapsed+'s used':'Timer ready';}
function stopTimer(){running=false;clearInterval(tick);tick=null;$('timerBtn').textContent=remain===0?'Restart timer':'Start timer';drawTimer();}
function resetTimer(){stopTimer();remain=targetSecs;elapsed=0;drawTimer();}
function startTimer(){if(running){stopTimer();return;}if(remain===0){remain=targetSecs;elapsed=0;}running=true;$('timerBtn').textContent='Pause timer';drawTimer();tick=setInterval(function(){if(remain>0){remain--;elapsed++;drawTimer();}if(remain===0){stopTimer();stopListening();$('ivMsg').textContent='Time. Finish your last sentence, then tap Get feedback.';}},1000);}
function escHtml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function renderGenerated(){var qs=questions(),groups={};qs.forEach(function(x,i){(groups[x.group]=groups[x.group]||[]).push({x:x,i:i});});
var prevFold=document.querySelector('#generatedQuestions .generatedFold'),wasOpen=prevFold&&prevFold.open;
$('generatedQuestions').innerHTML='<details class="generatedFold"'+(wasOpen?' open':'')+'><summary><b>'+qs.length+' likely questions for '+escHtml(category)+'</b><span>Tap to choose one to practise</span></summary>'+Object.keys(groups).map(function(g){return '<section class="questionGroup"><h3>'+escHtml(g)+'</h3>'+groups[g].map(function(o){return '<button type="button" class="generatedQ '+(o.i===cur?'active':'')+'" data-i="'+o.i+'"><b>'+escHtml(o.x.q)+'</b><small>Why asked: '+escHtml(o.x.why)+' STAR guidance: '+escHtml(o.x.hint)+'</small></button>';}).join('')+'</section>';}).join('')+'</details>';
Array.prototype.forEach.call(document.querySelectorAll('.generatedQ'),function(b){b.onclick=function(){save();stopListening();cur=+b.dataset.i;render();document.getElementById('practice').scrollIntoView({behavior:'smooth',block:'start'});};});
if(setup.role||setup.company)$('liveJobNote').textContent='Questions prepared for '+(setup.role||category)+(setup.company?' at '+setup.company:'')+(setup.location?' · '+setup.location:'')+'. Check the setup, then practise.';}
function renderList(){var qs=questions();$('qList').innerHTML=qs.map(function(x,i){var t=store[category+':'+setup.experience+':'+i]||'',done=t.trim().length>20,scored=results[category+':'+setup.experience+':'+i];return '<button type="button" class="qItem '+(i===cur?'active':'')+' '+(done?'done':'')+'" data-i="'+i+'"><span class="qNum">'+(done?'✓':i+1)+'</span><span><b>'+escHtml(x.q)+'</b><small>'+escHtml(x.tag)+(scored?' · confidence '+scored+'/100':'')+'</small></span></button>';}).join('');
Array.prototype.forEach.call(document.querySelectorAll('.qItem'),function(b){b.onclick=function(){save();stopListening();cur=+b.dataset.i;render();};});}
function updateCount(){var wc=wordsOf($('answer').value).length;$('wordCount').textContent=wc+' words'+(wc&&wc<45?' · add a real example':wc>260?' · trim it down':wc>=70?' · good length':'');}
function render(){var qs=questions(),x=qs[cur];$('categorySelect').value=category;$('customRole').value=setup.role;$('experienceSelect').value=setup.experience;$('nyscSelect').value=setup.nysc;$('locationInput').value=setup.location;$('licenceInput').value=setup.licence;$('salaryInput').value=setup.salary;
$('qMeta').textContent='Question '+(cur+1)+' of '+qs.length+' • '+x.tag+' • '+category;
$('qText').textContent=x.q;$('qHint').textContent='Why asked: '+x.why+' Coach hint: '+x.hint;$('answer').value=store[key()]||'';
updateCount();renderList();renderGenerated();resetTimer();
$('feedback').innerHTML='<b>Your feedback will appear here</b><p>Answer by voice or text, then tap <b>Get feedback</b>. You will see a practice score, English and tense checks, filler words, pace and exactly what to fix. Transparent rule-based practice feedback on this device, not a human judgement and never an accent score.</p>';}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function bar(label,v){return '<div class="scoreRow"><span>'+label+'</span><div class="scoreTrack"><i style="width:'+v+'%"></i></div><b>'+v+'</b></div>';}
function showFeedback(){save();var x=questions()[cur];var a=analyseAnswer($('answer').value,{seconds:elapsed,keywords:CATEGORY_BANK[category].keywords,expectedTense:x.tense});
if(a.words<8){$('ivMsg').textContent='Give a fuller answer first, by voice or text, then get feedback.';return;}
results[key()]=a.scores.confidence;localStorage.setItem('wn-iv-results',JSON.stringify(results));
var band=a.scores.confidence>=80?'Clear and complete in this practice':a.scores.confidence>=65?'Mostly clear, with points to fix':a.scores.confidence>=45?'Partly clear':'Needs more practice';
var html='<div class="confHead"><div class="confRing" style="--p:'+a.scores.confidence+'"><span>'+a.scores.confidence+'</span><small>/100</small></div><div><b>Practice score</b><p>'+band+'</p><small>'+a.words+' words · '+a.sentences+' sentences'+(a.wpm?' · about '+a.wpm+' wpm':'')+' · '+a.fillers+' filler words</small></div></div>';
html+=bar('Answer completeness',a.scores.completion)+bar('English & grammar',a.scores.grammar)+bar('Structure',a.scores.structure)+bar('Role relevance & proof',a.scores.relevance)+bar('Delivery & pace',a.scores.delivery);
html+='<h4>Tense check</h4><p>'+a.tenseNote+'</p><div class="tenseRow"><span>Past <b>'+a.tense.pastPct+'%</b></span><span>Present <b>'+a.tense.presentPct+'%</b></span><span>Future <b>'+a.tense.futurePct+'%</b></span></div>';
if(a.strengths.length)html+='<h4>What sounded confident</h4><ul>'+a.strengths.map(function(s){return '<li>'+s+'</li>';}).join('')+'</ul>';
if(a.issues.length){html+='<h4>English fixes ('+a.issueCount+')</h4><ul class="issueList">'+a.issues.map(function(i){return '<li><span class="issueCat">'+esc(i.category)+'</span> “'+esc(i.snippet)+'” → <b>'+esc(i.fix)+'</b><br><small>'+esc(i.note)+'</small></li>';}).join('')+'</ul>';if(a.issueCount>a.issues.length)html+='<p><small>Showing the first '+a.issues.length+' fixes. Correct these, answer again, and the next ones will show.</small></p>';if(a.corrected&&a.corrected!==$('answer').value.trim())html+='<h4>Try saying it like this</h4><p class="correctedBox">'+esc(a.corrected)+'</p><p><small>Read the corrected version out loud once, then answer again in your own words.</small></p>';}
if(a.fixes.length)html+='<h4>Do this next attempt</h4><ul>'+a.fixes.map(function(s){return '<li>'+s+'</li>';}).join('')+'</ul>';
html+='<p class="coachFine">Rule-based practice feedback from your transcript: length, structure, role proof, common grammar and tense patterns, fillers and pace. It does not judge your accent or decide hiring.</p>';
$('feedback').innerHTML=html;$('ivMsg').textContent='Feedback ready. Improve one thing, answer again, and compare the score.';renderList();}
function showSummary(){save();var qs=questions(),scored=[],answered=0;
qs.forEach(function(x,i){var t=store[category+':'+setup.experience+':'+i]||'';if(t.trim().length>20)answered++;var a=analyseAnswer(t,{keywords:CATEGORY_BANK[category].keywords,expectedTense:x.tense});if(a.words>=8)scored.push({q:x.q,a:a});});
if(!scored.length){$('ivMsg').textContent='Answer at least one question, then open the session summary.';return;}
var avg=Math.round(scored.reduce(function(s,r){return s+r.a.scores.confidence;},0)/scored.length);
var labels={completion:'answer completeness',grammar:'English and grammar',structure:'structure',relevance:'role relevance and proof',delivery:'delivery and pace'};
var weakest=Object.keys(labels).map(function(k){return{k:k,v:Math.round(scored.reduce(function(s,r){return s+r.a.scores[k];},0)/scored.length)};}).sort(function(a,b){return a.v-b.v;})[0];
var best=scored.slice().sort(function(a,b){return b.a.scores.confidence-a.a.scores.confidence;})[0];
$('feedback').innerHTML='<div class="confHead"><div class="confRing" style="--p:'+avg+'"><span>'+avg+'</span><small>/100</small></div><div><b>Session practice score</b><p>'+answered+' of '+qs.length+' questions answered with detail</p></div></div><h4>Strongest answer</h4><p>“'+best.q+'” scored '+best.a.scores.confidence+'/100. Keep that structure.</p><h4>Focus next</h4><p>Your weakest area is <b>'+labels[weakest.k]+'</b> at '+weakest.v+'/100. Practise two more answers fixing only that, then retest.</p><h4>Confidence routine</h4><ul><li>Answer out loud once without stopping.</li><li>Read the feedback and choose one fix.</li><li>Answer again inside the timer.</li><li>Finish with the result and why it fits the role.</li></ul><p class="coachFine">Scores are practice signals from transparent rules, not a hiring decision.</p>';}
var Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,recog=null,listening=false,baseText='';
function setVoiceStatus(m){$('voiceNote').textContent=m;}
function stopListening(){if(recog&&listening){try{recog.stop();}catch(e){}}listening=false;document.body.classList.remove('listening');if($('micBtn')){$('micBtn').textContent='🎙 Start speaking';$('micBtn').classList.remove('live');}}
function startListening(){if(!Recognition){setVoiceStatus('Voice typing is not supported in this browser. No problem: type your answer, or open this page in Chrome or Edge for voice. Feedback works the same from text.');$('answer').focus();return;}
baseText=$('answer').value.trim();recog=new Recognition();recog.lang='en-NG';recog.interimResults=true;recog.continuous=true;recog.maxAlternatives=1;
recog.onresult=function(e){var fin='',interim='';for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)fin+=e.results[i][0].transcript+' ';else interim+=e.results[i][0].transcript;}if(fin)baseText=(baseText+' '+fin).trim();$('answer').value=(baseText+(interim?' '+interim:'')).trim();updateCount();};
recog.onerror=function(e){stopListening();if(e.error==='not-allowed'||e.error==='service-not-allowed')setVoiceStatus('Microphone permission was blocked. Allow the microphone in your browser, or type your answer. Camera is never used.');else if(e.error==='no-speech')setVoiceStatus('I did not hear speech. Move closer to the microphone and try again, or type your answer.');else setVoiceStatus('Voice typing stopped ('+e.error+'). Your text is safe. Type, or tap Start speaking again.');};
recog.onend=function(){if(listening)stopListening();save();};
try{recog.start();listening=true;document.body.classList.add('listening');$('micBtn').textContent='⏹ Stop speaking';$('micBtn').classList.add('live');setVoiceStatus('Listening. Speak naturally, no face on camera. Tap Stop speaking when you finish. Speech recognition is provided by your browser and may use its speech service; WorkNaija stores only the transcript on this device.');if(!running)startTimer();}catch(err){setVoiceStatus('Voice typing could not start. Type your answer instead. Feedback still works.');}}
function speakQuestion(){if(!('speechSynthesis' in window)){$('ivMsg').textContent='Question audio is not supported in this browser. Read the question aloud yourself, then answer.';return;}window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(questions()[cur].q);u.lang='en-NG';u.rate=.96;window.speechSynthesis.speak(u);$('ivMsg').textContent='Interviewer question playing. Answer when it finishes.';}
function refreshSetup(){save();cur=0;stopListening();render();}
$('categorySelect').onchange=function(){category=this.value;roleKey=category;refreshSetup();};
$('experienceSelect').onchange=function(){setup.experience=this.value;refreshSetup();};
$('nyscSelect').onchange=function(){setup.nysc=this.value;refreshSetup();};
$('customRole').oninput=function(){setup.role=this.value.trim();customRole=setup.role;save();renderGenerated();renderList();$('qHint').textContent='Why asked: '+questions()[cur].why+' Coach hint: '+questions()[cur].hint;if(cur===0||cur===questions().length-1)$('qText').textContent=questions()[cur].q;};
$('locationInput').oninput=function(){setup.location=this.value.trim();save();renderGenerated();};
$('licenceInput').oninput=function(){setup.licence=this.value.trim();save();renderGenerated();};
$('salaryInput').oninput=function(){setup.salary=this.value.trim();save();renderGenerated();};
$('generateQuestions').onclick=function(){save();cur=0;render();$('ivMsg').textContent='Generated '+questions().length+' likely questions for '+category+'. Start with question 1 or tap any question above.';document.getElementById('practice').scrollIntoView({behavior:'smooth',block:'start'});};
$('durationSelect').onchange=function(){targetSecs=+this.value;resetTimer();};
$('timerBtn').onclick=startTimer;$('timerReset').onclick=resetTimer;
$('micBtn').onclick=function(){listening?stopListening():startListening();};
$('hearBtn').onclick=speakQuestion;
$('feedbackBtn').onclick=function(){stopListening();stopTimer();showFeedback();};
$('makeSummary').onclick=showSummary;
$('nextQ').onclick=function(){save();stopListening();if(cur<questions().length-1){cur++;render();}else showSummary();};
$('prevQ').onclick=function(){save();stopListening();if(cur>0){cur--;render();}};
$('answer').oninput=function(){updateCount();save();};
$('sampleBtn').onclick=function(){$('answer').value='I am a customer service professional and I have worked with customers in a bank. Last year, a customer came in angry because a transfer had failed twice. I listened first, I checked the record, and I called the operations team while the customer waited. We found the error and we reversed the charge the same day. The customer thanked me and later opened another account with us. I learned that calm listening and clear updates build trust, and I will bring that same care to this role.';elapsed=42;updateCount();save();showFeedback();};
var errorBtn=$('errorSampleBtn');if(errorBtn)errorBtn.onclick=function(){$('answer').value='Am a graduate and I has worked in a bank since three years. Yesterday I go to office and my manager he tell me that a customer don\'t has her card. I did not went back, I resolves it and she was very much happy. If I will get this job, I will to bring more better results.';elapsed=38;updateCount();save();showFeedback();};
$('clearBtn').onclick=function(){if(!window.confirm('Clear saved answers and scores for this category on this device?'))return;Object.keys(store).forEach(function(k){if(k.indexOf(category+':'+setup.experience+':')===0)delete store[k];});Object.keys(results).forEach(function(k){if(k.indexOf(category+':'+setup.experience+':')===0)delete results[k];});localStorage.setItem('wn-iv-coach',JSON.stringify(store));localStorage.setItem('wn-iv-results',JSON.stringify(results));cur=0;render();};
$('notes').value=localStorage.getItem('wn-iv-notes')||'';$('notes').oninput=function(e){localStorage.setItem('wn-iv-notes',e.target.value);};
$('ivForm').onsubmit=function(e){e.preventDefault();var body=['Name: '+$('ivName').value,'Email: '+$('ivEmail').value,'Role and company: '+$('ivRole').value,'Interview date: '+($('ivDate').value||'Not stated'),'Preferred mode: '+$('ivMode').value,'Package: '+$('ivPackage').value].join('\n');$('ivFormMsg').textContent='Opening your mail app. Nothing has been submitted yet; press send in your mail app to send this request.';location.href='mailto:adeyemildpp@gmail.com?subject='+encodeURIComponent('WorkNaija interview prep request')+'&body='+encodeURIComponent(body);};
if(!Recognition)setVoiceStatus('Voice typing is not supported in this browser. Type your answer here, or open this page in Chrome or Edge for voice. Feedback works the same from text.');
render();
})();

;
// Compact interview: open folded sections from anchor links; bring feedback into view on phones.
(function(){
  function openHash(){
    var id=(location.hash||'').slice(1); if(!id) return;
    var el=document.getElementById(id);
    if(el && el.tagName==='DETAILS'){ el.open=true; }
  }
  window.addEventListener('hashchange',openHash); openHash();
  document.querySelectorAll('a[href="#packages"],a[href="#request"]').forEach(function(a){
    a.addEventListener('click',function(){
      var el=document.querySelector(a.getAttribute('href'));
      if(el && el.tagName==='DETAILS') el.open=true;
    });
  });
  var fb=document.getElementById('feedbackBtn');
  if(fb) fb.addEventListener('click',function(){
    setTimeout(function(){
      var panel=document.querySelector('.ivFeedbackPanel');
      if(panel && window.innerWidth<=900) panel.scrollIntoView({behavior:'smooth',block:'start'});
    },60);
  });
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
/* WorkNaija service pages: clean stagger reveal. Nothing entered is sent or stored. */
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.ivPanel,.pack,.cvPageMain .panel,.postJobMain .panel,.sideCard,.eligCard,.applyCard,.loginPanel,.similarJobs .job,.similarJobs article';
  var seen = new WeakSet();
  var io = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('spIn'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }) : null;

  function tag(root) {
    var nodes = (root || document).querySelectorAll(SEL);
    nodes.forEach(function (el, i) {
      if (seen.has(el)) return;
      seen.add(el);
      if (!io) return;
      el.classList.add('spReveal');
      el.style.transitionDelay = Math.min(i % 6, 5) * 55 + 'ms';
      io.observe(el);
      /* safety: never leave content hidden */
      setTimeout(function () { el.classList.add('spIn'); }, 1600);
    });
  }
  tag(document);
  /* job detail renders dynamically after fetch */
  if ('MutationObserver' in window) {
    var mo = new MutationObserver(function () { tag(document); });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 12000);
  }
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

