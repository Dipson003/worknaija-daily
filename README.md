# WorkNaija Daily

Verified Nigerian, remote and relocation jobs updated daily. Every good job, anywhere.

## Features
- 23 profession categories: medicine, law, engineering, finance, tech, AI, education, government, NGO, creative, sales, HR, logistics, hospitality, agriculture, energy, real estate, customer service, operations, remote, relocation, internships, freelance and executive.
- Search and filters by keyword, location, category, type, salary and licence.
- Job detail with official apply route and scam warning.
- Employer post a job, Featured ₦15,000, Urgent ₦25,000, Employer Branding ₦50,000 monthly.
- Muse CV Studio: upload or paste CV, paste job description, free basic and premium tailored CV, privacy consent and delete request.
- Owner Admin dashboard: jobs, users, CV requests, traffic, apply clicks, revenue, reports.
- Muse Poster queue: draft 10 verified jobs daily, owner approve edit reject.
- SEO metadata, sitemap, robots, mobile first Emerald Authority Navy Emerald White design.

Live listings are real vacancies verified on official employer careers pages or trusted ATS. Checked 25 Dec 2026: 27 jobs across 21 categories. Salary, deadline and licence are shown exactly as stated; unstated items say so plainly.

## Run locally
```bash
npm run dev
```
Open http://localhost:3000

## Test
```bash
npm test
```

## Deploy on Vercel
1. Import GitHub repo `Dipson003/worknaija-daily` in Vercel.
2. Framework preset: Other.
3. Build command: leave empty.
4. Output directory: `.`
5. Add environment variables from `.env.example`.
6. Deploy, then connect custom domain when ready.

## Supabase
Run `supabase/schema.sql` in Supabase SQL editor. Create private storage bucket `cv-uploads`. Roles: owner, admin, muse_poster, editor, employer, job_seeker. Never expose service role key in browser. Never make CV bucket public.

## Payments
Paystack or Flutterwave keys go in Vercel environment variables only. No live payment is enabled until owner adds credentials and webhook verification.

## Daily workflow
See `docs/DAILY_WORKFLOW.md`.

## Admin login and roles
Open `admin.html` locally or `/admin` on Vercel by direct URL only. There is no public admin link on the homepage or job pages. The page is noindex and route guarded in the browser, with Supabase Auth and RLS as production source of truth.

Roles:
- Owner: full monitoring, staff, revenue, publishing, CV queue, reports and audit log.
- Admin: jobs, users, CV queue, revenue, reports, approve edit reject publish.
- Muse Poster: search, verify and draft at least 10 jobs daily; cannot approve own drafts or view revenue/private CVs.
- Editor: review, edit and reject unsafe listings; cannot publish without Owner or Admin approval.

Login methods: email password, magic link and forgot password through Supabase Auth REST placeholders in `assets/auth-config.js`. Add Supabase URL and anon key there or inject public config at deploy. Never put service role key in browser code.

Demo mode is enabled in `assets/auth-config.js` until Supabase is configured. Demo sessions are labelled, stored in browser storage only and cannot publish live jobs. Disable demo mode before launch, invite staff separately, assign `public.profiles.role`, and enable MFA or passkeys for Owner and Admin.

Audit actions for login, logout, queue load, approve, edit and reject are shown in dashboard. Production writes go to `public.audit_logs` in `supabase/schema.sql`.


## Professional job detail pages

Homepage job cards open `job.html?id=<job-id>`. Each detail page includes breadcrumbs, salary, location, type, posted date, deadline, licence gate, full description, responsibilities, requirements, qualifications, benefits, how to apply, employer verification status, save/share/report actions, similar jobs, Muse CV Studio tailoring and JobPosting structured data.

Every live listing sets `verifiedEmployer:true` with an external official `applyUrl` and `sourceUrl`; the apply button opens the employer site in a new tab. Expired jobs must be removed in the daily update.
