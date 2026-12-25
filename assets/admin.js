(() => {
  const $ = (selector) => document.querySelector(selector);
  const config = window.WORKNAIJA_AUTH_CONFIG || {};
  const jobs = window.WORKNAIJA_JOBS || [];
  const SESSION_KEY = "worknaijaAdminSession";
  const AUDIT_KEY = "worknaijaAdminAudit";
  const QUEUE_KEY = "worknaijaQueue";
  let method = "password";

  const roles = {
    owner: {
      label: "Owner",
      summary: "Full monitoring, staff roles, revenue, publishing, CV queue, reports and audit log.",
      permissions: ["Monitor everything", "Approve edit reject and publish jobs", "Manage staff roles and permissions", "View revenue invoices and payments", "Manage CV requests and scam reports", "View and export audit log"],
      canApprove: true,
      canEdit: true,
      canReject: true,
      canDraft: true
    },
    admin: {
      label: "Admin",
      summary: "Manage daily operations, jobs, users, CV requests, revenue and reports.",
      permissions: ["Approve edit reject and publish jobs", "Manage employers and listings", "Manage CV queue", "View revenue and pending payments", "Handle scam reports", "View audit log"],
      canApprove: true,
      canEdit: true,
      canReject: true,
      canDraft: true
    },
    muse_poster: {
      label: "Muse Poster",
      summary: "Search, verify and draft at least 10 jobs daily. Cannot approve own drafts.",
      permissions: ["Create verified job drafts", "Edit own pending drafts", "Add source salary deadline licence evidence", "View queue status", "Cannot approve or publish", "Cannot view revenue or private CVs"],
      canApprove: false,
      canEdit: true,
      canReject: false,
      canDraft: true
    },
    editor: {
      label: "Editor",
      summary: "Review quality, clarity, category, salary, deadline and licence wording.",
      permissions: ["Edit pending listings", "Request changes", "Reject unsafe or stale listings", "Help with CV quality queue", "Cannot manage staff or revenue", "Cannot publish without Owner or Admin approval"],
      canApprove: false,
      canEdit: true,
      canReject: true,
      canDraft: false
    }
  };

  const isConfigured = () => Boolean(config.supabaseUrl && config.supabaseAnonKey);
  const readJson = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || JSON.stringify(fallback)); }
    catch { return fallback; }
  };
  const getSession = () => readJson(SESSION_KEY, null);
  const setSession = (session, remember) => {
    const store = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(SESSION_KEY);
    store.setItem(SESSION_KEY, JSON.stringify(session));
  };
  const clearSession = () => {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  };
  const audit = (action, detail = "") => {
    const session = getSession();
    const log = readJson(AUDIT_KEY, []);
    log.unshift({
      at: new Date().toISOString(),
      actor: session?.email || "anonymous",
      role: session?.role || "none",
      mode: session?.mode || "none",
      action,
      detail
    });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(log.slice(0, 100)));
    renderAudit();
  };
  const message = (text, type = "") => {
    const el = $("#loginMessage");
    el.textContent = text;
    el.className = `loginMessage ${type}`;
  };
  const roleInfo = (role) => roles[role] || roles.editor;

  function renderRolePreview() {
    const role = $("#roleSelect").value;
    const info = roleInfo(role);
    $("#rolePreview").innerHTML = `<b>${info.label}</b><span>${info.summary}</span>`;
  }

  function setMethod(next) {
    method = next;
    document.querySelectorAll(".loginTab").forEach((tab) => {
      const active = tab.dataset.method === method;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    $("#passwordField").classList.toggle("hidden", method !== "password");
    $("#adminPassword").required = method === "password";
    $("#loginSubmit").textContent = method === "password" ? "Sign in securely" : method === "magic" ? "Email me a magic link" : "Send password reset email";
    message("");
  }

  async function supabaseAuth(path, body) {
    if (!isConfigured()) throw new Error("Supabase is not configured yet. Add URL and anon key, or use demo mode for preview.");
    const response = await fetch(`${config.supabaseUrl.replace(/\/$/, "")}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${config.supabaseAnonKey}`
      },
      body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "Supabase Auth request failed.");
    return data;
  }

  async function fetchProfileRole(accessToken, userId) {
    // Production role source of truth: public.profiles.role protected by RLS.
    const url = `${config.supabaseUrl.replace(/\/$/, "")}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=email,full_name,role`;
    const response = await fetch(url, {
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`
      }
    });
    if (!response.ok) throw new Error("Signed in, but admin profile could not be verified. Ask Owner to check public.profiles and RLS.");
    const rows = await response.json();
    return rows[0] || null;
  }

  function enterDashboard(session) {
    setSession(session, Boolean($("#rememberSession")?.checked));
    audit("admin_login", `${roleInfo(session.role).label} session started in ${session.mode} mode`);
    renderGuard();
  }

  function renderGuard() {
    const session = getSession();
    const allowed = session && config.allowedRoles.includes(session.role);
    $("#loginView").classList.toggle("hidden", Boolean(allowed));
    $("#dashboardView").classList.toggle("hidden", !allowed);
    $("#logoutBtn").classList.toggle("hidden", !allowed);
    $("#sessionBadge").classList.toggle("hidden", !allowed);
    if (!allowed) {
      document.title = "Admin Login | WorkNaija Daily";
      return;
    }
    document.title = "Admin Dashboard | WorkNaija Daily";
    const info = roleInfo(session.role);
    $("#sessionBadge").textContent = `${info.label} • ${session.mode}`;
    $("#dashboardIdentity").textContent = `${session.email} signed in as ${info.label}. ${session.mode === "demo" ? "Demo mode only, no live publishing." : "Supabase Auth session verified."}`;
    $("#permissionBanner").innerHTML = `<b>${info.label} permissions:</b> ${info.summary}`;
    $("#permissionTitle").textContent = `What ${info.label} can do`;
    $("#permissionList").innerHTML = info.permissions.map((item) => `<li>${item}</li>`).join("");
    $("#adminLiveJobs").textContent = jobs.length;
    $("#adminCvCount").textContent = localStorage.getItem("worknaijaCvRequest") ? 1 : 0;
    renderQueue();
    renderAudit();
  }

  function renderQueue() {
    const session = getSession();
    if (!session) return;
    const info = roleInfo(session.role);
    const queue = readJson(QUEUE_KEY, []);
    $("#adminQueueCount").textContent = queue.length;
    $("#loadQueue").disabled = !info.canDraft;
    $("#loadQueue").textContent = info.canDraft ? "Load verified drafts" : "Drafting not allowed";
    $("#adminQueue").innerHTML = queue.length ? queue.map((job, index) => `
      <article class="queueItem">
        <b>${job.title || "Draft job"}</b>
        <span>${job.company || ""} • ${job.location || ""}</span>
        <span>Status: ${job.status || "pending review"}</span>${job.category ? `<span>${job.category} • Deadline: ${job.deadline || "Open until filled"}</span>` : ""}${job.source ? `<span>Source: <a href="${job.source}" target="_blank" rel="noopener noreferrer">official employer page</a></span>` : ""}
        <div class="queueActions">
          <button type="button" data-action="approved" data-index="${index}" ${info.canApprove ? "" : "disabled"}>Approve</button>
          <button type="button" data-action="edit requested" data-index="${index}" ${info.canEdit ? "" : "disabled"}>Edit</button>
          <button type="button" data-action="rejected" data-index="${index}" ${info.canReject ? "" : "disabled"}>Reject</button>
        </div>
        ${session.role === "muse_poster" ? "<small>Muse Poster drafts require Owner or Admin approval.</small>" : ""}
      </article>`).join("") : "<p>No drafts yet. Muse Poster adds 10 verified jobs daily.</p>";
    document.querySelectorAll("#adminQueue [data-action]").forEach((button) => {
      button.addEventListener("click", () => decide(Number(button.dataset.index), button.dataset.action));
    });
  }

  function decide(index, status) {
    const session = getSession();
    const info = roleInfo(session.role);
    if ((status === "approved" && !info.canApprove) || (status === "rejected" && !info.canReject) || (status === "edit requested" && !info.canEdit)) {
      audit("permission_denied", `${info.label} tried ${status}`);
      return;
    }
    const queue = readJson(QUEUE_KEY, []);
    if (!queue[index]) return;
    queue[index].status = status;
    queue[index].reviewedBy = session.email;
    queue[index].reviewedAt = new Date().toISOString();
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    audit(`job_${status.replaceAll(" ", "_")}`, queue[index].title || "Draft job");
    renderQueue();
  }

  function renderAudit() {
    const el = $("#auditLog");
    if (!el) return;
    const log = readJson(AUDIT_KEY, []);
    el.innerHTML = log.length ? log.slice(0, 12).map((item) => `
      <article class="auditItem">
        <b>${item.action.replaceAll("_", " ")}</b>
        <span>${new Date(item.at).toLocaleString()} • ${item.actor} • ${item.role} • ${item.mode}</span>
        ${item.detail ? `<span>${item.detail}</span>` : ""}
      </article>`).join("") : "<p>No audit events yet.</p>";
  }

  document.querySelectorAll(".loginTab").forEach((tab) => tab.addEventListener("click", () => setMethod(tab.dataset.method)));
  $("#roleSelect").addEventListener("change", renderRolePreview);
  $("#togglePassword").addEventListener("click", () => {
    const input = $("#adminPassword");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    $("#togglePassword").textContent = show ? "Hide" : "Show";
    $("#togglePassword").setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  $("#demoLogin").addEventListener("click", () => {
    if (!config.demoMode) {
      message("Demo mode is disabled. Sign in with Supabase Auth.", "error");
      return;
    }
    const email = $("#adminEmail").value.trim() || "owner@worknaija.demo";
    enterDashboard({ email, role: $("#roleSelect").value, mode: "demo", startedAt: new Date().toISOString() });
  });

  $("#adminLoginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("#adminEmail").value.trim();
    const requestedRole = $("#roleSelect").value;
    if (!email) return message("Enter your work email.", "error");
    try {
      message("Checking secure access...");
      const redirectTo = `${config.siteUrl || location.origin}${config.adminRedirectPath || "/admin"}`;
      if (method === "magic") {
        await supabaseAuth("otp", { email, create_user: false, options: { email_redirect_to: redirectTo } });
        audit("magic_link_requested", email);
        return message("Magic link sent if this staff email is invited. Open it on this device.", "success");
      }
      if (method === "forgot") {
        await supabaseAuth("recover", { email, options: { redirect_to: redirectTo } });
        audit("password_reset_requested", email);
        return message("Password reset email sent if this staff account exists.", "success");
      }
      const password = $("#adminPassword").value;
      if (password.length < 8) return message("Password must be at least 8 characters.", "error");
      const data = await supabaseAuth("token?grant_type=password", { email, password });
      const profile = await fetchProfileRole(data.access_token, data.user.id);
      if (!profile || !config.allowedRoles.includes(profile.role)) throw new Error("This account does not have WorkNaija admin access.");
      if (profile.role !== requestedRole) {
        message(`Role corrected by Supabase profile. You are ${roleInfo(profile.role).label}, not ${roleInfo(requestedRole).label}.`, "success");
      }
      enterDashboard({
        email: profile.email || email,
        role: profile.role,
        mode: "supabase",
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        startedAt: new Date().toISOString()
      });
    } catch (error) {
      audit("admin_login_failed", error.message);
      message(error.message, "error");
    }
  });

  const logout = () => {
    audit("admin_logout", "Session ended");
    clearSession();
    renderGuard();
    message("Logged out securely.", "success");
  };
  $("#logoutBtn").addEventListener("click", logout);
  $("#logoutBtn2").addEventListener("click", logout);
  $("#refreshDashboard").addEventListener("click", renderGuard);
  $("#loadQueue").addEventListener("click", () => {
    const session = getSession();
    if (!roleInfo(session.role).canDraft) return;
    const queue = jobs.slice(0, 10).map((job) => ({
      title: job.title,
      company: job.company,
      location: job.location,
      category: job.category,
      deadline: job.deadline || "Open until filled",
      applyUrl: job.applyUrl,
      status: "Muse verified draft pending Owner or Admin approval",
      source: job.sourceUrl
    }));
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    audit("muse_queue_loaded", "10 verified job drafts loaded for review");
    renderQueue();
  });
  $("#clearAudit").addEventListener("click", () => {
    if (getSession()?.mode !== "demo") return;
    localStorage.removeItem(AUDIT_KEY);
    renderAudit();
  });

  if (isConfigured()) {
    $("#demoNotice").innerHTML = "<b>Supabase configured:</b> use invited staff email. Disable demo mode before launch.";
    if (!config.demoMode) $("#demoLogin").classList.add("hidden");
  }
  renderRolePreview();
  setMethod("password");
  renderGuard();
})();
