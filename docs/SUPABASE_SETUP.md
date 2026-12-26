# WorkNaija Daily — Supabase setup (production, free tier)

This is the exact setup for the WorkNaija Daily backend: Supabase Postgres +
Auth + private Storage, behind the static Vercel site. It covers the 37 real
verified jobs and 23 categories currently in `assets/data.js`, the editorial
workflow (Muse Poster drafts, Owner/Admin approve), Muse CV Studio requests,
manual-approval payments, scam reports, analytics events and an audit log.

Owner: Adeyemi. Nothing here needs a paid Supabase plan to launch.

"> **Scope note:** this document and the SQL in `supabase/` build the backend.
> The frontend client must follow the exact table/column names and insert
> order in §8 (e.g. CV request row first, then upload to
> `requests/<id>/original.pdf`; payments carry `purpose` + catalogue
> `amount_kobo`; events carry a random `session_id`). Do not accept real
> CVs, employer posts or payments until the wired frontend has been tested
> end-to-end against the RLS rules below and demo mode is disabled.

---

## 1. What gets created

| File | What it does |
| --- | --- |
| `supabase/001_schema.sql` | 11 tables, enums, indexes, RLS policies (50), guard/audit triggers, private `cv-uploads` + `payment-proofs` buckets |
| `supabase/002_seed_categories.sql` | The 23 categories, exact names/descriptions from `assets/data.js` |
| `supabase/003_seed_real_jobs.sql` | 31 verified employers + 37 published jobs (8 featured), generated from `assets/data.js` |
| `supabase/004_owner_bootstrap.sql` | Assigns `owner` to Adeyemi's Auth user (placeholder email must be edited first) |
| `supabase/schema.sql` | Pointer only. The old prototype schema is gone; running this file does nothing |

Tables: `profiles`, `categories`, `employers`, `jobs`, `job_reviews`,
`job_submission_contacts`, `cv_requests`, `payments`, `events`, `reports`,
`audit_logs`.

Roles (`public.profiles.role` is the only source of truth — never JWT or
user metadata, which users can edit):

| Role | Can | Cannot |
| --- | --- | --- |
| `owner` | Everything, incl. staff roles, publishing own jobs, deleting profiles/categories | Demote/deactivate/delete self; remove the last active owner |
| `admin` | Approve/publish/reject/expire others' jobs, CV queue, payments, reports, audit log, manage non-staff users | Approve/publish own creations; grant `owner`/`admin`; touch owner/admin profiles |
| `muse_poster` | Create/edit own `draft`/`pending_review` jobs, read review notes on own jobs | Approve, publish, reject, expire, set featured/urgent, see CVs, payments or audit log |
| `editor` | Edit pending jobs, reject unsafe listings, CV queue, triage reports | Approve/publish, create jobs, see payments/audit log, manage staff |
| `employer` | Own employer profile, own jobs in draft/pending, pay for placement | Self-verify, self-feature, publish |
| `job_seeker` | Own profile/CV requests | Everything staff-side |
| anonymous | Read published jobs/categories/verified employers; submit a job for review, a CV request, a report, an analytics event, a pending payment | Read any of those submissions back |

These rules are enforced twice: Row Level Security policies **and** guard
triggers (status transitions and protected columns are things RLS alone
cannot express). A modified browser client cannot bypass them.

---

## 2. Create the project

1. Supabase Dashboard → **New project**. Name: `worknaija-daily`.
2. Region: pick the closest offered to Nigeria (an EU region is usually the
   practical choice). Region cannot be changed later.
3. Database password: generate a long one and store it in a password
   manager. Never put it in this repo, chat, or Vercel env.
4. Plan: Free is fine to launch. Know its limits before relying on it:
   - Project **pauses after a period of inactivity** on free tier — a paused
     project means the API is down until restored from the dashboard. Daily
     job posting traffic prevents this; check the dashboard weekly.
   - ~500 MB database, ~1 GB file storage, limited egress. CV PDFs are
     capped at 5 MB and deleted after 30 days (see §8), so this lasts a
     long time at launch volume.
   - No point-in-time recovery on free tier. Export a backup regularly (§9).

## 3. Auth settings (do this before inviting anyone)

Dashboard → **Authentication → Providers / Settings**:

