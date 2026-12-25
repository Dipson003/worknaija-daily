# WorkNaija Daily architecture, Editorial Authority chosen

Status: Emerald Authority premium Navy Emerald chosen by Adeyemi on 2026-12-25, replacing the earlier gold accent. Final build approved for GitHub push and Vercel deploy. Admin login is direct URL only with no public homepage link.

## Product
Verified jobs across 23 categories, daily 10 jobs, employer posting, Muse CV Studio, owner admin, Muse Poster queue, commercial pricing.

## Frontend options to decide
1. Premium editorial job board, large typography, trust first.
2. Dense marketplace, Jumia style category tiles and job cards.
3. Modern SaaS dashboard, clean filters and saved jobs.
4. Newsroom daily briefing, today jobs by profession.
5. Mobile app style, bottom navigation, swipe categories, WhatsApp sharing.

Chosen UI will define homepage, category pages, job detail, CV Studio, employer pricing, admin dashboard and mobile navigation.

## Technical architecture
- Vercel hosting, GitHub Dipson003/worknaija-daily.
- Static frontend first for speed and SEO, migrate Next.js when accounts payments scale.
- Supabase Postgres, Auth, private CV storage, row level security.
- Roles owner, admin, muse_poster, editor, employer, job_seeker.
- Jobs table status draft pending_review approved published rejected expired.
- CV requests private bucket, consent, delete policy.
- Payments Paystack Flutterwave webhooks server side only.
- Analytics events search, job view, apply click, CV request, employer lead, revenue.
- SEO category landing pages, job schema, sitemap daily, Open Graph share cards.
- Daily workflow Muse searches verifies drafts 10 jobs, owner approves edits rejects.

## Safety
No application fees, official apply routes, licence gates, scam reports, expired removal, privacy consent, no BVN OTP bank ID before written offer.

## Next decision
Owner chooses UI option, then final design build, test, push GitHub, deploy Vercel preview.
