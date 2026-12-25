// Public browser configuration only. Never put SUPABASE_SERVICE_ROLE_KEY here.
// Replace placeholders after creating Supabase project, or inject at deploy build.
// Demo mode is explicit and must be disabled before accepting real admin users.
window.WORKNAIJA_AUTH_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  siteUrl: "https://worknaija-daily.vercel.app",
  adminRedirectPath: "/admin",
  demoMode: true,
  allowedRoles: ["owner", "admin", "muse_poster", "editor"]
};