- **Email provider: enabled.** Confirm email: **on**.
- **Disable public sign-ups** (Authentication → Settings → "Allow new users
  to sign up" = off) for launch. Rationale: staff and employer accounts are
  invite-only, and the public flows (post a job, CV request, report) work
  anonymously into moderation queues, so open sign-up only adds spam/abuse
  surface. If job-seeker accounts are wanted later, re-enable sign-up with
  CAPTCHA (Turnstile) — new users still start as `job_seeker` and cannot
  escalate their own role.
- **Site URL:** `https://worknaija-daily.vercel.app`
- **Redirect URLs** (exact list; add the custom domain here when connected):
  - `https://worknaija-daily.vercel.app/admin`
  - `http://localhost:3000/admin`
  - Only if Vercel preview logins are truly needed, a preview wildcard such
    as `https://worknaija-daily-*-<team>.vercel.app/admin`. Wildcards widen
    the redirect surface — remove them when not in use.
- Password policy: minimum length **12** if the dashboard offers it; enable
  leaked-password protection if your plan includes it.
- **MFA:** Owner and Admin must enrol TOTP (authenticator app) before
  launch. There is no shared "admin account" — one Auth user per person.
- Email sending: built-in Supabase email is rate-limited and can land in
  spam. Before relying on magic links/invites at volume, configure custom
  SMTP (Authentication → SMTP settings) with a domain you control.

## 4. Run the SQL — exact order

Dashboard → **SQL Editor**. Run each file **whole, in this order**, on the
fresh project. Each file is one transaction: if it errors, nothing from that
file is applied — fix the cause and re-run the same file.

1. **`supabase/001_schema.sql`** — schema, RLS, triggers, private buckets.
   - Do **not** run this over a project where the old prototype
     `schema.sql` was already applied; it does not migrate that schema.
     Use a fresh project (deleting/recreating a pre-launch project is free).
   - Re-running 001 on a project built from 001 is safe (idempotent-ish).
2. **`supabase/002_seed_categories.sql`** — 23 categories. Fails loudly if
   the active count is not 23.
3. **`supabase/003_seed_real_jobs.sql`** — 31 verified employers, 37
   published jobs. Fails loudly if any seeded job is missing (e.g. 002 was
   skipped). Re-running is safe: `ON CONFLICT DO NOTHING` by slug, so it
   never republishes a job the owner expired or overwrites editorial edits.
4. **Create the owner Auth user**: Authentication → Users → **Add user**
   (Adeyemi's email + strong password, auto-confirm) or **Invite**.
   Creating the user auto-creates a `job_seeker` profile via trigger.
5. **Edit `supabase/004_owner_bootstrap.sql`**: replace
   `REPLACE_WITH_OWNER_EMAIL@example.com` and
   `REPLACE_WITH_OWNER_FULL_NAME` with the real values, then run it.
   It refuses to run with placeholders left in, and changes nothing if no
   Auth user exists for that email. It prints the owner row(s) to verify.
6. Enrol owner MFA, then test sign-in once the frontend is wired (or via
   the RLS tests in §7).

Staff after that: invite each person in Authentication → Users, then assign
the role (only the owner does this), e.g.:

```sql
update public.profiles
set role = 'muse_poster', is_active = true
where email = 'REPLACE_WITH_STAFF_EMAIL@example.com';
```

To revoke someone instantly, set `is_active = false` — their role stops
working everywhere immediately, history stays intact.

## 5. Storage (created by 001 — verify, never make public)

| Bucket | Public? | Limit | Contents |
| --- | --- | --- | --- |
| `cv-uploads` | **No** | 5 MB, PDF/DOC/DOCX | `requests/<cv_request_id>/original.pdf`, staff `.../delivered/<file>` |
| `payment-proofs` | **No** | 5 MB, PDF/JPG/PNG/WebP | `payments/<payment_id>/proof.<ext>` |

Verify in Dashboard → Storage that both buckets show **Private**. Files are
only reachable through short-lived signed URLs for callers who pass the
storage policies (CV staff or the signed-in request owner; payment staff or
the payer). Anonymous uploaders can upload but can never read back.

## 6. Vercel environment variables

Public (safe in browser code — RLS is what protects the data):

- `NEXT_PUBLIC_SUPABASE_URL` — project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon/publishable key

Server-only secrets (Vercel env, **never** `NEXT_PUBLIC_`, never in
`assets/*.js`, never committed):

- `SUPABASE_SERVICE_ROLE_KEY` — bypasses RLS entirely. Only add it to
  Vercel when a server function actually needs it; the static site does
  not. Anyone holding this key owns the database.
- `PAYSTACK_SECRET_KEY` / `FLUTTERWAVE_SECRET_KEY` — when payments go live,
  webhooks must verify signatures server-side before marking a payment
  approved. Until then, payments are manual-approval only (§8).

The Vercel function `api/public-config.js` reads the public URL/anon key
from Vercel env at runtime and returns only those public values to the
browser. Redeploy after changing env vars. The service-role key must never
be returned by that endpoint or appear in browser code. If any secret ever
leaks into browser code or git, rotate it in the dashboard immediately.

## 7. Verify + RLS test plan

Run in the SQL Editor after §4. Expected counts on a fresh setup:

```sql
select
  (select count(*) from public.categories where is_active)        as categories,       -- 23
  (select count(*) from public.jobs where submission_source='seed') as seeded_jobs,    -- 37
  (select count(*) from public.jobs where status='published')     as published_jobs,   -- 37
  (select count(*) from public.employers where verification_status='verified') as employers, -- 24
  (select count(*) from public.profiles where role='owner')       as owners;           -- 1

select id, public from storage.buckets
where id in ('cv-uploads', 'payment-proofs');  -- public must be false for both

select tablename, rowsecurity from pg_tables
where schemaname = 'public';  -- rowsecurity must be true for all 11 tables
```

Note: published jobs whose `deadline` has passed are hidden from the public
by RLS even before the owner expires them, so the public count drops as
deadlines pass. That is deliberate.

### Impersonation tests

The SQL Editor runs as `postgres` (privileged), so simulate API callers by
setting the JWT claims and role inside a transaction. Run each block
separately; expected-failure blocks abort their transaction, which is the
pass condition. Replace the UUIDs with real profile ids from
`select id, email, role from public.profiles;` (create test staff users
first if needed). Always `rollback` — never commit test data.

Anonymous can read published jobs, nothing private:

```sql
begin;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select count(*) from public.jobs;         -- published, in-deadline jobs only
select count(*) from public.categories;   -- 23
select * from public.cv_requests;         -- ERROR: permission denied (pass)
rollback;
```

Muse Poster can draft but cannot publish (the core editorial rule):

```sql
begin;
select set_config('request.jwt.claims',
  json_build_object('sub', 'REPLACE_WITH_MUSE_POSTER_UUID',
                    'role', 'authenticated')::text, true);
set local role authenticated;
insert into public.jobs (slug, category_id, title, company, location,
                         description, apply_url, status, created_by)
select 'rls-test-job', id, 'RLS Test Job', 'Test Co', 'Lagos, Nigeria',
       'A test listing long enough to pass validation checks.',
       'https://example.com/apply', 'pending_review',
       'REPLACE_WITH_MUSE_POSTER_UUID'
from public.categories limit 1;           -- OK
update public.jobs set status = 'published' where slug = 'rls-test-job';
                                          -- ERROR: only owner/admin (pass)
rollback;
```

Also verify, same pattern, one block each:

- [ ] `editor` can set a pending job to `rejected`; setting `approved` or
      `published` errors.
- [ ] `admin` can publish a muse_poster draft; publishing a job the admin
      created errors (self-approval block). `owner` can publish own jobs.
- [ ] A `job_seeker` updating own profile `role` to `admin` errors; editing
      `full_name` succeeds. An `admin` granting `admin`/`owner` errors.
- [ ] Anon `insert into cv_requests` (with `consent_at = now()`) succeeds;
      anon `select` on `cv_requests`, `payments`, `audit_logs`, `profiles`
      all error/return nothing. `muse_poster` cannot select `cv_requests`
      or `payments`; `editor` can select CVs but not payments.
- [ ] Anon report/event insert for a published job succeeds; for a draft
      job it is rejected. Anon job insert with `status='published'` or
      `featured=true` is rejected; `pending_review` succeeds.
- [ ] Payment insert with a wrong amount for `featured_job` errors
      (catalogue price ₦15,000 = 1,500,000 kobo); correct amount succeeds
      as `pending`; only owner/admin can set `approved`, which then sets
      the job's `featured`/`featured_until`.
- [ ] Storage: anon upload to `cv-uploads/requests/<real_request_id>/original.pdf`
      succeeds once; reading it back as anon fails; a second upload to the
      same path fails (no overwrite). Signed URL as owner/editor works.

## 8. How the live flows work

**Daily jobs.** Muse Poster inserts drafts (`draft` → `pending_review`)
with source/apply URLs, salary display, deadline and licence gate. Editor
may polish or reject. Owner/Admin approves and publishes. Every change is
audit-logged. Expired listings: public RLS hides past-deadline jobs
immediately; the owner/admin also flips status to `expired` in the daily
run: `update public.jobs set status='expired' where status='published' and deadline < current_date;`

**Public post-a-job.** Anonymous insert lands in `pending_review` (never
published, never featured/verified), then the submitter's contact row is
inserted into `job_submission_contacts` using the returned job id. Staff
verify the employer and official apply route before publishing. **No
application fees, ever** — reject listings that charge candidates.

**Muse CV Studio.** 1) Insert `cv_requests` with explicit `consent_at`
(from the consent checkbox; the server re-stamps it) and contact email —
returns the request id. 2) Upload the file to
`cv-uploads/requests/<id>/original.pdf` (no upsert). A trigger links the
path to the row. 3) CV staff (owner/admin/editor) work the queue, upload
the result under `.../delivered/`, mark `completed`. 4) Delete the files
and row by `delete_after` (default 30 days, max 90) or on request
(`delete_requested`). Never ask for BVN/OTP/bank details/ID copies.

