# WorkNaija Daily

Verified Nigerian, remote and relocation jobs updated daily. Every good job, anywhere.

## Features
- 23 profession categories: medicine, law, engineering, finance, tech, AI, education, government, NGO, creative, sales, HR, logistics, hospitality, agriculture, energy, real estate, customer service, operations, remote, relocation, internships, freelance and executive.
- Search and filters by keyword, location, category, type, salary and licence.
- Job detail pages with full description, requirements, salary, deadline, licence gate, official apply route, save/share, scam reporting and JobPosting structured data.
- Employer job posting with editorial review: Free Basic, Featured ₦15,000, Urgent ₦25,000, Employer Branding ₦50,000 monthly. Paid packages create a pending manual bank transfer payment record; placement starts after payment confirmation and approval.
- Muse CV Studio: name and email, upload a CV (PDF/DOCX, max 5MB) to private storage or paste CV text, paste the job description, choose a package, consent based processing and deletion on request.
- Owner Admin dashboard and Muse Poster queue: draft verified jobs daily, owner/admin approve, edit or reject before publishing.
- Analytics events for search, job views, apply clicks, CV requests, employer submissions and scam reports.
- SEO metadata, sitemap, robots, mobile first Emerald Authority Navy Emerald White design.

## How listings work
When Supabase is configured, the homepage and job pages show published database jobs (`status = 'published'`) from Supabase. When it is not configured, or the database returns no published jobs, the site shows the real verified listings in `assets/data.js` (checked 25 Dec 2026: 27 jobs across 21 categories) with their checked date. Salary, deadline and licence are shown exactly as stated; unstated items say so plainly.

Forms never pretend to succeed without a database. If Supabase is not configured, CV and employer submissions say setup is required, nothing is queued or submitted, and only a clearly labelled local draft is kept in the visitor's browser.

## Run locally
```bash
npm run dev
```
Open http://localhost:3000

Note: the plain static server has no `/api/public-config` function, so locally the site uses the verified static listings and forms report setup required. Use `vercel dev` with environment variables set to exercise the Supabase flows locally.

## Test
```bash
npm test
```

## Production setup
Follow **`docs/SUPABASE_SETUP.md`** for the full production checklist: creating the Supabase project, running `supabase/schema.sql`, the private `cv-uploads` storage bucket, Row Level Security policies, staff accounts and roles, and seeding published jobs.

Summary:
1. Create the Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Create the private storage bucket `cv-uploads`. Never make it public.
3. In Vercel, add the environment variables from `.env.example`. The browser only ever receives `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, served by `api/public-config.js`. `SUPABASE_SERVICE_ROLE_KEY` is server only and is never sent to the browser.
4. Deploy on Vercel: framework preset Other, no build command, output directory `.`.
5. Invite staff in Supabase Auth, assign `public.profiles.role` (`owner`, `admin`, `muse_poster`, `editor`), and enable MFA or passkeys for Owner and Admin.
6. Publish jobs through the admin workflow, then connect the custom domain.

## Payments
Employer paid packages use manual bank transfer review: the job enters `pending_review`, a `payments` record is created with provider `manual` and status `pending`, and the employer is emailed transfer instructions with the payment reference. Paystack or Flutterwave online checkout can be added later with server-side webhook verification; provider secrets stay in Vercel environment variables only. Job seekers never pay to apply.

## Admin login and roles
Open `admin.html` locally or `/admin` on Vercel by direct URL only. There is no public admin link on the homepage or job pages. The page is noindex; Supabase Auth and Row Level Security are the production source of truth.

Roles:
- Owner: full monitoring, staff, revenue, publishing, CV queue, reports and audit log.
- Admin: jobs, users, CV queue, revenue, reports, approve edit reject publish.
- Muse Poster: search, verify and draft at least 10 jobs daily; cannot approve own drafts or view revenue/private CVs.
- Editor: review, edit and reject unsafe listings; cannot publish without Owner or Admin approval.

## Daily workflow
See `docs/DAILY_WORKFLOW.md`. Architecture notes: `docs/ARCHITECTURE.md`.
