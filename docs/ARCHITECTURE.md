# WorkNaija Daily architecture

Status: Emerald Authority premium Navy Emerald design chosen by Adeyemi on 2026-12-25. Admin login is direct URL only with no public homepage link. Production database setup lives in `docs/SUPABASE_SETUP.md`.

## Product
Verified jobs across 23 categories, daily fresh listings, employer posting with editorial review, Muse CV Studio, owner admin, Muse Poster queue, commercial pricing. Job seekers always apply free through official employer routes.

## Runtime shape
- **Hosting:** Vercel. Static HTML/CSS/JS (`index.html`, `job.html`, `admin.html`, `assets/`) plus one serverless function, `api/public-config.js`.
- **Public config:** `GET /api/public-config` reads `SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Vercel environment variables and returns only those public values with cache headers (`public, max-age=300, s-maxage=300, stale-while-revalidate=60`). It never reads or returns `SUPABASE_SERVICE_ROLE_KEY`. When the variables are absent it returns `{ "configured": false }`.
- **Browser client:** `assets/supabase-client.js` fetches the public config once, then talks to Supabase PostgREST and Storage directly with the anon key. Row Level Security is the access control. Inserts use `return=minimal` with client-generated UUIDs so anonymous `pending_review` jobs, private CV requests, payment records, reports and events never need a public SELECT policy.
- **Database:** Supabase Postgres, Auth and private Storage. Schema, RLS policies, staff roles and seeding are documented in `docs/SUPABASE_SETUP.md` and `supabase/schema.sql`.

## Data flows
- **Jobs:** homepage and job detail render the real verified static listings in `assets/data.js` immediately. If Supabase is configured and returns published jobs (`status = 'published'`), those replace the static listings, mapped into the same UI shape (title, company, category, salary text, deadline, licence gate, official apply URL). If not configured, empty, or unreachable, the verified static listings stay up with their checked date. Nothing is ever labelled as a sample.
- **Job detail:** `job.html?id=<id>&slug=<slug>` resolves static ids, database UUIDs and slugs. Apply buttons open the employer site in a new tab and record an `apply_click` analytics event; page loads record `job_view`.
- **CV Studio:** name, email, profession, package, consent, plus an uploaded CV (PDF/DOC/DOCX, max 5MB) stored in the private `cv-uploads` bucket under `requests/<request-id>/`, or pasted CV text. The `cv_requests` row is created with status `queued`. Without Supabase configuration the form says setup is required, claims nothing was queued, and keeps only a clearly labelled local browser draft.
- **Employer posting:** submissions insert a job with status `pending_review` (never published directly, featured/urgent stay off until approval). Paid packages (Featured ₦15,000, Urgent ₦25,000, Branding ₦50,000/mo) also create a `payments` row with provider `manual`, status `pending` and a `WN-…` reference for bank transfer review. Without configuration the form says setup is required and keeps only a local draft.
- **Scam reports:** insert into `reports` with status `open` when configured; otherwise saved locally only and the visitor is told it was not sent.
- **Analytics:** `events` rows for `search`, `job_view`, `apply_click`, `cv_request`, `employer_submission` and `scam_report`. Static listings are identified in event metadata; database jobs use the `job_id` foreign key.

## Roles and job lifecycle
Roles: `owner`, `admin`, `muse_poster`, `editor`, `employer`, `job_seeker`. Job status: `draft`, `pending_review`, `approved`, `published`, `rejected`, `expired`. Muse Poster drafts verified jobs; only Owner/Admin publish. Expired jobs are removed or marked expired in the daily update.

## Safety
No application fees ever. Official apply routes only. Licence gates (MBBS, MDCN, NMCN, PCN, Call to Bar, COREN, ICAN, TRCN) shown plainly. CVs are private, consent based and deletable; the `cv-uploads` bucket is never public. Never ask for BVN, OTP, bank details or ID copies before a proper written offer. The service role key stays server side only.

## Payments roadmap
Manual bank transfer review now. Paystack or Flutterwave checkout later, with webhook verification server side only before any placement is activated.

## Future
Category landing pages and daily sitemap regeneration for SEO, Open Graph share cards per job, employer accounts, and a possible Next.js migration when accounts and payments scale.