**Payments (manual approval).** Payer inserts a `pending` payment at the
catalogue price (Featured ₦15,000, Urgent ₦25,000, Branding ₦50,000/mo;
CV ₦3,000/₦5,000/₦7,500) with a unique reference, uploads proof to
`payment-proofs/payments/<id>/proof.<ext>`, and pays by bank transfer using
that reference as narration. Owner/Admin checks the bank credit **and that
the job/employer/CV being paid for belongs to the payer**, then approves.
Approval automatically applies the benefit: featured +30 days, urgent
+14 days, branding +30 days, CV request → `in_progress`. Refunds are a
status change to `refunded`; payment rows are never deleted. Card details
are never stored here — Paystack/Flutterwave checkout + verified webhooks
come later, server-side only.

**Reports.** Public inserts against a published job (`scam_fee`, `fake_job`,
…); owner/admin/editor triage. Reports do not auto-hide a job (brigading
risk) — staff hide/expire it manually when a report checks out.

**Analytics.** Anonymous `events` inserts (page/job views, apply clicks,
searches, CV/employer leads) with a random `session_id` and small metadata.
No PII in metadata. Only owner/admin can read events; job view/apply
counters are indicative only, since anonymous events can be inflated.

**Audit.** Job/payment/CV/report/profile/employer/category changes write
`audit_logs` automatically (no private content in details); staff clients
also log login/logout. Only owner/admin can read; nobody can update or
delete audit rows through the API.

