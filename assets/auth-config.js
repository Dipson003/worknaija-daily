// Public browser fallback only. Production config comes from /api/public-config
// using Vercel env vars. Never put SUPABASE_SERVICE_ROLE_KEY here.
window.WORKNAIJA_AUTH_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  siteUrl: "https://worknaija-daily.vercel.app",
  adminRedirectPath: "/admin",
  allowedRoles: ["owner", "admin", "muse_poster", "editor"]
};
