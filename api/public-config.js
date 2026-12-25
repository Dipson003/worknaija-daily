// Vercel serverless function: exposes ONLY the public Supabase browser config.
// The anon key is safe in the browser because Row Level Security decides access.
// SUPABASE_SERVICE_ROLE_KEY is never read or returned here.
'use strict';

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getPublicConfig(env) {
  const source = env || process.env;
  const rawUrl = clean(source.SUPABASE_URL) || clean(source.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = clean(source.SUPABASE_ANON_KEY) || clean(source.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  let supabaseUrl = '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      supabaseUrl = parsed.origin;
    }
  } catch (error) {
    supabaseUrl = '';
  }
  const configured = Boolean(supabaseUrl && anonKey);
  return {
    configured,
    supabaseUrl: configured ? supabaseUrl : null,
    supabaseAnonKey: configured ? anonKey : null
  };
}

function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=60');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ configured: false, error: 'Method not allowed' });
  }
  const config = getPublicConfig();
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json(config);
}

module.exports = handler;
module.exports.getPublicConfig = getPublicConfig;
