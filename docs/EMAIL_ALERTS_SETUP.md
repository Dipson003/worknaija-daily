# WorkNaija Daily email alerts setup (test first)

## Can Vercel do it?
Yes for the website, API routes and daily Cron. Vercel does not send bulk email itself, so Resend sends the mail and Supabase stores subscribers.

## What owner must provide/decide
1. A domain you control, e.g. worknaijadaily.com or .ng (purchase only with approval/money).
2. Resend account and verified sending domain/subdomain, e.g. alerts.worknaijadaily.com.
3. DNS records Resend shows: SPF TXT, DKIM CNAME/TXT records, and recommended DMARC TXT. Copy exact values from Resend; do not invent them.
4. Vercel env vars from .env.example, entered securely in Vercel, never chat/GitHub. SUPABASE_SERVICE_ROLE_KEY and RESEND_API_KEY are server-only, never NEXT_PUBLIC_.
5. Run supabase/005_email_alerts.sql in Supabase after approval.
6. Keep EMAIL_ALERTS_MODE=test first. Subscribe with owner email, confirm double opt-in flow in dry-run logs, run cron with CRON_SECRET, verify dry_run delivery rows and unsubscribe.
7. Only after domain verified and test passes: set EMAIL_ALERTS_MODE=live, redeploy, send to owner first, check spam placement, then open public signup.

## Consent and safety
Double opt-in, consent timestamp/version/source, one-click unsubscribe in every email, no purchased lists, rate limit/CAPTCHA before heavy promotion, bounce/complaint webhooks next, delete/unsubscribe honoured immediately.
