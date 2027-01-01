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
// Public browser fallback only. Production config comes from /api/public-config
// using Vercel env vars. Never put SUPABASE_SERVICE_ROLE_KEY here.
window.WORKNAIJA_AUTH_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  siteUrl: "https://worknaija-daily.vercel.app",
  adminRedirectPath: "/admin",
  allowedRoles: ["owner", "admin", "muse_poster", "editor"]
};

;
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const SESSION_KEY = "worknaijaAdminAuthSession";
  const REMEMBER_KEY = "worknaijaAdminRemember";
  const STAFF_ROLES = ["owner", "admin", "muse_poster", "editor"];
  const ALL_ROLES = [...STAFF_ROLES, "employer", "job_seeker"];
  const CV_BUCKET = "cv-uploads";

  const ROLE_INFO = {
    owner: {
      label: "Owner",
      summary: "Full monitoring and control: jobs, Labour News, CV queue, payments, analytics, audit log and staff roles.",
      canCreateJob: true, canApprove: true, canPublish: true, canReject: true, canExpire: true,
      canDeleteAnyJob: true, canCv: true, canPayments: true, canAnalytics: true,
      canRevenue: true, canAudit: true, canViewStaff: true, canManageStaff: true
    },
    admin: {
      label: "Admin",
      summary: "Daily operations: approve and publish jobs and Labour News, CV queue, payments, analytics and audit log. Staff roles stay with the Owner.",
      canCreateJob: true, canApprove: true, canPublish: true, canReject: true, canExpire: true,
      canDeleteAnyJob: true, canCv: true, canPayments: true, canAnalytics: true,
      canRevenue: true, canAudit: true, canViewStaff: true, canManageStaff: false
    },
    muse_poster: {
      label: "Muse Poster",
      summary: "Draft verified jobs and submit them for review. You can edit your own draft and pending listings, but you cannot approve or publish, and revenue, private CVs and the audit log stay closed.",
      canCreateJob: true, canApprove: false, canPublish: false, canReject: false, canExpire: false,
      canDeleteAnyJob: false, canCv: false, canPayments: false, canAnalytics: false,
      canRevenue: false, canAudit: false, canViewStaff: false, canManageStaff: false
    },
    editor: {
      label: "Editor",
      summary: "Review quality: edit and reject draft or pending listings and help with the CV queue. Publishing needs Owner or Admin approval, and payments, revenue and staff roles stay closed.",
      canCreateJob: true, canApprove: false, canPublish: false, canReject: true, canExpire: true,
      canDeleteAnyJob: false, canCv: true, canPayments: false, canAnalytics: false,
      canRevenue: false, canAudit: false, canViewStaff: false, canManageStaff: false
    }
  };

  const JOB_STATUS_LABELS = {
    draft: "Draft", pending_review: "Pending review", approved: "Approved",
    published: "Published", rejected: "Rejected", expired: "Expired"
  };
  const PAID_STATUSES = ["approved", "paid", "successful", "completed", "success"];

  let config = null;          // { supabaseUrl, supabaseAnonKey, siteUrl, adminRedirectPath, configured }
  let session = null;         // { accessToken, refreshToken, expiresAt, userId, email }
  let profile = null;         // row from public.profiles
  let method = "password";
  let refreshTimer = null;
  let recoveryPending = false;

  const AUDIT_PAGE_SIZE = 10;
  const state = {
    categories: [], employers: [], jobs: [], labourNews: [], cvRequests: [], payments: [],
    events: [], alertSubscribers: [], analyticsSummary: null, channelSummary: null, analyticsDays: 30, reports: [], auditLogs: [], profiles: [], auditPage: 1,
    errors: {} // section -> message, so failures are shown honestly instead of as zeros
  };

  /* ---------- small helpers ---------- */

  const esc = (value) => String(value ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

  const safeUrl = (value) => {
    try {
      const url = new URL(String(value || ""));
      return (url.protocol === "https:" || url.protocol === "http:") ? url.href : "";
    } catch { return ""; }
  };

  const fmtDate = (value) => {
    if (!value) return "Not set";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
  };
  const fmtDay = (value) => {
    if (!value) return "Not set";
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-NG", { dateStyle: "medium" });
  };
  const fmtNaira = (kobo) => {
    const naira = Number(kobo || 0) / 100;
    return `₦${naira.toLocaleString("en-NG", { maximumFractionDigits: naira % 1 ? 2 : 0 })}`;
  };
  const linesToText = (value) => Array.isArray(value) ? value.join("\n") : String(value ?? "");
  const badge = (status) => `<span class="badge ${esc(status || "")}">${esc(JOB_STATUS_LABELS[status] || String(status || "unknown").replaceAll("_", " "))}</span>`;
  const roleInfo = () => ROLE_INFO[profile?.role] || ROLE_INFO.editor;
  const deadlinePassed = (job) => Boolean(job?.deadline && new Date(`${String(job.deadline).slice(0, 10)}T23:59:59+01:00`) < new Date());
  const needsArchive = (job) => job?.status === "published" && deadlinePassed(job);
  const isOwnerAdmin = () => profile?.role === "owner" || profile?.role === "admin";

  function setMessage(selector, text, type = "") {
    const el = $(selector);
    if (!el) return;
    el.textContent = text;
    el.className = `loginMessage ${type}`.trim();
  }


  /* ---------- shared in-page confirmation ---------- */
  let confirmState = null;
  function ensureConfirmModal() {
    let scrim = $("#adminConfirmScrim");
    if (scrim) return scrim;
    scrim = document.createElement("div");
    scrim.id = "adminConfirmScrim";
    scrim.className = "confirmScrim";
    scrim.hidden = true;
    scrim.innerHTML = `
      <section class="confirmCard" role="alertdialog" aria-modal="true" aria-labelledby="adminConfirmTitle" aria-describedby="adminConfirmWarning">
        <button class="confirmClose" type="button" data-confirm-cancel aria-label="Cancel and close">×</button>
        <div class="confirmHead">
          <span class="confirmIcon" aria-hidden="true"></span>
          <div>
            <p class="confirmKicker" id="adminConfirmKicker"></p>
            <h3 id="adminConfirmTitle"></h3>
          </div>
        </div>
        <div class="confirmDetail">
          <b id="adminConfirmDetailTitle"></b>
          <div id="adminConfirmDetailLines"></div>
          <div class="confirmMeta" id="adminConfirmMeta"></div>
        </div>
        <p class="confirmWarning" id="adminConfirmWarning"></p>
        <p class="confirmError" id="adminConfirmError" role="alert" hidden></p>
        <div class="confirmActions">
          <button class="btn ghost" type="button" data-confirm-cancel id="adminConfirmCancel">Cancel</button>
          <button class="btn confirmGo" type="button" id="adminConfirmGo"></button>
        </div>
        <p class="confirmHint" id="adminConfirmHint"></p>
      </section>`;
    document.body.appendChild(scrim);
    scrim.addEventListener("click", (event) => {
      if (event.target === scrim) closeConfirm(false);
      if (event.target.closest("[data-confirm-cancel]")) closeConfirm(false);
    });
    $("#adminConfirmGo").addEventListener("click", runConfirm);
    document.addEventListener("keydown", (event) => {
      if (!confirmState || scrim.hidden) return;
      if (event.key === "Escape") { event.preventDefault(); closeConfirm(false); }
      if (event.key === "Tab") {
        const focusable = [...scrim.querySelectorAll("button:not(:disabled)")];
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    return scrim;
  }
  function closeConfirm(result) {
    if (!confirmState || confirmState.busy) return;
    const { resolve, returnFocus } = confirmState;
    confirmState = null;
    const scrim = $("#adminConfirmScrim");
    if (scrim) scrim.hidden = true;
    document.body.classList.remove("confirmOpen");
    if (returnFocus?.isConnected) returnFocus.focus();
    resolve(result);
  }
  async function runConfirm() {
    if (!confirmState || confirmState.busy) return;
    const state = confirmState;
    const go = $("#adminConfirmGo"), cancel = $("#adminConfirmCancel"), close = $(".confirmClose"), errorBox = $("#adminConfirmError");
    state.busy = true;
    go.disabled = true; cancel.disabled = true; close.disabled = true;
    go.innerHTML = `<span class="confirmSpinner" aria-hidden="true"></span>${esc(state.busyLabel)}`;
    errorBox.hidden = true; errorBox.textContent = "";
    try {
      if (state.onConfirm) await state.onConfirm();
      state.busy = false;
      closeConfirm(true);
    } catch (error) {
      state.busy = false;
      go.disabled = false; cancel.disabled = false; close.disabled = false;
      go.textContent = state.confirmLabel;
      errorBox.textContent = error.message || "That did not work. Check the details and try again.";
      errorBox.hidden = false;
      cancel.focus();
    }
  }
  function confirmAction(options) {
    const scrim = ensureConfirmModal();
    const danger = options.danger !== false;
    $("#adminConfirmKicker").textContent = options.kicker || (danger ? "Permanent delete" : "Please confirm");
    $("#adminConfirmTitle").textContent = options.title || "Are you sure?";
    $("#adminConfirmDetailTitle").textContent = options.detailTitle || "";
    $("#adminConfirmDetailLines").innerHTML = (options.detailLines || []).filter(Boolean)
      .map((line) => `<span>${esc(line)}</span>`).join("");
    $("#adminConfirmMeta").innerHTML = (options.meta || []).filter(Boolean)
      .map((item) => `<span class="confirmPill ${esc(item.tone || "")}">${esc(item.label)}</span>`).join("");
    $("#adminConfirmWarning").textContent = options.warning || "";
    $("#adminConfirmWarning").hidden = !options.warning;
    $("#adminConfirmHint").textContent = options.hint || "Cancel is safe. Nothing changes until you confirm.";
    const go = $("#adminConfirmGo");
    go.textContent = options.confirmLabel || "Confirm";
    go.className = `btn confirmGo ${danger ? "deleteSolid" : "accent"}`;
    go.disabled = false;
    $("#adminConfirmCancel").disabled = false;
    $(".confirmClose").disabled = false;
    $("#adminConfirmError").hidden = true;
    scrim.querySelector(".confirmCard").classList.toggle("isDanger", danger);
    scrim.querySelector(".confirmIcon").innerHTML = danger
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
    scrim.hidden = false;
    document.body.classList.add("confirmOpen");
    return new Promise((resolve) => {
      confirmState = { resolve, busy: false, onConfirm: options.onConfirm,
        confirmLabel: options.confirmLabel || "Confirm",
        busyLabel: options.busyLabel || "Working…",
        returnFocus: document.activeElement };
      $("#adminConfirmCancel").focus();
    });
  }

  /* ---------- configuration ---------- */

  function normaliseConfig(raw, fallback) {
    const merged = { ...(fallback || {}), ...(raw || {}) };
    const supabaseUrl = String(merged.supabaseUrl || "").trim().replace(/\/$/, "");
    const supabaseAnonKey = String(merged.supabaseAnonKey || "").trim();
    let urlOk = false;
    try {
      const parsed = new URL(supabaseUrl);
      urlOk = parsed.protocol === "https:" || (parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname));
    } catch { urlOk = false; }
    return {
      supabaseUrl: urlOk ? supabaseUrl : "",
      supabaseAnonKey,
      siteUrl: String(merged.siteUrl || "").trim().replace(/\/$/, ""),
      adminRedirectPath: String(merged.adminRedirectPath || "/admin"),
      configured: Boolean(urlOk && supabaseAnonKey)
    };
  }

  async function loadConfig() {
    const fallback = window.WORKNAIJA_AUTH_CONFIG || {};
    let remote = null;
    try {
      const response = await fetch("/api/public-config", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (response.ok) remote = await response.json().catch(() => null);
    } catch { remote = null; }
    // Prefer the deployment endpoint; fall back to the static config only when
    // the endpoint is absent or reports itself unconfigured.
    if (remote && (remote.configured || (remote.supabaseUrl && remote.supabaseAnonKey))) {
      config = normaliseConfig(remote, fallback);
    } else {
      config = normaliseConfig(fallback, {});
      if (remote?.siteUrl && !config.siteUrl) config.siteUrl = String(remote.siteUrl).replace(/\/$/, "");
    }
    return config;
  }

  const redirectTo = () => `${config.siteUrl || location.origin}${config.adminRedirectPath.startsWith("/") ? "" : "/"}${config.adminRedirectPath}`;

  /* ---------- session storage ---------- */

  function storeSession() {
    if (!session) return;
    const remember = localStorage.getItem(REMEMBER_KEY) === "1";
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
  }
  function readStoredSession() {
    for (const store of [localStorage, sessionStorage]) {
      try {
        const parsed = JSON.parse(store.getItem(SESSION_KEY) || "null");
        if (parsed?.accessToken && parsed?.refreshToken) return parsed;
      } catch { /* corrupted entry is ignored and cleared below */ }
    }
    return null;
  }
  function clearStoredSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    session = null;
    profile = null;
    if (refreshTimer) clearTimeout(refreshTimer);
  }
  function adoptAuthTokens(data) {
    session = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: data.expires_at ? data.expires_at * 1000 : Date.now() + Number(data.expires_in || 3600) * 1000,
      userId: data.user?.id || session?.userId || "",
      email: data.user?.email || session?.email || ""
    };
    storeSession();
    scheduleRefresh();
  }
  function scheduleRefresh() {
    if (refreshTimer) clearTimeout(refreshTimer);
    if (!session?.expiresAt) return;
    const delay = Math.max(5000, session.expiresAt - Date.now() - 60000);
    refreshTimer = setTimeout(() => { refreshSession().catch(() => showLogin("Your session expired. Please sign in again.", "error")); }, delay);
  }

  /* ---------- Supabase Auth REST ---------- */

  async function authRequest(path, { method: httpMethod = "POST", body, token } = {}) {
    const response = await fetch(`${config.supabaseUrl}/auth/v1/${path}`, {
      method: httpMethod,
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${token || config.supabaseAnonKey}`
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.msg || data.message || data.error_description || data.error || "Supabase Auth request failed.");
    }
    return data;
  }

  async function refreshSession() {
    if (!session?.refreshToken) throw new Error("No refresh token available.");
    const data = await authRequest("token?grant_type=refresh_token", { body: { refresh_token: session.refreshToken } });
    adoptAuthTokens(data);
    return session;
  }

  async function ensureFreshToken() {
    if (session && session.expiresAt - Date.now() < 60000) await refreshSession();
  }

  /* ---------- PostgREST + Storage ---------- */

  async function restRequest(path, { method: httpMethod = "GET", body, retry = true } = {}) {
    await ensureFreshToken();
    const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
      method: httpMethod,
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${session.accessToken}`,
        Prefer: "return=representation"
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (response.status === 401 && retry) {
      await refreshSession();
      return restRequest(path, { method: httpMethod, body, retry: false });
    }
    if (!response.ok) {
      const error = new Error(data?.message || data?.hint || `Request failed (${response.status}).`);
      error.code = data?.code || "";
      error.details = data?.details || "";
      throw error;
    }
    return data;
  }

  // The schema is still settling, so writes tolerate optional columns that do
  // not exist yet: PostgREST names the unknown column and we retry without it.
  // Required job fields are never stripped silently. In particular, if
  // jobs.experience_level is missing (010_experience_level.sql not run yet),
  // saving must fail loudly instead of reporting success while the selected
  // Entry/Mid/Senior level is discarded and the public classifier takes over.
  const REQUIRED_JOB_COLUMNS = new Set([
    "title", "company", "location", "category_id", "description",
    "experience", "experience_level", "status", "employer_id", "verification_note",
    "source_type", "domain_mismatch_reason", "fee_position"
  ]);
  const REQUIRED_EMPLOYER_COLUMNS = new Set([
    "name", "slug", "sector", "careers_url", "profile_status",
    "warning_note", "verification_note"
  ]);
  async function writeRow(table, httpMethod, query, payload) {
    const body = { ...payload };
    const listFields = ["responsibilities", "requirements", "qualifications", "benefits"];
    let convertedLists = false;
    for (let attempt = 0; attempt < 16; attempt += 1) {
      try {
        const rows = await restRequest(`${table}${query}`, { method: httpMethod, body });
        return Array.isArray(rows) ? rows[0] : rows;
      } catch (error) {
        const text = `${error.message} ${error.details || ""}`;
        const unknown = text.match(/'([a-zA-Z0-9_]+)' column/) || text.match(/column (?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+) does not exist/);
        if (unknown && unknown[1] in body) {
          if (table === "employers" && REQUIRED_EMPLOYER_COLUMNS.has(unknown[1])) {
            throw new Error(`Employer field "${unknown[1]}" was not saved: that database column is missing. Run supabase/012_employer_profiles.sql once in Supabase, refresh Admin, then save again. Nothing was reported as saved.`);
          }
          if (table === "jobs" && REQUIRED_JOB_COLUMNS.has(unknown[1])) {
            throw new Error(unknown[1] === "experience_level"
              ? "Experience level was not saved: the jobs.experience_level column is missing. Run supabase/010_experience_level.sql once in Supabase, then save this job again. Nothing was reported as saved."
              : ["source_type", "domain_mismatch_reason", "fee_position"].includes(unknown[1])
                ? `Verification receipt field "${unknown[1]}" was not saved: that database column is missing. Run supabase/013_verification_receipt.sql once in Supabase, refresh Admin, then save again. Nothing was reported as saved.`
                : `Required job field "${unknown[1]}" was not saved: that database column is missing. Run the pending Supabase migration, then save again.`);
          }
          delete body[unknown[1]];
          continue;
        }
        if (!convertedLists && /array|json/i.test(text) && listFields.some((field) => typeof body[field] === "string")) {
          listFields.forEach((field) => {
            if (typeof body[field] === "string") body[field] = body[field].split("\n").map((line) => line.trim()).filter(Boolean);
          });
          convertedLists = true;
          continue;
        }
        throw error;
      }
    }
    throw new Error("The database rejected the record after several attempts. Check the schema columns for this table.");
  }

  async function audit(action, entityType = "", entityId = "", detail = "", metadata = {}) {
    if (!session || !profile) return;
    try {
      await writeRow("audit_logs", "POST", "", {
        actor_id: profile.id,
        actor_email: profile.email || session.email,
        actor_role: profile.role,
        action,
        entity_type: entityType || null,
        entity_id: entityId ? String(entityId) : null,
        detail: detail || null,
        metadata
      });
    } catch (error) {
      // Auditing must never block the staff action itself, but the failure is
      // surfaced in the console and in the Audit tab error area on next load.
      console.warn("Audit log insert failed:", error.message);
    }
  }

  /* ---------- profile verification ---------- */

  async function verifyProfile() {
    const user = await authRequest("user", { method: "GET", token: session.accessToken });
    session.userId = user.id;
    session.email = user.email || session.email;
    storeSession();
    const rows = await restRequest(`profiles?id=eq.${encodeURIComponent(user.id)}&select=*`);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) {
      throw new Error("You are signed in, but no staff profile exists for this account. Ask the Owner to add your row to public.profiles with a staff role, then sign in again.");
    }
    if (!STAFF_ROLES.includes(row.role)) {
      throw new Error(`This account has the role "${row.role || "none"}", which has no admin access. Ask the Owner to assign a staff role in public.profiles.`);
    }
    profile = row;
    return profile;
  }

  /* ---------- view switching ---------- */

  function showOnly(viewId) {
    ["setupView", "loginView", "recoveryView", "dashboardView"].forEach((id) => {
      $(`#${id}`).classList.toggle("hidden", id !== viewId);
    });
    const inDashboard = viewId === "dashboardView";
    $("#logoutBtn").classList.toggle("hidden", !inDashboard);
    $("#sessionBadge").classList.toggle("hidden", !inDashboard);
  }

  function showSetup() {
    document.title = "Admin Setup Required | WorkNaija Daily";
    showOnly("setupView");
  }

  function showLogin(message = "", type = "") {
    document.title = "Admin Login | WorkNaija Daily";
    showOnly("loginView");
    $("#loginFieldset").disabled = false;
    if (message) setMessage("#loginMessage", message, type);
  }

  function setMethod(next) {
    method = next;
    $$(".loginTab").forEach((tab) => {
      const active = tab.dataset.method === method;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    $("#passwordField").classList.toggle("hidden", method !== "password");
    $("#adminPassword").required = method === "password";
    $("#loginSubmit").textContent = method === "password" ? "Sign in securely"
      : method === "magic" ? "Email me a magic link" : "Send password reset email";
    setMessage("#loginMessage", "");
  }

  async function enterDashboard() {
    await verifyProfile();
    document.title = "Admin Dashboard | WorkNaija Daily";
    const info = roleInfo();
    $("#sessionBadge").textContent = `${info.label} • ${profile.email || session.email}`;
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const firstName = String(profile.full_name || "").trim().split(/\s+/)[0];
    $("#dashboardTitle").textContent = firstName ? `${greeting}, ${firstName}` : `${info.label} monitoring centre`;
    const initials = String(profile.full_name || profile.email || session.email || "W").trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "W";
    const avatar = $("#dashboardAvatar");
    if (avatar) avatar.textContent = initials;
    $("#dashboardIdentity").textContent = `${profile.full_name ? `${profile.full_name} (${profile.email || session.email})` : (profile.email || session.email)} signed in as ${info.label}. Role verified against public.profiles.`;
    $("#permissionBanner").innerHTML = `<b>${esc(info.label)} permissions:</b> ${esc(info.summary)}`;
    applyTabPermissions();
    showOnly("dashboardView");
    await loadAll();
  }

  function applyTabPermissions() {
    const info = roleInfo();
    const visible = {
      overview: true,
      jobs: true,
      employers: true,
      labour: true,
      cv: info.canCv,
      payments: info.canPayments,
      analytics: info.canAnalytics,
      audit: info.canAudit,
      staff: true
    };
    $$(".dashTab").forEach((tab) => tab.classList.toggle("hidden", !visible[tab.dataset.tab]));
    Object.entries(visible).forEach(([tab, allowed]) => {
      if (!allowed) $(`[data-panel="${tab}"]`).classList.add("hidden");
    });
    $("#newJobBtn").classList.toggle("hidden", !info.canCreateJob);
    $("#paymentFormWrap").classList.toggle("hidden", !info.canPayments);
    switchTab("overview");
  }

  function switchTab(name) {
    $$(".dashTab").forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    $$(".tabPanel").forEach((panel) => panel.classList.toggle("hidden", panel.dataset.panel !== name));
  }

  async function logout(reason = "Logged out securely.") {
    if (session && profile) await audit("admin_logout", "profile", profile.id, "Session ended");
    if (session?.accessToken && config?.configured) {
      try { await authRequest("logout", { body: {}, token: session.accessToken }); } catch { /* local sign-out still proceeds */ }
    }
    recoveryPending = false;
    clearStoredSession();
    $("#adminPassword").value = "";
    showLogin(reason, "success");
  }

  /* ---------- data loading ---------- */

  async function loadSection(key, path) {
    try {
      const rows = await restRequest(path);
      state[key] = Array.isArray(rows) ? rows : [];
      delete state.errors[key];
    } catch (error) {
      state[key] = [];
      state.errors[key] = error.message;
    }
  }

  async function loadAll() {
    const info = roleInfo();
    setMessage("#dashboardMessage", "Loading live data from Supabase…");
    const tasks = [
      loadSection("categories", "categories?select=*&order=sort_order.asc,name.asc"),
      loadSection("employers", "employers?select=*&order=name.asc&limit=500"),
      loadSection("jobs", "jobs?select=*&order=created_at.desc&limit=500"),
      loadSection("labourNews", "labour_news?select=*&order=published_at.desc.nullslast,created_at.desc&limit=200")
    ];
    if (info.canCv) tasks.push(loadSection("cvRequests", "cv_requests?select=*&order=created_at.desc&limit=500"));
    if (info.canPayments || info.canRevenue) tasks.push(loadSection("payments", "payments?select=*&order=created_at.desc&limit=500"));
    if (info.canAnalytics) tasks.push(loadSection("alertSubscribers", "email_subscribers?select=status,preferences&limit=1000"));
    // Referral panel counts state.events; it was never loaded, so it always showed 0.
    if (info.canAnalytics) tasks.push(loadSection("events", "events?select=event_type,job_id,session_id,path,referrer,metadata,created_at&order=created_at.desc&limit=1000"));
    if (info.canAnalytics) tasks.push((async () => { try { state.analyticsSummary = await restRequest("rpc/admin_analytics_summary", { method: "POST", body: { p_days: 30 } }); delete state.errors.analytics; } catch (e) { state.analyticsSummary = null; state.errors.analytics = e.message; } })());
    // Server channel totals (017). Fallback: aggregate loaded events in renderAnalytics.
    if (info.canAnalytics) tasks.push((async () => { try { state.channelSummary = await restRequest("rpc/admin_channel_analytics_summary", { method: "POST", body: { p_days: 30 } }); delete state.errors.channels; } catch (e) { state.channelSummary = null; state.errors.channels = e.message; } })());
    if (isOwnerAdmin()) tasks.push(loadSection("reports", "reports?select=*&order=created_at.desc&limit=200"));
    if (info.canAudit) tasks.push(loadSection("auditLogs", "audit_logs?select=*&order=created_at.desc&limit=200"));
    if (info.canViewStaff) tasks.push(loadSection("profiles", "profiles?select=*&order=created_at.asc&limit=500"));
    await Promise.all(tasks);
    await archiveExpiredJobs(true);
    renderAll();
    const sync = $("#lastSync");
    if (sync) sync.textContent = new Date().toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });
    const failed = Object.keys(state.errors);
    setMessage("#dashboardMessage",
      failed.length ? `Loaded with problems in: ${failed.join(", ")}. Details are shown in each section; nothing has been filled in with placeholder numbers.` : `Live data loaded ${new Date().toLocaleTimeString("en-NG")}.`,
      failed.length ? "error" : "success");
  }

  async function archiveExpiredJobs(auto = false) {
    const due = state.jobs.filter(needsArchive);
    const button = $("#archiveExpiredBtn");
    if (button) {
      button.textContent = due.length ? `Archive expired (${due.length})` : "Archive expired";
      button.classList.toggle("hidden", !roleInfo().canExpire || !due.length);
    }
    if (!due.length) return 0;
    if (!roleInfo().canExpire || (auto && !isOwnerAdmin())) return 0;
    let done = 0;
    const archiveDue = async () => {
      for (const job of due) {
        try {
          await writeRow("jobs", "PATCH", `?id=eq.${encodeURIComponent(job.id)}`, { status: "expired" });
          job.status = "expired"; done++;
          await audit("job_expired", "job", job.id, `${job.title} at ${job.company} archived after deadline ${String(job.deadline).slice(0, 10)}`);
        } catch (error) { state.errors.jobs = `Expired archive failed for ${job.title}: ${error.message}`; }
      }
    };
    if (!auto) {
      const ok = await confirmAction({
        danger: false, kicker: "Archive expired", title: `Archive ${due.length} expired job${due.length === 1 ? "" : "s"}?`,
        detailTitle: due.map((job) => job.title).slice(0, 3).join(", ") + (due.length > 3 ? ` and ${due.length - 3} more` : ""),
        detailLines: ["They stay in Admin as Expired."],
        meta: [{ label: `${due.length} job${due.length === 1 ? "" : "s"}`, tone: "warn" }],
        warning: "They will leave all public listings. You can still see them in Admin.",
        confirmLabel: "Archive expired", busyLabel: "Archiving…", onConfirm: archiveDue
      });
      if (!ok) return 0;
    } else {
      await archiveDue();
    }
    if (done) setMessage("#jobsMessage", `${done} expired job${done === 1 ? "" : "s"} archived and removed from public listings.`, "success");
    if (button) button.classList.toggle("hidden", !state.jobs.some(needsArchive));
    return done;
  }

  function renderAll() {
    renderCategoryOptions();
    renderOverview();
    renderJobs();
    renderEmployers();
    renderLabour();
    renderCv();
    renderPayments();
    renderAnalytics();
    renderAudit();
    renderStaff();
  }

  const categoryName = (id) => state.categories.find((category) => category.id === id)?.name || "";
  const jobType = (job) => job.type || job.work_type || "";
  const paymentKobo = (payment) => Number(payment.amount_kobo ?? (payment.amount != null ? Number(payment.amount) * 100 : 0)) || 0;

  function renderCategoryOptions() {
    const options = state.categories.map((category) =>
      `<option value="${esc(category.id)}">${esc(category.name)}</option>`).join("");
    const filter = $("#jobCategoryFilter");
    const filterValue = filter.value;
    filter.innerHTML = `<option value="">All categories</option>${options}`;
    filter.value = filterValue;
    const formSelect = $("#jf_category");
    const formValue = formSelect.value;
    formSelect.innerHTML = `<option value="">No category selected</option>${options}`;
    formSelect.value = formValue;
    const employerSelect = $("#jf_employer");
    const employerValue = employerSelect.value;
    employerSelect.innerHTML = `<option value="">Not linked</option>` + state.employers.map((employer) =>
      `<option value="${esc(employer.id)}">${esc(employer.name)}</option>`).join("");
    employerSelect.value = employerValue;
  }

  /* ---------- overview ---------- */

  function tickBars(active) {
    const total = 14;
    const on = Math.max(0, Math.min(total, Math.round(Number(active) || 0)));
    return `<div class="ticks" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < on ? "" : "off"}"></i>`).join("")}</div>`;
  }

  function metricCard(value, label, sub = "", delta = "", ticks = null) {
    return `<article class="kpiCard"><div class="cardHead"><h3>${esc(label)}</h3><span class="dots" aria-hidden="true">•••</span></div><div class="kpiNum">${esc(value)}${delta ? `<span class="delta">${esc(delta)}</span>` : ""}</div>${sub ? `<div class="kpiLabel">${esc(sub)}</div>` : ""}${ticks === null ? "" : tickBars(ticks)}</article>`;
  }

  function renderOverview() {
    const info = roleInfo();
    const jobs = state.jobs;
    const count = (status) => jobs.filter((job) => job.status === status).length;
    const pending = count("pending_review");
    const drafts = count("draft");
    const approved = count("approved");
    const published = jobs.filter((job) => job.status === "published" && !deadlinePassed(job)).length;
    const reviewQueue = pending + drafts;
    const cvOpen = state.cvRequests.filter((row) => ["queued", "in_progress"].includes(row.status)).length;
    const paymentsPending = state.payments.filter((row) => row.status === "pending").length;
    const revenue = state.payments.filter((row) => PAID_STATUSES.includes(row.status)).reduce((sum, row) => sum + paymentKobo(row), 0);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const eventsWeek = state.events.filter((row) => new Date(row.created_at).getTime() >= weekAgo).length;
    const openReports = state.reports.filter((row) => (row.status || "open") === "open").length;
    const cards = [
      metricCard(state.errors.jobs ? "—" : published, "Published jobs", "Verified official routes", "live", published),
      metricCard(state.errors.jobs ? "—" : reviewQueue, "Review queue", `${pending} pending review • ${drafts} drafts`, reviewQueue ? "action" : "clear", reviewQueue)
    ];
    if (info.canCv) {
      cards.push(metricCard(state.errors.cvRequests ? "—" : cvOpen, "CV requests open", "Muse CV Studio private queue", cvOpen ? "queued" : "clear", cvOpen));
    } else {
      cards.push(metricCard(state.errors.jobs ? "—" : approved, "Approved, not published", "Ready for Owner or Admin to publish", approved ? "ready" : "clear", approved));
    }
    if (info.canPayments) {
      cards.push(metricCard(state.errors.payments ? "—" : fmtNaira(revenue), "Approved revenue", `${paymentsPending} payments pending`, "", paymentsPending));
    } else if (info.canAnalytics) {
      cards.push(metricCard(state.errors.events ? "—" : eventsWeek, "Events, last 7 days", "Page, job, apply and CV activity", "", eventsWeek));
    } else {
      cards.push(metricCard(state.errors.jobs ? "—" : approved, "Approved, not published", "Ready to go live", approved ? "ready" : "clear", approved));
    }
    $("#overviewMetrics").innerHTML = cards.join("");

    const errorEntries = Object.entries(state.errors);
    $("#overviewErrors").innerHTML = errorEntries.length
      ? `<div class="errorBox"><b>Some live data could not be loaded.</b><br>${errorEntries.map(([section, message]) => `${esc(section)}: ${esc(message)}`).join("<br>")} Check the schema and Row Level Security policies for your role.</div>`
      : "";

    const attention = jobs.filter((job) => ["pending_review", "approved"].includes(job.status)).slice(0, 8);
    $("#overviewJobs").innerHTML = state.errors.jobs
      ? `<p class="emptyState">Jobs could not be loaded: ${esc(state.errors.jobs)}</p>`
      : attention.length
        ? attention.map((job) => `
          <article class="recordCard">
            <h4>${esc(job.title)} ${needsArchive(job) ? `<span class="badge expired">Deadline passed · archive pending</span>` : badge(job.status)}</h4>
            <div class="recordMeta"><span>${esc(job.company)} • ${esc(job.location)}</span>
            <span>Deadline: ${esc(fmtDay(job.deadline))} • Added ${esc(fmtDate(job.created_at))}</span></div>
            <div class="recordActions"><button class="btn tiny ghost" type="button" data-goto-jobs="${esc(job.id)}">Review in Jobs tab</button></div>
          </article>`).join("")
        : `<p class="emptyState">Nothing is waiting for review. New Muse Poster drafts submitted for review will appear here.</p>`;

    $("#overviewAudit").innerHTML = !info.canAudit
      ? `<p class="emptyState">The audit log is visible to Owner and Admin only. Your own actions are still recorded.</p>`
      : state.errors.auditLogs
        ? `<p class="emptyState">Audit log could not be loaded: ${esc(state.errors.auditLogs)}</p>`
        : state.auditLogs.length
          ? state.auditLogs.slice(0, 3).map((row) => auditCard(row, true)).join("")
          : `<p class="emptyState">No audit events recorded yet.</p>`;

    const feature = $("#overviewFeature");
    if (feature) {
      const monthCounts = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setMonth(d.getMonth() - (6 - i));
        return jobs.filter((job) => { const c = new Date(job.created_at); return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth(); }).length;
      });
      const maxMonth = Math.max(1, ...monthCounts);
      const monthLabels = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (6 - i)); return d.toLocaleString("en-NG", { month: "short" })[0]; });
      feature.innerHTML = `<div class="cardHead"><h3>Employers & categories</h3><span aria-hidden="true">•••</span></div><div class="featureNum">${state.errors.employers ? "—" : state.employers.length}</div><p><b>${state.errors.employers ? "—" : state.employers.length} employers</b> across <b>${state.errors.categories ? "—" : state.categories.length} categories</b>. Medicine, law, tech, NGO, remote, relocation and every good job anywhere.</p><div class="featureBars" aria-hidden="true">${monthCounts.map((n, i) => `<i style="height:${Math.max(12, Math.round(n / maxMonth * 100))}%" data-m="${esc(monthLabels[i])}"></i>`).join("")}</div>`;
    }

    const donut = $("#overviewDonut");
    if (donut) {
      const total = Math.max(1, published + pending + drafts + approved);
      const p1 = published / total * 100, p2 = p1 + pending / total * 100, p3 = p2 + drafts / total * 100;
      donut.innerHTML = `<div class="panelHead"><div><p class="eyebrow">Jobs by status</p><h3>Publishing health</h3></div><span class="pill">Live state</span></div><div class="donutWrap"><div class="donut" style="background:conic-gradient(var(--navy) 0 ${p1}%,var(--emerald) ${p1}% ${p2}%,#93c5fd ${p2}% ${p3}%,#e2e8f0 ${p3}%)"><div class="donutInner"><span>${state.errors.jobs ? "—" : published}<small>published</small></span></div></div><div class="legend"><div><span><i class="dot" style="background:var(--navy)"></i>Published</span><b>${published}</b></div><div><span><i class="dot" style="background:var(--emerald)"></i>Pending review</span><b>${pending}</b></div><div><span><i class="dot" style="background:#93c5fd"></i>Drafts</span><b>${drafts}</b></div><div><span><i class="dot" style="background:#e2e8f0"></i>Approved, unpublished</span><b>${approved}</b></div></div></div>`;
    }

    const activity = $("#overviewActivity");
    if (activity) {
      const sources = [...jobs, ...(info.canCv ? state.cvRequests : []), ...(info.canAnalytics ? state.events : [])];
      const months = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (6 - i)); return d; });
      const counts = months.map((d) => sources.filter((row) => { const c = new Date(row.created_at); return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth(); }).length);
      const maxCount = Math.max(1, ...counts);
      activity.innerHTML = `<div class="panelHead"><div><p class="eyebrow">Activity by month</p><h3>Jobs, CV and apply activity</h3></div><span class="pill">Last 7 months</span></div><div class="monthBars" aria-hidden="true">${counts.map((n, i) => `<i class="${i === counts.length - 1 ? "hot" : ""}" style="height:${Math.max(10, Math.round(n / maxCount * 100))}%" data-m="${esc(months[i].toLocaleString("en-NG", { month: "short" }))}"></i>`).join("")}</div><p class="muted">Real Supabase records only: jobs added${info.canCv ? ", CV requests" : ""}${info.canAnalytics ? " and analytics events" : ""}. Empty months stay honestly empty.</p>`;
    }

    const credits = $("#overviewCredits");
    if (credits) {
      credits.innerHTML = info.canPayments
        ? `<p class="eyebrow">Revenue credits</p><div class="creditNum">${state.errors.payments ? "—" : esc(fmtNaira(revenue))}</div><p class="muted">Approved revenue. Featured ₦15,000, Urgent ₦25,000, Branding ₦50,000. ${paymentsPending} payment${paymentsPending === 1 ? "" : "s"} pending.</p><button class="btn accent small" type="button" data-goto-tab="payments">Record payment</button>`
        : `<p class="eyebrow">Revenue credits</p><div class="creditNum">—</div><p class="muted">Payments are visible to Owner and Admin. Featured ₦15,000, Urgent ₦25,000, Branding ₦50,000.</p>`;
    }

    const dark = $("#overviewDark");
    if (dark) {
      const vDaily = state.analyticsSummary?.daily || [];
      const vToday = vDaily.length ? (vDaily[vDaily.length-1].visitors ?? 0) : 0;
      const v7 = vDaily.slice(-7).reduce((a,d)=>a+(Number(d.visitors)||0),0);
      dark.innerHTML = info.canAnalytics
        ? `<p class="eyebrow darkEyebrow">Visitors today</p><div class="darkNum">${state.errors.analytics ? "—" : vToday}</div><p>${v7} visitors in the last 7 days. One click for daily visitors, page views, apply clicks and Google Search Console.</p><button class="btn accent small" type="button" data-goto-tab="analytics">View visitors</button>`
        : `<p class="eyebrow darkEyebrow">Open reports</p><div class="darkNum">${isOwnerAdmin() && !state.errors.reports ? openReports : "—"}</div><p>Scam and listing reports needing Owner or Admin review.</p><span class="pill green">Trust queue</span>`;
    }
  }

  const stripUuids = (value) => String(value ?? "")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "")
    .replace(/\s+•\s*(?=•|$)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const auditLabel = (value) => stripUuids(String(value || "").replaceAll("_", " ")).replace(/\bcv\b/gi, "CV");

  function auditCard(row, compact = false) {
    const actor = row.actor_email || "System";
    const role = row.actor_role ? ` • ${auditLabel(row.actor_role)}` : "";
    const entity = row.entity_type ? auditLabel(row.entity_type) : "";
    const detail = stripUuids(row.detail);
    return `
      <article class="recordCard auditRecord${compact ? " auditRecordCompact" : ""}">
        <h4>${esc(auditLabel(row.action || "action"))}</h4>
        <div class="recordMeta">
          <span>${esc(fmtDate(row.created_at))} • ${esc(actor)}${esc(role)}</span>
          ${entity ? `<span class="auditEntity">${esc(entity)}</span>` : ""}
          ${detail ? `<span>${esc(detail)}</span>` : ""}
        </div>
      </article>`;
  }

  /* ---------- jobs ---------- */

  function canEditJob(job) {
    if (isOwnerAdmin()) return true;
    if (profile.role === "editor") return ["draft", "pending_review"].includes(job.status);
    if (profile.role === "muse_poster") {
      return job.created_by === profile.id && ["draft", "pending_review"].includes(job.status);
    }
    return false;
  }

  function jobActions(job) {
    const info = roleInfo();
    const actions = [];
    if (canEditJob(job)) actions.push(`<button class="btn tiny ghost" type="button" data-job-action="edit" data-id="${esc(job.id)}">Edit</button>`);
    if (profile.role === "muse_poster" && job.created_by === profile.id && job.status === "draft") {
      actions.push(`<button class="btn tiny accent" type="button" data-job-action="submit" data-id="${esc(job.id)}">Submit for review</button>`);
    }
    if (info.canApprove && ["pending_review", "draft"].includes(job.status)) {
      actions.push(`<button class="btn tiny ghost" type="button" data-job-action="approve" data-id="${esc(job.id)}">Approve</button>`);
    }
    if (info.canPublish && job.status !== "published" && !deadlinePassed(job)) {
      actions.push(`<button class="btn tiny accent" type="button" data-job-action="publish" data-id="${esc(job.id)}">Publish</button>`);
    }
    if (info.canReject && !["rejected", "expired"].includes(job.status) && (isOwnerAdmin() || ["draft", "pending_review"].includes(job.status))) {
      actions.push(`<button class="btn tiny danger" type="button" data-job-action="reject" data-id="${esc(job.id)}">Reject</button>`);
    }
    if (info.canExpire && job.status === "published") {
      actions.push(`<button class="btn tiny ghost" type="button" data-job-action="expire" data-id="${esc(job.id)}">Archive</button>`);
    }
    if (info.canDeleteAnyJob || (profile.role === "muse_poster" && job.created_by === profile.id && job.status === "draft")) {
      actions.push(`<button class="btn tiny danger" type="button" data-job-action="delete" data-id="${esc(job.id)}">Delete</button>`);
    }
    const apply = safeUrl(job.apply_url);
    const source = safeUrl(job.source_url);
    if (apply) actions.push(`<a class="btn tiny ghost" href="${esc(apply)}" target="_blank" rel="noopener noreferrer">Apply route</a>`);
    if (source && source !== apply) actions.push(`<a class="btn tiny ghost" href="${esc(source)}" target="_blank" rel="noopener noreferrer">Source</a>`);
    return actions.join("");
  }

  function renderJobs() {
    const list = $("#jobsList");
    if (state.errors.jobs) {
      list.innerHTML = `<p class="emptyState">Jobs could not be loaded: ${esc(state.errors.jobs)}<br>Confirm the jobs table and staff Row Level Security policies exist, then refresh.</p>`;
      return;
    }
    const query = $("#jobSearch").value.trim().toLowerCase();
    const status = $("#jobStatusFilter").value;
    const categoryId = $("#jobCategoryFilter").value;
    const archiveButton = $("#archiveExpiredBtn");
    if (archiveButton) {
      const due = state.jobs.filter(needsArchive).length;
      archiveButton.textContent = due ? `Archive expired (${due})` : "Archive expired";
      archiveButton.classList.toggle("hidden", !roleInfo().canExpire || !due);
    }
    const visible = state.jobs.filter((job) => {
      if (status === "expired" ? !(job.status === "expired" || needsArchive(job)) : status && job.status !== status) return false;
      if (categoryId && job.category_id !== categoryId) return false;
      if (query && !`${job.title} ${job.company} ${job.location}`.toLowerCase().includes(query)) return false;
      return true;
    });
    if (!visible.length) {
      list.innerHTML = `<p class="emptyState">${state.jobs.length ? "No jobs match these filters." : "No jobs in the database yet. Use New job to create the first verified draft."}</p>`;
      return;
    }
    list.innerHTML = visible.map((job) => `
      <article class="recordCard">
        <h4>${esc(job.title)} ${needsArchive(job) ? `<span class="badge expired">Deadline passed · archive pending</span>` : badge(job.status)}
          ${job.featured ? `<span class="badge flag">Featured</span>` : ""}
          ${job.urgent ? `<span class="badge flag">Urgent</span>` : ""}
          ${job.verified_employer ? `<span class="badge published">Verified employer</span>` : ""}</h4>
        <div class="recordMeta">
          <span><b>${esc(job.company)}</b> • ${esc(job.location)}${categoryName(job.category_id) ? ` • ${esc(categoryName(job.category_id))}` : ""}</span>
          <span>${esc([jobType(job), job.work_mode, job.salary_display || job.salary_text || (job.salary_min ? `From ₦${Number(job.salary_min).toLocaleString("en-NG")}` : "Salary not stated")].filter(Boolean).join(" • "))}</span>
          <span>Posted: ${esc(fmtDay(job.posted_at))} • Deadline: ${esc(fmtDay(job.deadline))}${job.licence_gate ? ` • Licence: ${esc(job.licence_gate)}` : ""}</span>
          <span>Added ${esc(fmtDate(job.created_at))}${job.created_by === profile.id ? " • by you" : ""}</span>
        </div>
        ${job.summary ? `<p>${esc(job.summary)}</p>` : ""}
        <div class="recordActions">${jobActions(job)}</div>
      </article>`).join("");
  }

  function allowedJobStatuses(existing) {
    if (isOwnerAdmin()) return Object.keys(JOB_STATUS_LABELS);
    // Muse Poster and Editor may only move work between draft and pending
    // review (Editor may also reject). Publishing is Owner/Admin only, and
    // the database policies must enforce the same rule.
    const base = ["draft", "pending_review"];
    if (profile.role === "editor") base.push("rejected");
    if (existing?.status && !base.includes(existing.status)) base.push(existing.status);
    return base;
  }


  const receiptHost = (value) => { try { return new URL(String(value || "")).hostname.replace(/^www\./, "").toLowerCase(); } catch (e) { return ""; } };
  const receiptRoot = (host) => {
    const parts = String(host || "").split(".").filter(Boolean);
    if (parts.length <= 2) return parts.join(".");
    return parts[parts.length - 1].length === 2 && ["co", "com", "org", "net", "gov", "ac", "edu"].includes(parts[parts.length - 2])
      ? parts.slice(-3).join(".") : parts.slice(-2).join(".");
  };
  const receiptSameDomain = (a, b) => Boolean(a && b && receiptRoot(a) === receiptRoot(b));
  function receiptDomainState(sourceUrl, employer) {
    const sourceHost = receiptHost(sourceUrl);
    const official = [...new Set([employer?.website, employer?.careers_url].map(receiptHost).filter(Boolean))];
    if (!official.length) return { state: "no_official", sourceHost, officialHost: "" };
    const match = official.find((host) => receiptSameDomain(sourceHost, host));
    return match ? { state: "match", sourceHost, officialHost: match }
      : { state: "mismatch", sourceHost, officialHost: official[0] };
  }
  function inferReceiptSourceType(sourceUrl, employer) {
    const host = receiptHost(sourceUrl);
    if (!host) return "";
    if (/(^|\.)gov(\.ng)?$|(^|\.)mil\.ng$/.test(host)) return "government_portal";
    const boards = ["myjobmag.com", "hotnigerianjobs.com", "jobzilla.ng", "linkedin.com", "indeed.com", "glassdoor.com", "jobberman.com", "careers24.com", "ngcareers.com", "findajobinafrica.com", "reliefweb.int", "unjobs.org", "devex.com", "idealist.org", "hembarecruiter.com", "myngojobs.com", "entrylevel.ng"];
    if (boards.some((item) => receiptSameDomain(host, item))) return "job_board";
    const ats = ["workable.com", "greenhouse.io", "lever.co", "ashbyhq.com", "smartrecruiters.com", "bamboohr.com", "zohorecruit.com", "recruitee.com", "breezy.hr", "workdayjobs.com", "avature.net", "flair.hr", "applytojob.com", "simplicant.com", "pageuppeople.com", "icims.com", "jobvite.com", "teamtailor.com"];
    if (ats.some((item) => receiptSameDomain(host, item))) return "employer_careers";
    if (receiptDomainState(sourceUrl, employer).state === "match") {
      let path = ""; try { path = new URL(sourceUrl).pathname.toLowerCase(); } catch (e) {}
      return /career|vacanc|recruit|jobs?(\/|$)/.test(path) ? "employer_careers" : "employer_website";
    }
    return "";
  }
  function inferReceiptFeePosition(job) {
    if (["none_requested", "not_checked", "requested_held"].includes(job?.fee_position)) return job.fee_position;
    const note = String(job?.verification_note || "").toLowerCase();
    return /no fee[^.]{0,80}(bvn|otp)|(fee|bvn|otp)[^.]{0,80}none requested|never pay/.test(note) ? "none_requested" : "not_checked";
  }
  function updateReceiptDomainMatch() {
    const employer = state.employers.find((row) => row.id === $("#jf_employer")?.value);
    const sourceUrl = $("#jf_source_url")?.value || $("#jf_apply_url")?.value || "";
    const domain = receiptDomainState(sourceUrl, employer);
    const input = $("#jf_domain_match");
    if (input) input.value = domain.state === "match"
      ? `Matches official website (${domain.officialHost})`
      : domain.state === "mismatch"
        ? `Mismatch: source ${domain.sourceHost || "not recorded"}, official ${domain.officialHost}. Reason required.`
        : "No official employer website recorded yet";
    const sourceType = $("#jf_source_type");
    if (sourceType && !sourceType.value) sourceType.value = inferReceiptSourceType(sourceUrl, employer);
    return domain;
  }

  function openJobForm(job = null) {
    $("#jobFormWrap").classList.remove("hidden");
    $("#jobFormTitle").textContent = job ? `Edit: ${job.title}` : "New job";
    setMessage("#jobFormMessage", "");
    const set = (id, value) => { $(id).value = value ?? ""; };
    set("#jf_id", job?.id || "");
    set("#jf_title", job?.title);
    set("#jf_company", job?.company);
    set("#jf_location", job?.location);
    set("#jf_category", job?.category_id || "");
    set("#jf_employer", job?.employer_id || "");
    set("#jf_type", jobType(job || {}));
    set("#jf_work_mode", job?.work_mode);
    set("#jf_salary_min", job?.salary_min);
    set("#jf_salary_max", job?.salary_max);
    set("#jf_salary_text", job?.salary_display || job?.salary_text);
    set("#jf_experience", job?.experience);
    set("#jf_experience_level", job?.experience_level || (window.WN_LEVEL && job ? window.WN_LEVEL.classify(job) : ""));
    set("#jf_education", job?.education);
    set("#jf_licence_gate", job?.licence_gate);
    set("#jf_posted_at", job?.posted_at ? String(job.posted_at).slice(0, 10) : new Date().toISOString().slice(0, 10));
    set("#jf_deadline", job?.deadline ? String(job.deadline).slice(0, 10) : "");
    set("#jf_verified_date", job?.verified_at ? String(job.verified_at).slice(0, 10) : "");
    set("#jf_summary", job?.summary);
    set("#jf_description", job?.description);
    set("#jf_responsibilities", linesToText(job?.responsibilities));
    set("#jf_requirements", linesToText(job?.requirements));
    set("#jf_qualifications", linesToText(job?.qualifications));
    set("#jf_benefits", linesToText(job?.benefits));
    set("#jf_apply_route_type", job?.apply_route_type);
    set("#jf_apply_email", job?.apply_email);
    set("#jf_apply_subject", job?.apply_subject);
    set("#jf_apply_url", job?.apply_url);
    set("#jf_found_on_url", job?.found_on_url);
    set("#jf_content_basis", job?.content_basis);
    set("#jf_experience_min_years", job?.experience_min_years);
    set("#jf_experience_max_years", job?.experience_max_years);
    set("#jf_source_url", job?.source_url);
    const linkedEmployer = state.employers.find((row) => row.id === job?.employer_id);
    set("#jf_source_type", job?.source_type || inferReceiptSourceType(job?.source_url || job?.apply_url, linkedEmployer));
    set("#jf_fee_position", inferReceiptFeePosition(job || {}));
    set("#jf_domain_mismatch_reason", job?.domain_mismatch_reason);
    set("#jf_verification_note", job?.verification_note);
    updateReceiptDomainMatch();
    $("#jf_featured").checked = Boolean(job?.featured);
    $("#jf_urgent").checked = Boolean(job?.urgent);
    $("#jf_verified_employer").checked = Boolean(job?.verified_employer);
    $("#jf_employer_website_confirmed").checked = Boolean(job?.employer_website_confirmed);
    $("#jf_identity_confirmed").checked = Boolean(job?.identity_confirmed);
    const statusSelect = $("#jf_status");
    const allowed = allowedJobStatuses(job);
    [...statusSelect.options].forEach((option) => { option.disabled = !allowed.includes(option.value); });
    statusSelect.value = allowed.includes(job?.status) ? job.status : "draft";
    $("#submitJobBtn").classList.toggle("hidden", isOwnerAdmin());
    $("#jobFormWrap").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#jf_title").focus();
  }

  function readJobForm(statusOverride) {
    const value = (id) => $(id).value.trim();
    const numberOrNull = (id) => {
      const raw = value(id);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
    };
    const payload = {
      title: value("#jf_title"),
      company: value("#jf_company"),
      location: value("#jf_location"),
      category_id: value("#jf_category") || null,
      employer_id: value("#jf_employer") || null,
      work_type: value("#jf_type") || null,
      work_mode: value("#jf_work_mode") || null,
      salary_min: numberOrNull("#jf_salary_min"),
      salary_max: numberOrNull("#jf_salary_max"),
      salary_display: value("#jf_salary_text") || "Salary not stated",
      salary_currency: numberOrNull("#jf_salary_min") ? "NGN" : null,
      salary_period: numberOrNull("#jf_salary_min") ? "month" : null,
      summary: value("#jf_summary") || null,
      description: value("#jf_description"),
      responsibilities: value("#jf_responsibilities").split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
      requirements: value("#jf_requirements").split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
      qualifications: value("#jf_qualifications").split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
      benefits: value("#jf_benefits").split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
      licence_gate: value("#jf_licence_gate") || null,
      experience: value("#jf_experience") || null,
      experience_level: value("#jf_experience_level") || null,
      education: value("#jf_education") || null,
      apply_route_type: value("#jf_apply_route_type") || null,
      apply_email: value("#jf_apply_email") || null,
      apply_subject: value("#jf_apply_subject") || null,
      apply_url: value("#jf_apply_url") || (value("#jf_apply_email") ? "mailto:" + value("#jf_apply_email") : ""),
      found_on_url: value("#jf_found_on_url") || null,
      content_basis: value("#jf_content_basis") || null,
      experience_min_years: numberOrNull("#jf_experience_min_years"),
      experience_max_years: numberOrNull("#jf_experience_max_years"),
      employer_website_confirmed: $("#jf_employer_website_confirmed").checked,
      identity_confirmed: $("#jf_identity_confirmed").checked,
      source_url: value("#jf_source_url") || null,
      source_type: value("#jf_source_type") || null,
      domain_mismatch_reason: value("#jf_domain_mismatch_reason") || null,
      fee_position: value("#jf_fee_position") || null,
      verification_note: value("#jf_verification_note") || null,
      posted_at: value("#jf_posted_at") || null,
      deadline: value("#jf_deadline") || null,
      verified_at: value("#jf_verified_date") || null,
      featured: isOwnerAdmin() ? $("#jf_featured").checked : false,
      urgent: isOwnerAdmin() ? $("#jf_urgent").checked : false,
      verified_employer: isOwnerAdmin() ? $("#jf_verified_employer").checked : false,
      status: statusOverride || $("#jf_status").value
    };
    if (!payload.title || !payload.company || !payload.location || !payload.category_id) throw new Error("Title, company, location and category are required.");
    if (!["entry", "experienced-junior", "mid", "senior"].includes(payload.experience_level)) throw new Error("Choose an experience level: Entry, Experienced junior, Mid level or Senior.");
    if (!payload.description) throw new Error("Description is required. Paste the real role description from the official listing.");
    if (["pending_review", "approved", "published"].includes(payload.status)) {
      const missing = [];
      if (["approved", "published"].includes(payload.status)) {
        if (!payload.employer_id) missing.push("an employer record (create it in the Employers tab, then link it here)");
        if (!payload.verified_at) missing.push("the source checked date");
        if (!payload.verification_note) missing.push("a verification note saying what was actually checked");
        if (!payload.source_type) missing.push("the source type for the verification receipt");
        if (!payload.fee_position) missing.push("the fee, BVN and OTP position");
        if (!payload.apply_route_type) missing.push("the apply route type (employer email, employer site, official portal or third-party listing)");
        if (payload.apply_route_type === "employer_email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.apply_email || "")) missing.push("a valid direct employer apply email");
        if (payload.apply_route_type === "third_party_listing") {
          const buriedEmail = (payload.description.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).find((e) => !/worknaija|adeyemildpp|example\./i.test(e));
          if (buriedEmail) throw new Error(`Direct employer email ${buriedEmail} is in the description. Promote it: set Apply route type to Employer email and put it in Apply email, keeping the board link as Found on URL. Do not send applicants to a third-party board when the employer route is known.`);
        }
        if (payload.apply_route_type === "employer_site" && /myjobmag\.com|hotnigerianjobs\.com|jobzilla\.ng|linkedin\.com|hembarecruiter\.com|myngojobs\.com|entrylevel\.ng/i.test(payload.apply_url || "")) {
          throw new Error("Apply URL is a third-party board, so it cannot be labelled Employer site. Use Employer email if a direct email exists, otherwise Third-party listing.");
        }
        if (payload.fee_position === "requested_held") {
          throw new Error("This listing is held because a fee, BVN, OTP or bank detail request was recorded. It cannot be approved or published as normal.");
        }
        const linkedEmployer = state.employers.find((row) => row.id === payload.employer_id);
        const domain = receiptDomainState(payload.source_url || payload.apply_url, linkedEmployer);
        if (domain.state === "mismatch" && !payload.domain_mismatch_reason) {
          missing.push("a written reason for the source domain mismatch");
        }
        if (linkedEmployer && ["recheck", "scam_warning"].includes(linkedEmployer.profile_status)) {
          throw new Error("This employer is under recheck or scam warning. Resolve that in the Employers tab before approving or publishing its jobs.");
        }
      }
      if (payload.description.length < 120) missing.push("a full role description");
      if (payload.responsibilities.length < 3) missing.push("at least 3 key responsibilities");
      if (payload.requirements.length < 3) missing.push("at least 3 requirements");
      if (payload.qualifications.length < 1) missing.push("qualifications");
      if (payload.benefits.length < 1) missing.push("benefits, or an explicit note that the employer did not state benefits");
      if (!payload.summary) missing.push("a summary");
      if (!payload.source_url) missing.push("the official source URL");
      if (missing.length) throw new Error("Complete the listing before review or publishing. Missing: " + missing.join(", ") + ". Do not use placeholder text such as See the official employer advert.");
      const placeholder = /see (the )?(full job description|official employer advert)/i;
      if ([payload.description, ...payload.responsibilities, ...payload.requirements, ...payload.qualifications, ...payload.benefits].some((x) => placeholder.test(x))) {
        throw new Error("Remove placeholder text and enter the actual responsibilities, requirements, qualifications and benefits from the official advert.");
      }
    }
    if (!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(payload.apply_url) && !safeUrl(payload.apply_url)) throw new Error("Apply URL must be a valid http or https link, or use the Apply email field.");
    if (payload.source_url && !safeUrl(payload.source_url)) throw new Error("Source URL must be a valid http or https link.");
    if (payload.salary_min != null && payload.salary_max != null && payload.salary_max < payload.salary_min) {
      throw new Error("Salary maximum cannot be lower than salary minimum.");
    }
    if (payload.status === "published" && deadlinePassed(payload)) {
      throw new Error("That deadline has passed in Nigeria time. Update the deadline from the official listing or save it as Expired; expired jobs cannot be published.");
    }
    if (!allowedJobStatuses(state.jobs.find((job) => job.id === $("#jf_id").value)).includes(payload.status)) {
      throw new Error("Your role cannot set that status. Muse Poster and Editor submit for review; Owner or Admin approves and publishes.");
    }
    return payload;
  }

  async function saveJob(statusOverride) {
    const id = $("#jf_id").value;
    const existing = state.jobs.find((job) => job.id === id);
    if (existing && !canEditJob(existing)) throw new Error("Your role cannot edit this listing in its current status.");
    const payload = readJobForm(statusOverride);
    if (isOwnerAdmin() && ["approved", "published"].includes(payload.status)) payload.approved_by = profile.id;
    let saved;
    const writeJob = async (body) => id
      ? writeRow("jobs", "PATCH", `?id=eq.${encodeURIComponent(id)}`, body)
      : writeRow("jobs", "POST", "", body);
    try {
    if (id) {
      saved = await writeJob(payload);
      await audit(payload.status === "pending_review" && existing?.status === "draft" ? "job_submitted" : "job_updated",
        "job", id, `${payload.title} at ${payload.company} (${payload.status})`);
    } else {
      payload.created_by = profile.id;
      payload.slug = `${payload.title} ${payload.company}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 180) + "-" + Math.random().toString(36).slice(2, 8);
      payload.submission_source = profile.role === "muse_poster" ? "muse_poster" : profile.role === "editor" ? "editor" : "owner_admin";
      saved = await writeRow("jobs", "POST", "", payload);
      await audit(payload.status === "pending_review" ? "job_submitted" : "job_created",
        "job", saved?.id || "", `${payload.title} at ${payload.company} (${payload.status})`);
    }
    } catch (error) {
      if (!/apply_route_type|apply_email|apply_subject|found_on_url|content_basis|experience_min_years|experience_max_years|employer_website_confirmed|identity_confirmed|experience_level|column|constraint/i.test(error.message || "")) throw error;
      const legacy = { ...payload };
      ["apply_route_type","apply_email","apply_subject","found_on_url","content_basis","experience_min_years","experience_max_years","employer_website_confirmed","identity_confirmed"].forEach((k) => delete legacy[k]);
      if (legacy.experience_level === "experienced-junior") legacy.experience_level = "entry";
      saved = await writeJob(legacy);
      payload.experience_level = legacy.experience_level;
      setMessage("#jobsMessage", "Saved with legacy fields. Run supabase/014_trust_apply_route.sql once in Supabase so route fields and Experienced junior store directly.", "error");
    }
    // Never claim success unless the database returned the exact level the
    // Admin selected. A missing column, trigger or policy must surface here
    // rather than silently reverting to the public classifier fallback.
    if (!saved || saved.experience_level !== payload.experience_level) {
      throw new Error(`Experience level was not stored: Admin selected "${payload.experience_level}" but the database returned "${saved?.experience_level || "blank"}". Run supabase/010_experience_level.sql once in Supabase, refresh Admin, then save this job again.`);
    }
    $("#jobFormWrap").classList.add("hidden");
    await loadAll();
    setMessage("#jobsMessage", `Saved "${payload.title}" as ${JOB_STATUS_LABELS[payload.status] || payload.status}.`, "success");
    return saved;
  }

  async function jobAction(action, id) {
    const job = state.jobs.find((row) => row.id === id);
    if (!job) return;
    const info = roleInfo();
    if (action === "edit") { openJobForm(job); return; }
    const transitions = {
      submit: { status: "pending_review", allowed: profile.role === "muse_poster" && job.created_by === profile.id && job.status === "draft", audit: "job_submitted" },
      approve: { status: "approved", allowed: info.canApprove, audit: "job_approved" },
      publish: { status: "published", allowed: info.canPublish && !deadlinePassed(job), audit: "job_published" },
      reject: { status: "rejected", allowed: info.canReject && (isOwnerAdmin() || ["draft", "pending_review"].includes(job.status)), audit: "job_rejected" },
      expire: { status: "expired", allowed: info.canExpire, audit: "job_expired" }
    };
    try {
      if (action === "delete") {
        const allowed = info.canDeleteAnyJob || (profile.role === "muse_poster" && job.created_by === profile.id && job.status === "draft");
        if (!allowed) throw new Error("Your role cannot delete this listing.");
        const ok = await confirmAction({
          danger: true, kicker: "Permanent delete", title: "Delete this job?",
          detailTitle: job.title,
          detailLines: [job.company, job.location].filter(Boolean),
          meta: [
            { label: JOB_STATUS_LABELS[job.status] || job.status, tone: job.status === "expired" ? "danger" : "warn" },
            { label: `Deadline ${fmtDay(job.deadline)}`, tone: "plain" }
          ],
          warning: "This removes the job record permanently. It cannot be undone.",
          hint: "Check the title, company and deadline before you delete.",
          confirmLabel: "Delete permanently", busyLabel: "Deleting…",
          onConfirm: async () => {
            await restRequest(`jobs?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
            await audit("job_deleted", "job", id, `${job.title} at ${job.company}`);
          }
        });
        if (!ok) return;
      } else {
        const transition = transitions[action];
        if (!transition?.allowed) throw new Error("Your role cannot perform that action on this listing.");
        if (["approve", "publish"].includes(action)) {
          const list = (v) => Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
          if (!["entry", "experienced-junior", "mid", "senior"].includes(job.experience_level)) {
            throw new Error("Choose an experience level first. Edit this listing and set Entry, Experienced junior, Mid level or Senior before approving or publishing.");
          }
          if (!job.employer_id || !job.source_url || !job.verified_at || !job.verification_note || !job.source_type || !job.fee_position) {
            throw new Error("Publish gate: link an employer record and add source type, official source URL, checked date, verification note and fee position before approving or publishing. Edit this listing first.");
          }
          if (job.fee_position === "requested_held") {
            throw new Error("This listing is held because a fee, BVN, OTP or bank detail request was recorded. It cannot be approved or published as normal.");
          }
          const linkedEmployer = state.employers.find((row) => row.id === job.employer_id);
          const domain = receiptDomainState(job.source_url || job.apply_url, linkedEmployer);
          if (domain.state === "mismatch" && !job.domain_mismatch_reason) {
            throw new Error("Publish gate: add a written reason for the source domain mismatch before approving or publishing. Edit this listing first.");
          }
          if (linkedEmployer && ["recheck", "scam_warning"].includes(linkedEmployer.profile_status)) {
            throw new Error("This employer is under recheck or scam warning. Resolve that in the Employers tab first.");
          }
          if (!job.description || list(job.responsibilities).length < 3 || list(job.requirements).length < 3 || list(job.qualifications).length < 1 || list(job.benefits).length < 1) {
            throw new Error("This listing is incomplete. Edit it and add the full description, responsibilities, requirements, qualifications and benefits from the official advert before approving or publishing.");
          }
        }
        const payload = { status: transition.status };
        if (["approve", "publish"].includes(action)) payload.approved_by = profile.id;
        await writeRow("jobs", "PATCH", `?id=eq.${encodeURIComponent(id)}`, payload);
        await audit(transition.audit, "job", id, `${job.title} at ${job.company}`);
      }
      await loadAll();
      setMessage("#jobsMessage", `Done: ${action} applied to "${job.title}".`, "success");
    } catch (error) {
      setMessage("#jobsMessage", error.message, "error");
    }
  }


  /* ---------- employers ---------- */

  const employerSlugify = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 160);
  const EMPLOYER_STATUS_LABELS = { active: "Active", recheck: "Under recheck", scam_warning: "Scam warning" };

  function renderEmployers() {
    const list = $("#employersList");
    if (!list) return;
    if (state.errors.employers) {
      list.innerHTML = `<p class="emptyState">Employers could not be loaded: ${esc(state.errors.employers)}</p>`;
      return;
    }
    const query = ($("#employerSearch")?.value || "").trim().toLowerCase();
    const visible = state.employers.filter((row) => !query || `${row.name} ${row.slug}`.toLowerCase().includes(query));
    if (!visible.length) {
      list.innerHTML = `<p class="emptyState">${state.employers.length ? "No employers match this search." : "No employer records yet. Use New employer, then link each job to its record before publishing."}</p>`;
      return;
    }
    list.innerHTML = visible.map((row) => {
      const linked = state.jobs.filter((job) => job.employer_id === row.id);
      const open = linked.filter((job) => job.status === "published" && !deadlinePassed(job)).length;
      const status = row.profile_status || "active";
      return `
      <article class="recordCard">
        <h4>${esc(row.name)} <span class="badge ${status === "active" ? "published" : "expired"}">${esc(EMPLOYER_STATUS_LABELS[status] || status)}</span>
          ${row.verification_status === "verified" ? `<span class="badge published">Verified</span>` : ""}</h4>
        <div class="recordMeta">
          <span>/employers/${esc(row.slug)}${row.sector ? ` • ${esc(row.sector)}` : ""}${row.location ? ` • ${esc(row.location)}` : ""}</span>
          <span>${open} open job${open === 1 ? "" : "s"} • ${linked.length} linked listing${linked.length === 1 ? "" : "s"}${row.website ? ` • ${esc(row.website)}` : ""}</span>
        </div>
        ${row.warning_note && status !== "active" ? `<p>${esc(row.warning_note)}</p>` : ""}
        <div class="recordActions">
          ${isOwnerAdmin() ? `<button class="btn tiny ghost" type="button" data-employer-action="edit" data-id="${esc(row.id)}">Edit</button>` : ""}
          <a class="btn tiny ghost" href="/employers/${encodeURIComponent(row.slug)}" target="_blank" rel="noopener">View profile</a>
        </div>
      </article>`;
    }).join("");
  }

  function openEmployerForm(row = null) {
    $("#employerFormWrap").classList.remove("hidden");
    $("#employerFormTitle").textContent = row ? `Edit: ${row.name}` : "New employer";
    setMessage("#employerFormMessage", "");
    const set = (id, value) => { $(id).value = value ?? ""; };
    set("#ef_id", row?.id || "");
    set("#ef_name", row?.name);
    set("#ef_slug", row?.slug);
    set("#ef_sector", row?.sector);
    set("#ef_location", row?.location);
    set("#ef_website", row?.website);
    set("#ef_careers_url", row?.careers_url);
    set("#ef_profile_status", row?.profile_status || "active");
    set("#ef_verification_status", row?.verification_status || "pending");
    set("#ef_verification_note", row?.verification_note);
    set("#ef_warning_note", row?.warning_note);
    set("#ef_description", row?.description);
    $("#employerFormWrap").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#ef_name").focus();
  }

  async function saveEmployer() {
    if (!isOwnerAdmin()) throw new Error("Only Owner or Admin can create or edit employer records.");
    const value = (id) => $(id).value.trim();
    const name = value("#ef_name");
    const slug = employerSlugify(value("#ef_slug") || name);
    if (name.length < 2) throw new Error("Employer name is required, exactly as on the official site.");
    if (!slug) throw new Error("Slug could not be made from the name. Add a slug manually.");
    const website = value("#ef_website") || null;
    const careersUrl = value("#ef_careers_url") || null;
    if (website && !safeUrl(website).startsWith("https://")) throw new Error("Official website must start with https://");
    if (careersUrl && !safeUrl(careersUrl).startsWith("https://")) throw new Error("Careers URL must start with https://");
    const profileStatus = value("#ef_profile_status") || "active";
    if (profileStatus !== "active" && !value("#ef_warning_note")) {
      throw new Error("Add a warning note. It is shown publicly while the employer is under recheck or scam warning.");
    }
    const payload = {
      name, slug,
      sector: value("#ef_sector") || null,
      location: value("#ef_location") || null,
      website, careers_url: careersUrl,
      profile_status: profileStatus,
      verification_status: value("#ef_verification_status") || "pending",
      verification_note: value("#ef_verification_note") || null,
      warning_note: value("#ef_warning_note") || null,
      description: value("#ef_description") || null
    };
    if (payload.verification_status === "verified") {
      payload.verified_at = new Date().toISOString();
      payload.verified_by = profile.id;
    }
    const id = value("#ef_id");
    let saved;
    try {
      saved = id
        ? await writeRow("employers", "PATCH", `?id=eq.${encodeURIComponent(id)}`, payload)
        : await writeRow("employers", "POST", "", payload);
    } catch (error) {
      if (/sector|careers_url|profile_status|warning_note|verification_note/.test(error.message || "")) {
        throw new Error("Employer profile columns are missing. Run supabase/012_employer_profiles.sql once in Supabase, refresh Admin, then save again. Nothing was reported as saved.");
      }
      throw error;
    }
    await audit(id ? "employer_updated" : "employer_created", "employer", saved?.id || id || slug, `${name} (${profileStatus})`, { slug });
    $("#employerFormWrap").classList.add("hidden");
    await loadAll();
    switchTab("employers");
    setMessage("#employersMessage", `Saved employer "${name}". Public profile: /employers/${slug}`, "success");
  }

  /* ---------- Labour News ---------- */

  const LABOUR_STATUS_LABELS = { draft: "Draft", pending_review: "Pending review", published: "Published", archived: "Archived" };
  const labourSlugify = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 160);
  const canEditLabour = (story) => isOwnerAdmin() || (story.created_by === profile.id && ["draft", "pending_review"].includes(story.status));

  function labourActions(story) {
    const actions = [];
    if (canEditLabour(story)) actions.push(`<button class="btn tiny ghost" type="button" data-labour-action="edit" data-id="${esc(story.id)}">Edit</button>`);
    if (story.status === "published") actions.push(`<a class="btn tiny ghost" href="/labour-news/${encodeURIComponent(story.slug)}" target="_blank" rel="noopener">View story</a>`);
    if (!isOwnerAdmin() && story.created_by === profile.id && story.status === "draft") {
      actions.push(`<button class="btn tiny accent" type="button" data-labour-action="submit" data-id="${esc(story.id)}">Submit for review</button>`);
    }
    if (isOwnerAdmin() && story.status !== "published") {
      actions.push(`<button class="btn tiny accent" type="button" data-labour-action="publish" data-id="${esc(story.id)}">Publish</button>`);
    }
    if (isOwnerAdmin() && story.status === "published") {
      actions.push(`<button class="btn tiny ghost" type="button" data-labour-action="archive" data-id="${esc(story.id)}">Archive</button>`);
    }
    if (isOwnerAdmin()) actions.push(`<button class="btn tiny danger" type="button" data-labour-action="delete" data-id="${esc(story.id)}">Delete</button>`);
    return actions.join("");
  }

  function renderLabour() {
    const list = $("#labourList");
    if (!list) return;
    if (state.errors.labourNews) {
      list.innerHTML = `<p class="emptyState">Labour News could not be loaded: ${esc(state.errors.labourNews)}<br>Run <code>supabase/009_labour_news.sql</code> once in Supabase, then refresh.</p>`;
      return;
    }
    const query = $("#labourSearch").value.trim().toLowerCase();
    const status = $("#labourStatusFilter").value;
    const visible = state.labourNews.filter((story) => {
      if (status && story.status !== status) return false;
      if (query && !`${story.title} ${story.category} ${story.slug}`.toLowerCase().includes(query)) return false;
      return true;
    });
    if (!visible.length) {
      list.innerHTML = `<p class="emptyState">${state.labourNews.length ? "No Labour News stories match these filters." : "No Labour News story yet. Use New story to write this week's story."}</p>`;
      return;
    }
    list.innerHTML = visible.map((story) => `
      <article class="recordCard">
        <h4>${esc(story.title)} <span class="badge ${esc(story.status)}">${esc(LABOUR_STATUS_LABELS[story.status] || story.status)}</span></h4>
        <div class="recordMeta">
          <span><b>${esc(story.category)}</b> • /labour-news/${esc(story.slug)}</span>
          <span>Published: ${esc(fmtDay(story.published_at))} • Updated ${esc(fmtDate(story.updated_at))}${story.created_by === profile.id ? " • by you" : ""}</span>
        </div>
        ${story.summary ? `<p>${esc(story.summary)}</p>` : ""}
        <div class="recordActions">${labourActions(story)}</div>
      </article>`).join("");
  }

  function openLabourForm(story = null) {
    $("#labourFormWrap").classList.remove("hidden");
    $("#labourFormTitle").textContent = story ? `Edit: ${story.title}` : "New Labour News story";
    setMessage("#labourFormMessage", "");
    const set = (id, value) => { $(id).value = value ?? ""; };
    set("#lf_id", story?.id || "");
    set("#lf_title", story?.title);
    set("#lf_slug", story?.slug);
    set("#lf_category", story?.category || "Nigeria");
    set("#lf_author", story?.author_name || "WorkNaija Daily");
    set("#lf_published_at", story?.published_at ? String(story.published_at).slice(0, 10) : new Date().toISOString().slice(0, 10));
    set("#lf_summary", story?.summary);
    set("#lf_hero", story?.hero_image_url);
    set("#lf_chart", (Array.isArray(story?.chart_data) ? story.chart_data : []).map((c) => `${c.label} | ${c.value} | ${c.display || c.value}`).join("\n"));
    set("#lf_caption", story?.graph_caption);
    set("#lf_body", story?.body || "## What happened\n\n## Why it matters for job seekers\n\n## What to do now\n- \n- \n## What is not decided yet\n");
    set("#lf_sources", (Array.isArray(story?.sources) ? story.sources : []).map((s) => `${s.label} | ${s.url}`).join("\n"));
    set("#lf_hashtags", (Array.isArray(story?.hashtags) ? story.hashtags : ["#LabourNews", "#NigeriaJobs"]).join(", "));
    const statusSelect = $("#lf_status");
    const allowed = isOwnerAdmin() ? Object.keys(LABOUR_STATUS_LABELS) : ["draft", "pending_review"];
    statusSelect.innerHTML = allowed.map((value) => `<option value="${value}">${LABOUR_STATUS_LABELS[value]}</option>`).join("");
    statusSelect.value = allowed.includes(story?.status) ? story.status : "draft";
    $("#publishLabourBtn").classList.toggle("hidden", !isOwnerAdmin());
    $("#labourFormWrap").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function readLabourForm(statusOverride) {
    const title = $("#lf_title").value.trim();
    const slug = labourSlugify($("#lf_slug").value.trim() || title);
    const summary = $("#lf_summary").value.trim();
    const body = $("#lf_body").value.trim();
    const hero = $("#lf_hero").value.trim();
    const chart = $("#lf_chart").value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const parts = line.split("|").map((part) => part.trim());
      return { label: parts[0] || "", value: Number(parts[1]), display: parts[2] || parts[1] || "" };
    }).filter((c) => c.label && Number.isFinite(c.value) && c.value >= 0);
    const sources = $("#lf_sources").value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const splitAt = line.lastIndexOf("|");
      return splitAt < 0 ? { label: "Source", url: line } : { label: line.slice(0, splitAt).trim() || "Source", url: line.slice(splitAt + 1).trim() };
    }).filter((s) => safeUrl(s.url).startsWith("https://"));
    const status = statusOverride || $("#lf_status").value;
    if (title.length < 8) throw new Error("Headline must be at least 8 characters.");
    if (!slug) throw new Error("Slug could not be made from the headline. Add a slug manually.");
    if (summary.length < 30) throw new Error("Summary must be at least 30 characters.");
    if (body.length < 200) throw new Error("Story body must be at least 200 characters. Use the four headings in the editor.");
    if (hero && !safeUrl(hero).startsWith("https://")) throw new Error("Hero image URL must start with https://");
    if (!isOwnerAdmin() && !["draft", "pending_review"].includes(status)) throw new Error("Muse Poster and Editor can draft or submit Labour News. Owner or Admin publishes.");
    if (status === "published") {
      if (!sources.length) throw new Error("Publishing needs at least one https source link.");
      if (chart.length < 2 && !hero) throw new Error("Publishing needs chart data with at least two bars, or a hero image.");
      if (chart.length && !$("#lf_caption").value.trim()) throw new Error("Chart needs a caption with source and period.");
    }
    const date = $("#lf_published_at").value;
    return {
      slug, title, category: $("#lf_category").value, summary, body,
      author_name: $("#lf_author").value.trim() || "WorkNaija Daily",
      hero_image_url: hero || null, chart_data: chart,
      graph_caption: $("#lf_caption").value.trim() || null,
      sources,
      hashtags: $("#lf_hashtags").value.split(",").map((h) => h.trim()).filter(Boolean).map((h) => h.startsWith("#") ? h : `#${h}`),
      status,
      published_at: status === "published" ? (date ? `${date}T09:00:00+01:00` : new Date().toISOString()) : (date ? `${date}T09:00:00+01:00` : null)
    };
  }

  async function saveLabour(statusOverride) {
    const id = $("#lf_id").value;
    const payload = readLabourForm(statusOverride);
    const saved = id
      ? await writeRow("labour_news", "PATCH", `?id=eq.${encodeURIComponent(id)}`, payload)
      : await writeRow("labour_news", "POST", "", payload);
    await audit(id ? "labour_news_updated" : "labour_news_created", "labour_news", saved?.id || id || payload.slug, payload.title, { slug: payload.slug, status: payload.status });
    $("#labourFormWrap").classList.add("hidden");
    await loadAll();
    switchTab("labour");
    setMessage("#labourMessage", `Saved "${payload.title}" as ${LABOUR_STATUS_LABELS[payload.status]}.${payload.status === "published" ? " It is now on the homepage carousel and /labour-news." : ""}`, "success");
  }

  async function labourAction(action, id) {
    const story = state.labourNews.find((row) => row.id === id);
    if (!story) return;
    try {
      if (action === "edit") { openLabourForm(story); return; }
      if (action === "delete") {
        const ok = await confirmAction({
          danger: true, kicker: "Permanent delete", title: "Delete this story?",
          detailTitle: story.title,
          detailLines: [story.slug ? `/${story.slug}` : ""],
          meta: [{ label: LABOUR_STATUS_LABELS[story.status] || story.status, tone: "warn" }],
          warning: "This removes the Labour News story permanently. It cannot be undone.",
          confirmLabel: "Delete permanently", busyLabel: "Deleting…",
          onConfirm: async () => {
            await restRequest(`labour_news?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
            await audit("labour_news_deleted", "labour_news", id, story.title, { slug: story.slug });
          }
        });
        if (!ok) return;
      } else {
        const status = { submit: "pending_review", publish: "published", archive: "archived" }[action];
        if (!status) return;
        if (action === "publish") {
          const chart = Array.isArray(story.chart_data) ? story.chart_data : [];
          const sources = Array.isArray(story.sources) ? story.sources : [];
          if (!sources.length) throw new Error("Add at least one source before publishing. Edit the story first.");
          if (chart.length < 2 && !story.hero_image_url) throw new Error("Add chart data or a hero image before publishing. Edit the story first.");
        }
        const payload = { status };
        if (action === "publish" && !story.published_at) payload.published_at = new Date().toISOString();
        await writeRow("labour_news", "PATCH", `?id=eq.${encodeURIComponent(id)}`, payload);
        await audit(`labour_news_${action}`, "labour_news", id, story.title, { slug: story.slug, status });
      }
      await loadAll();
      switchTab("labour");
      setMessage("#labourMessage", `Done: ${action} applied to "${story.title}".`, "success");
    } catch (error) {
      setMessage("#labourMessage", error.message, "error");
    }
  }

  /* ---------- CV queue ---------- */

  const cvStoragePath = (row) => row.cv_storage_path || row.storage_path || row.file_path || row.cv_path || "";
  const cvResultPath = (row) => row.delivered_storage_path || row.result_storage_path || "";

  function renderCv() {
    const list = $("#cvList");
    if (!roleInfo().canCv) {
      list.innerHTML = `<p class="emptyState">Private CV requests are visible to Owner, Admin and Editor only.</p>`;
      return;
    }
    if (state.errors.cvRequests) {
      list.innerHTML = `<p class="emptyState">CV requests could not be loaded: ${esc(state.errors.cvRequests)}</p>`;
      return;
    }
    const query = $("#cvSearch").value.trim().toLowerCase();
    const status = $("#cvStatusFilter").value;
    const visible = state.cvRequests.filter((row) => {
      if (status && row.status !== status) return false;
      const haystack = `${row.contact_name || ""} ${row.contact_email || ""} ${row.profession || ""} ${row.package_type || ""}`.toLowerCase();
      return !query || haystack.includes(query);
    });
    if (!visible.length) {
      list.innerHTML = `<p class="emptyState">${state.cvRequests.length ? "No CV requests match these filters." : "No CV requests yet. Submissions from Muse CV Studio will appear here."}</p>`;
      return;
    }
    const statusOptions = ["queued", "in_progress", "awaiting_info", "completed", "delete_requested", "cancelled", "deleted"];
    list.innerHTML = visible.map((row) => {
      const name = row.contact_name || row.contact_email || "CV customer";
      const notes = row.internal_notes ?? "";
      const pasted = row.cv_text || row.pasted_cv || row.cv_content || "";
      return `
      <article class="recordCard" data-cv-card="${esc(row.id)}">
        <h4>${esc(name)} ${badge(row.status)}</h4>
        <div class="recordMeta">
          <span>${esc([row.contact_email, row.contact_phone, row.profession, row.package_type].filter(Boolean).join(" • ") || "No contact details recorded")}</span>
          <span>Requested ${esc(fmtDate(row.created_at))}${row.delete_after ? ` • Delete after ${esc(fmtDay(row.delete_after))}` : ""}</span>
          <span>${cvStoragePath(row) ? "CV file in private storage" : "No CV file path recorded"}${cvResultPath(row) ? " • tailored result stored" : ""}</span>
        </div>
        ${row.job_description ? `<details class="recordDetails"><summary>Target job description</summary><div>${esc(row.job_description)}</div></details>` : ""}
        ${pasted ? `<details class="recordDetails"><summary>Pasted CV text</summary><div>${esc(pasted)}</div></details>` : ""}
        <div class="cvControls">
          <label>Status
            <select data-cv-status="${esc(row.id)}">
              ${statusOptions.map((option) => `<option value="${option}" ${row.status === option ? "selected" : ""}>${esc(option.replaceAll("_", " "))}</option>`).join("")}
              ${row.status && !statusOptions.includes(row.status) ? `<option value="${esc(row.status)}" selected>${esc(row.status.replaceAll("_", " "))}</option>` : ""}
            </select>
          </label>
          <label>Staff notes
            <textarea data-cv-notes="${esc(row.id)}" rows="3" placeholder="Progress, tailoring decisions, delivery notes">${esc(notes)}</textarea>
          </label>
        </div>
        <div class="recordActions">
          <button class="btn tiny" type="button" data-cv-action="save" data-id="${esc(row.id)}">Save status and notes</button>
          ${cvStoragePath(row) ? `<button class="btn tiny ghost" type="button" data-cv-action="download" data-id="${esc(row.id)}" data-kind="cv">Signed CV download</button>` : ""}
          ${cvResultPath(row) ? `<button class="btn tiny ghost" type="button" data-cv-action="download" data-id="${esc(row.id)}" data-kind="result">Signed result download</button>` : ""}
        </div>
      </article>`;
    }).join("");
  }

  async function signedDownload(bucket, path) {
    await ensureFreshToken();
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const response = await fetch(`${config.supabaseUrl}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${encodedPath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${session.accessToken}`
      },
      body: JSON.stringify({ expiresIn: 300 })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || data.error || "Could not create a signed download link. Check the private bucket and its storage policies.");
    const signed = data.signedURL || data.signedUrl || data.url || "";
    if (!signed) throw new Error("Storage returned no signed URL.");
    return signed.startsWith("http") ? signed : `${config.supabaseUrl}/storage/v1${signed.startsWith("/") ? "" : "/"}${signed}`;
  }

  async function cvAction(action, id, kind) {
    const row = state.cvRequests.find((item) => item.id === id);
    if (!row || !roleInfo().canCv) return;
    try {
      if (action === "save") {
        const status = document.querySelector(`[data-cv-status="${CSS.escape(id)}"]`).value;
        const notes = document.querySelector(`[data-cv-notes="${CSS.escape(id)}"]`).value.trim();
        await writeRow("cv_requests", "PATCH", `?id=eq.${encodeURIComponent(id)}`, {
          status, internal_notes: notes || null, assigned_to: profile.id,
          completed_at: status === "completed" ? new Date().toISOString() : row.completed_at || null
        });
        await audit("cv_updated", "cv_request", id, `Status set to ${status}`);
        await loadAll();
        setMessage("#cvMessage", "CV request updated and audit logged.", "success");
      }
      if (action === "download") {
        const path = kind === "result" ? cvResultPath(row) : cvStoragePath(row);
        const bucket = row.cv_bucket || row.storage_bucket || CV_BUCKET;
        if (!path) throw new Error("No storage path is recorded for this file.");
        if (/^https?:\/\//i.test(path)) throw new Error("This record stores a public URL instead of a private storage path. Fix the record so downloads stay signed and private.");
        const url = await signedDownload(bucket, path.replace(/^\/+/, ""));
        await audit("cv_download_signed", "cv_request", id, `Signed ${kind} download created (5 minutes)`);
        window.open(url, "_blank", "noopener,noreferrer");
        setMessage("#cvMessage", "Signed download opened in a new tab. It expires in 5 minutes.", "success");
      }
    } catch (error) {
      setMessage("#cvMessage", error.message, "error");
    }
  }

  /* ---------- payments ---------- */

  function renderPayments() {
    const list = $("#paymentsList");
    if (!roleInfo().canPayments) {
      list.innerHTML = `<p class="emptyState">Payments are visible to Owner and Admin only.</p>`;
      return;
    }
    if (state.errors.payments) {
      list.innerHTML = `<p class="emptyState">Payments could not be loaded: ${esc(state.errors.payments)}</p>`;
      return;
    }
    if (!state.payments.length) {
      list.innerHTML = `<p class="emptyState">No payment records yet. Record a confirmed manual payment above, or wait for provider webhooks to write rows.</p>`;
      return;
    }
    list.innerHTML = state.payments.map((row) => `
      <article class="recordCard">
        <h4>${esc(fmtNaira(paymentKobo(row)))} ${badge(row.status)}</h4>
        <div class="recordMeta">
          <span>${esc([row.payer_name || row.customer_name || row.name, row.payer_email || row.customer_email || row.email, row.purpose || row.package || row.description].filter(Boolean).join(" • ") || "No payer details recorded")}</span>
          <span>${esc(row.provider || "provider not recorded")} • Reference: ${esc(row.reference || "none")} • ${esc(fmtDate(row.created_at))}</span>
          ${row.metadata && row.metadata.paystack_status === "success" && row.status === "pending" ? `<span><b>Paystack test payment recorded — awaiting manual approval.</b> Approve only after checking the Paystack dashboard.</span>` : ""}
          ${row.job_id ? `<span>Linked job: ${esc(row.job_id)}</span>` : ""}
        </div>
        <div class="recordActions">
          ${row.status === "pending" ? `
            <button class="btn tiny accent" type="button" data-payment-action="approve" data-id="${esc(row.id)}">Approve</button>
            <button class="btn tiny danger" type="button" data-payment-action="reject" data-id="${esc(row.id)}">Reject</button>` : ""}
        </div>
      </article>`).join("");
  }

  async function paymentAction(action, id) {
    if (!roleInfo().canPayments) return;
    const row = state.payments.find((item) => item.id === id);
    if (!row) return;
    const status = action === "approve" ? "approved" : "rejected";
    try {
      const ok = await confirmAction({
        danger: action !== "approve", kicker: "Payment decision",
        title: `${action === "approve" ? "Approve" : "Reject"} this payment?`,
        detailTitle: fmtNaira(paymentKobo(row)),
        detailLines: [`Reference ${row.reference || "none"}`, row.provider || "Provider not recorded"],
        meta: [{ label: row.status || "pending", tone: "warn" }],
        warning: action === "approve" ? "Only approve after checking the payment in the provider dashboard." : "The payer will not be marked as paid.",
        confirmLabel: action === "approve" ? "Approve payment" : "Reject payment",
        busyLabel: action === "approve" ? "Approving…" : "Rejecting…",
        onConfirm: async () => {
          await writeRow("payments", "PATCH", `?id=eq.${encodeURIComponent(id)}`, { status });
          await audit(`payment_${status}`, "payment", id, `${fmtNaira(paymentKobo(row))} via ${row.provider || "unknown provider"}, reference ${row.reference || "none"}`);
        }
      });
      if (!ok) return;
      await loadAll();
      setMessage("#paymentsMessage", `Payment ${status} and audit logged.`, "success");
    } catch (error) {
      setMessage("#paymentsMessage", error.message, "error");
    }
  }

  async function createPayment(event) {
    event.preventDefault();
    if (!roleInfo().canPayments) return;
    const value = (id) => $(id).value.trim();
    const amountNaira = Number(value("#pf_amount"));
    if (!Number.isFinite(amountNaira) || amountNaira <= 0) {
      setMessage("#paymentFormMessage", "Enter a valid amount in naira.", "error");
      return;
    }
    const reference = value("#pf_reference") || `WN-MANUAL-${Date.now()}`;
    const payload = {
      payer_name: value("#pf_payer_name") || null,
      payer_email: value("#pf_payer_email").toLowerCase(),
      purpose: value("#pf_purpose"),
      amount_kobo: Math.round(amountNaira * 100),
      currency: "NGN",
      provider: value("#pf_provider"),
      reference,
      job_id: value("#pf_job_id") || null,
      status: value("#pf_status"),
      metadata: { method: "manual_admin_record" }
    };
    if (!payload.payer_email || !payload.purpose) { setMessage("#paymentFormMessage", "Payer email and purpose are required.", "error"); return; }
    try {
      setMessage("#paymentFormMessage", "Creating payment record…");
      const saved = await writeRow("payments", "POST", "", payload);
      await audit("payment_created", "payment", saved?.id || "", `${fmtNaira(payload.amount_kobo)} manual record, reference ${reference}, status ${payload.status}`);
      $("#paymentForm").reset();
      await loadAll();
      setMessage("#paymentFormMessage", `Payment record created with reference ${reference}.`, "success");
    } catch (error) {
      setMessage("#paymentFormMessage", error.message, "error");
    }
  }

  /* ---------- analytics ---------- */

  function barRows(entries) {
    if (!entries.length) return `<p class="emptyState">No data recorded yet.</p>`;
    const max = Math.max(...entries.map(([, count]) => count), 1);
    return entries.map(([label, count]) => `
      <div class="barRow"><span>${esc(label)}</span>
        <div class="barTrack"><div class="barFill" style="width:${Math.round((count / max) * 100)}%"></div></div>
        <b>${esc(count)}</b></div>`).join("");
  }

  function countBy(rows, keyFn) {
    const counts = new Map();
    rows.forEach((row) => {
      const key = keyFn(row) || "unknown";
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }

  function renderAnalytics() {
    const content = $("#analyticsContent");
    if (!roleInfo().canAnalytics) {
      content.innerHTML = `<p class="emptyState">Analytics are visible to Owner and Admin only.</p>`;
      return;
    }
    const eventType = (row) => row.event_type || row.type || row.name || "unknown";
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentEvents = state.events.filter((row) => new Date(row.created_at).getTime() >= weekAgo);
    const approvedRevenue = state.payments.filter((row) => PAID_STATUSES.includes(row.status))
      .reduce((sum, row) => sum + paymentKobo(row), 0);
    const pendingRevenue = state.payments.filter((row) => row.status === "pending")
      .reduce((sum, row) => sum + paymentKobo(row), 0);

    const cards = [
      metricCard(state.errors.events ? "—" : state.events.length, "Events loaded (latest 1,000)"),
      metricCard(state.errors.events ? "—" : recentEvents.length, "Events, last 7 days"),
      metricCard(state.errors.events ? "—" : state.events.filter((row) => /apply/i.test(eventType(row))).length, "Apply clicks recorded"),
      metricCard(state.errors.events ? "—" : state.events.filter((row) => /search/i.test(eventType(row))).length, "Searches recorded")
    ];
    if (roleInfo().canRevenue) {
      cards.push(metricCard(state.errors.payments ? "—" : fmtNaira(approvedRevenue), "Approved revenue"));
      cards.push(metricCard(state.errors.payments ? "—" : fmtNaira(pendingRevenue), "Pending payments value"));
    }

    const sum = state.analyticsSummary || {};
    const daily = Array.isArray(sum.daily) ? sum.daily : [];
    const last14 = daily.slice(-14);
    const maxV = Math.max(1, ...last14.map((d) => Number(d.visitors) || 0));
    const tot = (k, n) => daily.slice(-n).reduce((a, d) => a + (Number(d[k]) || 0), 0);
    const visitorsHtml = state.errors.analytics
      ? `<div class="errorBox">Visitors summary unavailable: ${esc(state.errors.analytics)}. Run supabase/007_analytics_daily.sql once in Supabase.</div>`
      : `<div class="metrics">
          ${metricCard(daily.length ? (daily[daily.length-1].visitors ?? 0) : 0, "Visitors today")}
          ${metricCard(daily.length > 1 ? (daily[daily.length-2].visitors ?? 0) : 0, "Visitors yesterday")}
          ${metricCard(tot("visitors", 7), "Visitors, last 7 days")}
          ${metricCard(tot("visitors", 30), "Visitors, last 30 days")}
          ${metricCard(tot("page_views", 30), "Page views, 30 days")}
          ${metricCard(tot("job_views", 30), "Job views, 30 days")}
          ${metricCard(tot("apply_clicks", 30), "Apply clicks, 30 days")}
          ${metricCard(tot("cv_requests", 30), "CV requests, 30 days")}
        </div>
        <h4>Visitors per day (last 14 days, Africa/Lagos)</h4>
        <div class="visitorBars" role="img" aria-label="Daily visitors bar chart">${last14.map((d) => `<span title="${esc(d.day)}: ${esc(d.visitors)} visitors"><i style="height:${Math.max(4, Math.round((Number(d.visitors)||0)/maxV*100))}%"></i><small>${esc(String(d.day).slice(8))}</small></span>`).join("")}</div>
        <p class="muted">Unique visits per day. Job views count once per job page load, apply clicks count each Apply tap with double taps merged, and server job pages are included from 29 Dec 2026. Earlier server job page activity was not recorded and is not backfilled.</p>
        <details><summary>Top pages, jobs and referrers (30 days)</summary>
        <h4>Top pages</h4>${barRows((sum.top_pages||[]).map((x) => [x.path, x.views]))}
        <h4>Top jobs</h4>${barRows((sum.top_jobs||[]).map((x) => [`${x.title} — ${x.company}`, x.views]))}
        <h4>Referrers</h4>${barRows((sum.top_referrers||[]).map((x) => [x.host, x.views]))}
        </details>`;
    const CHANNELS = [["x","X"],["linkedin","LinkedIn"],["whatsapp-channel","WhatsApp Channel"],["whatsapp-status","WhatsApp Status"],["whatsapp-share","WhatsApp Share"],["whatsapp-other","WhatsApp (other)"],["google-search","Google"],["direct","Direct / internal"],["other","Other"]];
    const channelOf = (row) => {
      const src = String((row.metadata && row.metadata.source) || "").toLowerCase();
      if (["x","twitter","t.co"].includes(src)) return "x";
      if (src === "linkedin") return "linkedin";
      if (src === "whatsapp-channel") return "whatsapp-channel";
      if (src === "whatsapp-status") return "whatsapp-status";
      if (src === "whatsapp-share") return "whatsapp-share";
      if (src === "whatsapp" || src === "whatsapp-other") return "whatsapp-other";
      if (src === "google" || src === "google-search") return "google-search";
      if (!src || src === "direct" || src === "internal") {
        const r = String(row.referrer || "");
        if (/t\.co|x\.com|twitter\.com/.test(r)) return "x";
        if (/linkedin\.com/.test(r)) return "linkedin";
        if (/whatsapp\.com/.test(r)) return "whatsapp-other";
        if (/google\./.test(r)) return "google-search";
        return "direct";
      }
      return "other";
    };
    const rpcChannels = state.channelSummary && Array.isArray(state.channelSummary.channels) ? state.channelSummary.channels : null;
    const channelRows = CHANNELS.map(([key, label]) => {
      if (rpcChannels) {
        const r = rpcChannels.find((c) => c.channel === key) || {};
        return [label, r.visitors||0, r.page_views||0, r.job_views||0, r.apply_clicks||0, r.share_clicks||0, r.searches||0];
      }
      const rows = state.events.filter((row) => channelOf(row) === key);
      const n = (type) => rows.filter((row) => eventType(row) === type).length;
      const visitors = new Set(rows.filter((row) => eventType(row) === "page_view").map((row) => row.session_id)).size;
      return [label, visitors, n("page_view"), n("job_view"), n("apply_click"), n("share_click"), n("search")];
    });
    const dailyRows = state.channelSummary && Array.isArray(state.channelSummary.daily)
      ? state.channelSummary.daily.slice(0, 40) : [];
    const applyByJob = countBy(state.events.filter((row)=>eventType(row)==="apply_click"), (row)=> (row.metadata && row.metadata.job_title) || row.path || "Job").slice(0,10);
    const appliedIds = new Set(state.events.filter((row)=>eventType(row)==="apply_click").map((row)=>String(row.job_id || (row.metadata && row.metadata.slug) || "")));
    const closingNoApply = state.jobs.filter((job)=>job.status==="published" && job.deadline && new Date(job.deadline) >= new Date(new Date().toDateString()) && new Date(job.deadline) <= new Date(Date.now()+7*864e5) && !appliedIds.has(String(job.id)) && !appliedIds.has(String(job.slug||""))).slice(0,10);
    const referralHtml = state.errors.events ? "" : `<div class="panel"><div class="panelHead"><div><p class="eyebrow">Referral analytics</p><h3>Where people come from</h3></div><span class="pill">${rpcChannels ? "30 days, server totals" : "Latest 1,000 events"}</span></div>
      <p class="muted">Visitors are distinct sessions that viewed a page. Source is captured from ref or utm_source first, then the referring site, and stays with the visit. Apply click means the Apply button was tapped, not that an application was submitted.</p>
      <div class="tableWrap"><table><thead><tr><th>Channel (30 days)</th><th>Visitors</th><th>Page views</th><th>Job views</th><th>Apply clicks</th><th>Share clicks</th><th>Searches</th></tr></thead><tbody>${channelRows.map((r)=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6]}</td></tr>`).join("")}</tbody></table></div>
      ${dailyRows.length ? `<h4>Channel visitors by day (Africa/Lagos)</h4><div class="tableWrap"><table><thead><tr><th>Day</th><th>Channel</th><th>Visitors</th><th>Job views</th><th>Apply clicks</th></tr></thead><tbody>${dailyRows.map((r)=>`<tr><td>${esc(r.day)}</td><td>${esc((CHANNELS.find((c)=>c[0]===r.channel)||[])[1] || r.channel)}</td><td>${r.visitors}</td><td>${r.job_views}</td><td>${r.apply_clicks}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">Daily channel split needs supabase/017_channel_analytics.sql run once in Supabase. Totals above use the loaded events.</p>`}
      <p class="muted">WhatsApp sends no reliable referrer. Channel posts must use ?ref=whatsapp-channel, Status ?ref=whatsapp-status, X ?ref=x, LinkedIn ?ref=linkedin.</p>
      <div class="two"><div><h4>Top jobs by Apply clicks</h4>${barRows(applyByJob)}</div><div><h4>Closing in 7 days, no Apply click recorded</h4>${closingNoApply.length ? closingNoApply.map((job)=>`<p><b>${esc(job.title)}</b><br><span class="muted">${esc(job.company || "")} · closes ${esc(job.deadline)}</span></p>`).join("") : `<p class="emptyState">None in the loaded events.</p>`}</div></div></div>`;
    const subs=state.alertSubscribers||[];const topPref=(k)=>countBy(subs.filter(x=>x.status==="active"),x=>(x.preferences&&x.preferences[k])||"All").slice(0,5);
    const alertsHtml=state.errors.alertSubscribers?`<div class="panel"><p class="eyebrow">Job alerts</p><h3>Emails</h3><p class="muted">Run supabase/016_job_alerts.sql once in Supabase.</p></div>`:`<div class="panel"><div class="panelHead"><div><p class="eyebrow">Job alerts</p><h3>Emails</h3></div></div><div class="metrics">${metricCard(subs.filter(x=>x.status==="active").length,"Confirmed")}${metricCard(subs.filter(x=>x.status==="pending").length,"Waiting confirm")}${metricCard(subs.filter(x=>x.status==="unsubscribed").length,"Unsubscribed")}</div><div class="two"><div><h4>Top locations</h4>${barRows(topPref("location"))}</div><div><h4>Top job types</h4>${barRows(topPref("category"))}</div></div></div>`;
    const gscHtml = `<div class="gscStrip"><b>Google Search Console</b><span>56 pages discovered · 0 indexed (processing) · impressions, clicks, position and queries not yet available · checked 26 Dec 2026</span></div>`;
    content.innerHTML = `
      ${visitorsHtml}${alertsHtml}${referralHtml}${gscHtml}
      <div class="metrics">${cards.join("")}</div>
      ${state.errors.events ? `<div class="errorBox">Events could not be loaded: ${esc(state.errors.events)}</div>` : ""}
      <div class="two">
        <div>
          <h4>Events by type</h4>
          ${state.errors.events ? `<p class="emptyState">Unavailable until the events table is readable for your role.</p>` : barRows(countBy(state.events, eventType))}
          <h4>Jobs by status</h4>
          ${barRows(countBy(state.jobs, (job) => JOB_STATUS_LABELS[job.status] || job.status))}
        </div>
        <div>
          <h4>Jobs by category</h4>
          ${barRows(countBy(state.jobs, (job) => categoryName(job.category_id) || "No category"))}
          ${roleInfo().canRevenue ? `<h4>Payments by status</h4>${state.errors.payments ? `<p class="emptyState">Payments unavailable: ${esc(state.errors.payments)}</p>` : barRows(countBy(state.payments, (row) => row.status))}` : ""}
        </div>
      </div>
      <p class="muted">Aggregate reporting only. Raw search text and session IDs are not shown.</p>`;
  }

  /* ---------- audit ---------- */

  function renderAudit() {
    const list = $("#auditList");
    const pagination = $("#auditPagination");
    if (!roleInfo().canAudit) {
      list.innerHTML = `<p class="emptyState">The audit log is visible to Owner and Admin only. Your actions are still recorded.</p>`;
      if (pagination) pagination.innerHTML = "";
      return;
    }
    if (state.errors.auditLogs) {
      list.innerHTML = `<p class="emptyState">Audit log could not be loaded: ${esc(state.errors.auditLogs)}</p>`;
      if (pagination) pagination.innerHTML = "";
      return;
    }
    const query = $("#auditSearch").value.trim().toLowerCase();
    const visible = state.auditLogs.filter((row) => !query ||
      `${row.action} ${row.actor_email || ""} ${row.actor_role || ""} ${row.entity_type || ""} ${stripUuids(row.detail)}`.toLowerCase().includes(query));
    const totalPages = Math.max(1, Math.ceil(visible.length / AUDIT_PAGE_SIZE));
    state.auditPage = Math.min(Math.max(1, state.auditPage), totalPages);
    const start = (state.auditPage - 1) * AUDIT_PAGE_SIZE;
    const pageRows = visible.slice(start, start + AUDIT_PAGE_SIZE);
    const first = visible.length ? start + 1 : 0;
    const last = start + pageRows.length;
    setMessage("#auditMessage", visible.length
      ? `Showing ${first}–${last} of ${visible.length} audit entries${query ? " matching your search" : ""}.`
      : state.auditLogs.length ? "No audit entries match that search." : "No audit events recorded yet.");
    list.innerHTML = pageRows.length
      ? pageRows.map((row) => auditCard(row)).join("")
      : `<p class="emptyState">${state.auditLogs.length ? "No audit entries match that search." : "No audit events recorded yet."}</p>`;
    if (pagination) {
      pagination.innerHTML = visible.length > AUDIT_PAGE_SIZE ? `
        <button class="btn tiny ghost" type="button" data-audit-page="prev" ${state.auditPage === 1 ? "disabled" : ""}>Previous</button>
        <span aria-live="polite">Page ${state.auditPage} of ${totalPages}</span>
        <button class="btn tiny ghost" type="button" data-audit-page="next" ${state.auditPage === totalPages ? "disabled" : ""}>Next</button>` : "";
    }
  }

  /* ---------- staff and setup ---------- */

  function renderStaff() {
    const info = roleInfo();
    const list = $("#staffList");
    if (!info.canViewStaff) {
      list.innerHTML = `<p class="emptyState">Staff profiles are visible to Owner and Admin. Your role is ${esc(info.label)}; ask the Owner if it needs to change.</p>`;
    } else if (state.errors.profiles) {
      list.innerHTML = `<p class="emptyState">Profiles could not be loaded: ${esc(state.errors.profiles)}</p>`;
    } else if (!state.profiles.length) {
      list.innerHTML = `<p class="emptyState">No profile rows found.</p>`;
    } else {
      list.innerHTML = state.profiles.map((row) => `
        <article class="recordCard">
          <div class="staffRow">
            <div>
              <h4>${esc(row.full_name || row.email || "Profile")} ${badge(row.role)}</h4>
              <div class="recordMeta"><span>${esc(row.email || "")}${row.id === profile.id ? " • you" : ""}</span>
              <span>Profile created ${esc(fmtDate(row.created_at))}</span></div>
            </div>
            <label>Role
              <select data-staff-role="${esc(row.id)}" ${info.canManageStaff && row.id !== profile.id ? "" : "disabled"}>
                ${ALL_ROLES.map((role) => `<option value="${role}" ${row.role === role ? "selected" : ""}>${esc(role.replaceAll("_", " "))}</option>`).join("")}
              </select>
            </label>
            <button class="btn tiny" type="button" data-staff-save="${esc(row.id)}" ${info.canManageStaff && row.id !== profile.id ? "" : "disabled"}>Save role</button>
          </div>
          ${row.id === profile.id ? `<p class="muted">You cannot change your own role here, so the Owner account cannot lock itself out by accident.</p>` : ""}
        </article>`).join("");
    }

    let host = "";
    try { host = new URL(config.supabaseUrl).host; } catch { host = ""; }
    $("#setupStatus").innerHTML = `
      <dl class="kvList">
        <dt>Supabase</dt><dd>Configured (${esc(host)})</dd>
        <dt>Site URL</dt><dd>${esc(config.siteUrl || location.origin)}</dd>
        <dt>Auth redirect</dt><dd>${esc(redirectTo())}</dd>
        <dt>Your role</dt><dd>${esc(info.label)}</dd>
        <dt>CV bucket</dt><dd><code>${esc(CV_BUCKET)}</code> (private, signed downloads only)</dd>
        <dt>Keys in browser</dt><dd>Anon key only. The service role key is never loaded by this page.</dd>
      </dl>`;
  }

  async function saveStaffRole(id) {
    if (!roleInfo().canManageStaff) return;
    if (id === profile.id) {
      setMessage("#staffMessage", "You cannot change your own role here.", "error");
      return;
    }
    const target = state.profiles.find((row) => row.id === id);
    const role = document.querySelector(`[data-staff-role="${CSS.escape(id)}"]`).value;
    if (!target || target.role === role) {
      setMessage("#staffMessage", "That profile already has this role.", "error");
      return;
    }
    try {
      const ok = await confirmAction({
        danger: false, kicker: "Staff role", title: "Change this role?",
        detailTitle: target.email || "This profile",
        detailLines: [`From ${String(target.role).replaceAll("_", " ")} to ${String(role).replaceAll("_", " ")}`],
        meta: [{ label: String(role).replaceAll("_", " "), tone: "good" }],
        warning: "Their Admin access changes as soon as you confirm.",
        confirmLabel: "Change role", busyLabel: "Changing…",
        onConfirm: async () => {
          await writeRow("profiles", "PATCH", `?id=eq.${encodeURIComponent(id)}`, { role });
          await audit("staff_role_updated", "profile", id, `${target.email || id}: ${target.role} to ${role}`);
        }
      });
      if (!ok) return;
      await loadAll();
      setMessage("#staffMessage", `Role updated for ${target.email || "profile"} and audit logged.`, "success");
    } catch (error) {
      setMessage("#staffMessage", error.message, "error");
    }
  }

  /* ---------- sign-in flows ---------- */

  async function handleLogin(event) {
    event.preventDefault();
    const email = $("#adminEmail").value.trim();
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setMessage("#loginMessage", "Enter a valid work email.", "error");
      return;
    }
    localStorage.setItem(REMEMBER_KEY, $("#rememberSession").checked ? "1" : "0");
    const submit = $("#loginSubmit");
    submit.disabled = true;
    try {
      if (method === "magic" || method === "forgot") {
        // Anti-enumeration: the reply is identical whether or not the email
        // belongs to a staff account. Only rate limiting is reported plainly.
        setMessage("#loginMessage", method === "magic" ? "Sending magic link…" : "Sending password reset email…");
        try {
          if (method === "magic") {
            await authRequest(`otp?redirect_to=${encodeURIComponent(redirectTo())}`, {
              body: { email, create_user: false, options: { email_redirect_to: redirectTo() } }
            });
          } else {
            await authRequest(`recover?redirect_to=${encodeURIComponent(redirectTo())}`, {
              body: { email, options: { redirect_to: redirectTo() } }
            });
          }
        } catch (error) {
          if (/rate|too many/i.test(error.message)) throw error;
        }
        setMessage("#loginMessage", method === "magic"
          ? "If that email belongs to an invited staff account, a magic link is on its way. Open it on this device; it returns you to this page signed in."
          : "If that email belongs to a staff account, a password reset link is on its way. Open it on this device to set a new password.", "success");
        return;
      }
      const password = $("#adminPassword").value;
      if (password.length < 8) {
        setMessage("#loginMessage", "Password must be at least 8 characters.", "error");
        return;
      }
      setMessage("#loginMessage", "Checking secure access…");
      const data = await authRequest("token?grant_type=password", { body: { email, password } });
      adoptAuthTokens(data);
      try {
        await enterDashboard();
        await audit("admin_login", "profile", profile.id, `${roleInfo().label} signed in with email and password`);
        $("#adminPassword").value = "";
      } catch (error) {
        // Authenticated but not staff: end the session so no token lingers.
        clearStoredSession();
        throw error;
      }
    } catch (error) {
      setMessage("#loginMessage", error.message, "error");
    } finally {
      submit.disabled = false;
    }
  }

  function parseAuthCallback() {
    const hash = location.hash.startsWith("#") ? location.hash.slice(1) : "";
    if (!hash) return null;
    const params = new URLSearchParams(hash);
    const error = params.get("error_description") || params.get("error");
    const accessToken = params.get("access_token");
    if (!error && !accessToken) return null;
    // Strip tokens from the address bar and history immediately.
    history.replaceState(null, "", `${location.pathname}${location.search}`);
    if (error) return { error: decodeURIComponent(error.replaceAll("+", " ")) };
    return {
      type: params.get("type") || "",
      data: {
        access_token: accessToken,
        refresh_token: params.get("refresh_token") || "",
        expires_in: Number(params.get("expires_in") || 3600)
      }
    };
  }

  async function handleRecovery(event) {
    event.preventDefault();
    const password = $("#newPassword").value;
    const confirmPassword = $("#confirmPassword").value;
    if (password.length < 8) {
      setMessage("#recoveryMessage", "Password must be at least 8 characters.", "error");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("#recoveryMessage", "The two passwords do not match.", "error");
      return;
    }
    const submit = $("#recoverySubmit");
    submit.disabled = true;
    try {
      setMessage("#recoveryMessage", "Saving new password…");
      await authRequest("user", { method: "PUT", body: { password }, token: session.accessToken });
      recoveryPending = false;
      $("#newPassword").value = "";
      $("#confirmPassword").value = "";
      await enterDashboard();
      await audit("admin_password_reset", "profile", profile.id, "Password changed through recovery link");
    } catch (error) {
      setMessage("#recoveryMessage", error.message, "error");
    } finally {
      submit.disabled = false;
    }
  }

  /* ---------- wiring ---------- */

  function wireEvents() {
    $$(".loginTab").forEach((tab) => tab.addEventListener("click", () => setMethod(tab.dataset.method)));
    $("#togglePassword").addEventListener("click", () => {
      const input = $("#adminPassword");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      $("#togglePassword").textContent = show ? "Hide" : "Show";
      $("#togglePassword").setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
    $("#adminLoginForm").addEventListener("submit", handleLogin);
    $("#recoveryForm").addEventListener("submit", handleRecovery);
    $("#recoveryCancel").addEventListener("click", () => logout("Password reset cancelled. You have been logged out."));
    $("#logoutBtn").addEventListener("click", () => logout());
    $("#logoutBtn2").addEventListener("click", () => logout());
    $("#refreshDashboard").addEventListener("click", () => loadAll());

    $$(".dashTab").forEach((tab) => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));

    $("#newJobBtn").addEventListener("click", () => openJobForm(null));
    ["#jf_employer", "#jf_source_url", "#jf_apply_url"].forEach((id) => {
      $(id)?.addEventListener("input", updateReceiptDomainMatch);
      $(id)?.addEventListener("change", updateReceiptDomainMatch);
    });
    $("#archiveExpiredBtn")?.addEventListener("click", async () => { await archiveExpiredJobs(false); renderAll(); });
    $("#cancelJobEdit").addEventListener("click", () => $("#jobFormWrap").classList.add("hidden"));
    $("#jobForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try { await saveJob(); } catch (error) { setMessage("#jobFormMessage", error.message, "error"); }
    });
    $("#submitJobBtn").addEventListener("click", async () => {
      try { await saveJob("pending_review"); } catch (error) { setMessage("#jobFormMessage", error.message, "error"); }
    });
    ["jobSearch", "jobStatusFilter", "jobCategoryFilter"].forEach((id) => {
      $(`#${id}`).addEventListener("input", renderJobs);
      $(`#${id}`).addEventListener("change", renderJobs);
    });
    $("#jobsList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-job-action]");
      if (button) jobAction(button.dataset.jobAction, button.dataset.id);
    });
    document.addEventListener("click", (event) => {
      const tabButton = event.target.closest("[data-goto-tab]");
      if (tabButton) switchTab(tabButton.dataset.gotoTab);
    });
    $("#overviewJobs").addEventListener("click", (event) => {
      const button = event.target.closest("[data-goto-jobs]");
      if (!button) return;
      switchTab("jobs");
      const job = state.jobs.find((row) => row.id === button.dataset.gotoJobs);
      if (job && canEditJob(job)) openJobForm(job);
    });

    $("#newEmployerBtn")?.addEventListener("click", () => openEmployerForm(null));
    $("#cancelEmployerEdit")?.addEventListener("click", () => $("#employerFormWrap").classList.add("hidden"));
    $("#employerForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      try { await saveEmployer(); } catch (error) { setMessage("#employerFormMessage", error.message, "error"); }
    });
    $("#employerSearch")?.addEventListener("input", renderEmployers);
    $("#employersList")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-employer-action]");
      if (button?.dataset.employerAction === "edit") {
        const row = state.employers.find((item) => item.id === button.dataset.id);
        if (row) openEmployerForm(row);
      }
    });
    $("#newLabourBtn").addEventListener("click", () => openLabourForm(null));
    $("#cancelLabourEdit").addEventListener("click", () => $("#labourFormWrap").classList.add("hidden"));
    $("#labourForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      try { await saveLabour("draft"); } catch (error) { setMessage("#labourFormMessage", error.message, "error"); }
    });
    $("#submitLabourBtn").addEventListener("click", async () => {
      try { await saveLabour("pending_review"); } catch (error) { setMessage("#labourFormMessage", error.message, "error"); }
    });
    $("#publishLabourBtn").addEventListener("click", async () => {
      try { await saveLabour("published"); } catch (error) { setMessage("#labourFormMessage", error.message, "error"); }
    });
    ["labourSearch", "labourStatusFilter"].forEach((id) => {
      $(`#${id}`).addEventListener("input", renderLabour);
      $(`#${id}`).addEventListener("change", renderLabour);
    });
    $("#labourList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-labour-action]");
      if (button) labourAction(button.dataset.labourAction, button.dataset.id);
    });
    ["cvSearch", "cvStatusFilter"].forEach((id) => {
      $(`#${id}`).addEventListener("input", renderCv);
      $(`#${id}`).addEventListener("change", renderCv);
    });
    $("#cvList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-cv-action]");
      if (button) cvAction(button.dataset.cvAction, button.dataset.id, button.dataset.kind);
    });

    $("#paymentForm").addEventListener("submit", createPayment);
    $("#paymentsList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-payment-action]");
      if (button) paymentAction(button.dataset.paymentAction, button.dataset.id);
    });

    $("#auditSearch").addEventListener("input", () => {
      state.auditPage = 1;
      renderAudit();
    });
    $("#auditPagination")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-audit-page]");
      if (!button || button.disabled) return;
      state.auditPage += button.dataset.auditPage === "next" ? 1 : -1;
      renderAudit();
      $("#auditList")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#staffList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-staff-save]");
      if (button) saveStaffRole(button.dataset.staffSave);
    });
  }

  /* ---------- boot ---------- */

  async function init() {
    wireEvents();
    setMethod("password");
    await loadConfig();
    if (!config.configured) {
      // Honest dead end: no keys, no login, no dashboard.
      clearStoredSession();
      showSetup();
      return;
    }

    const callback = parseAuthCallback();
    if (callback?.error) {
      showLogin(`Sign-in link problem: ${callback.error} Request a fresh magic link or password reset below.`, "error");
      return;
    }
    if (callback?.data) {
      adoptAuthTokens(callback.data);
      if (callback.type === "recovery" || callback.type === "invite") {
        recoveryPending = true;
        document.title = "Set New Password | WorkNaija Daily";
        if (callback.type === "invite") $("#recoveryTitle").textContent = "Welcome, set your password";
        showOnly("recoveryView");
        $("#newPassword").focus();
        return;
      }
      try {
        await enterDashboard();
        await audit("admin_login", "profile", profile.id, `${roleInfo().label} signed in with magic link`);
      } catch (error) {
        clearStoredSession();
        showLogin(error.message, "error");
      }
      return;
    }

    session = readStoredSession();
    if (session) {
      showLogin("Restoring your secure session…");
      $("#loginFieldset").disabled = true;
      try {
        await ensureFreshToken();
        scheduleRefresh();
        await enterDashboard();
        return;
      } catch {
        clearStoredSession();
        showLogin("Your previous session has expired. Please sign in again.", "error");
        return;
      }
    }
    showLogin("");
  }

  init().catch((error) => {
    console.error(error);
    if (config?.configured) showLogin("Something went wrong while loading the admin page. Reload and try again.", "error");
    else showSetup();
  });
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