## 9. Operations

- **Regenerating the job seed:** edit `assets/data.js`, run
  `node scripts/generate-seed-jobs.mjs`, then
  `node scripts/validate-supabase-sql.mjs`. Commit both files together.
  Remember 003 never overwrites existing rows — live edits happen in the
  database/admin, not by re-seeding.
- **Backups (free tier):** weekly, export from Dashboard → Database →
  Backups if available on your plan, or `pg_dump` with the connection
  string from a trusted machine. Store exports outside Supabase. Test a
  restore into a scratch project once.
- **Retention cleanup (monthly, SQL Editor):** delete CV files past
  `delete_after` from Storage first, then their rows; prune `events` older
  than ~180 days; archive `audit_logs` older than ~1 year to an export
  before deleting. These are deliberate owner operations — the API cannot
  do them.
- **Free-tier pause:** if the project pauses from inactivity, restore it
  from the dashboard and check the site/API immediately after.
- **Key rotation:** service-role or DB password exposure = rotate in
  Dashboard → Settings → API / Database, update Vercel server env, and
  review `audit_logs` for the exposure window.

## 10. Risks and honest limits

- **Anonymous inserts can be spammed.** RLS constrains shape, status and
  size, but there is no rate limiting or CAPTCHA in SQL. Before promoting
  the public forms, put them behind Turnstile + a small server endpoint
  (Vercel function) that verifies the token, or accept manual queue
  cleaning. The same applies to analytics inflation.
- **Setup required until keys are added.** The admin has no demo mode. Until
  Supabase env vars are configured in Vercel and the SQL/owner steps are
  complete, admin login is disabled with setup instructions and the public
  site serves the static verified jobs in `assets/data.js`.
- **Seeded deadlines pass.** The 37 seeded jobs were verified 25-26 Dec 2026;
  several deadlines fall in late Dec 2026 / Jan 2027. Public RLS hides
  past-deadline jobs automatically, but the daily workflow must keep
  adding fresh verified jobs or the board empties.
- **Manual payments need human checks.** Approval is the security gate:
  verify the bank credit, amount, reference and that the paid job/employer
  belongs to the payer before approving.
- **Email deliverability.** Invites/magic links from built-in email may be
  rate-limited or spam-foldered; custom SMTP is the fix.
- **One owner is a single point of failure.** Keep owner credentials + MFA
  recovery codes in a password manager. A second owner is possible but
  should be a deliberate decision, recorded in the audit log.

## 11. Troubleshooting

- **`004` raises "replace the placeholder"** — edit the email/name first.
- **`004` raises "No Supabase Auth user found"** — create/invite the owner
  in Authentication → Users with exactly that email, then re-run.
- **003 raises "Expected 37 seeded jobs"** — 002 did not run, or a category
  name differs between `assets/data.js` and `002`. Fix names, re-run 002
  then 003 (both are safe to re-run).
- **A policy/trigger error mentioning a role** — that is the guard working.
  Check the caller's `profiles.role`/`is_active`; deactivated profiles have
  no role at all.
- **Upload succeeds but `cv_storage_path` is empty** — path must be exactly
  `requests/<cv_request_id>/original.(pdf|doc|docx)`; anything else is
  stored but not linked. Check the request id in the path.
- **Signed-in user has no profile** — the Auth trigger creates one on user
  creation; if it is missing, insert it as owner via SQL with role
  `job_seeker`, then assign the real role.
