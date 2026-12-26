# Paystack test setup — WorkNaija Daily

Test mode only. Live keys are refused by the code while `PAYSTACK_MODE=test`.
No key values belong in code, Git, chat or screenshots.

## What is built

- Products (server catalog, amount always from the Supabase payment record):
  Premium CV ₦3,000 · Application Pack ₦5,000 · Interview Prep ₦7,500 ·
  Application Pack + Interview Prep ₦10,000 · Featured reach ₦15,000.
- `POST /api/paystack/initialize` — hosted Paystack test checkout for an
  existing pending `payments` row (reference + matching email required).
  Featured checkout is blocked until the job is approved/published.
- `POST /api/paystack/verify` — server verification after callback.
- `POST /api/paystack/webhook` — `x-paystack-signature` HMAC SHA512 checked
  against the raw body before processing.
- Idempotent recording: webhook and verify can both arrive; success is
  written once (`paid_at`, `provider_reference`, metadata). The payment
  stays `pending` — **manual Owner/Admin approval in Admin** starts CV work
  or Featured placement. Admin shows "Paystack test payment recorded —
  awaiting manual approval".
- Pages: `/pay` (reference + email) and `/payment-return` (verification).
  CV Studio shows a Pay with Paystack button after a paid-package request.
  Homepage has no pricing or checkout.

## One-time steps

1. Supabase SQL editor: run `supabase/006_paystack_test.sql` once
   (combined package + price guard + unique provider reference).
2. Vercel → WorkNaija project → Settings → Environment Variables.
   Add for **Preview and Development** first (add Production only when the
   owner is ready for test checkout on the live domain):
   - `PAYSTACK_MODE` = `test`
   - `PAYSTACK_SECRET_KEY` = test secret key from Paystack Developers →
     API configuration (paste in Vercel only)
   - `PAYSTACK_PUBLIC_KEY` = test public key (optional; hosted checkout
     does not need it in the browser, it is validated if present)
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase service-role key (server only;
     never `NEXT_PUBLIC_`, never in browser code)
   - Confirm existing `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and
     `NEXT_PUBLIC_SITE_URL=https://worknaija-daily.vercel.app`
     (use the preview URL on Preview if testing there).
3. Redeploy so the variables take effect.
4. Paystack dashboard → Developers → API configuration (Test mode):
   - Webhook URL: `https://worknaija-daily.vercel.app/api/paystack/webhook`
     (this replaces the old WordPress Playground test webhook)
   - Callback URL: `https://worknaija-daily.vercel.app/payment-return`
     (the initialize call also sends a per-payment callback URL)
5. Test: submit a paid CV package on CV Studio, pay with a Paystack test
   card, confirm `/payment-return` says recorded + awaiting manual
   approval, confirm Developers → Webhooks shows a delivered event, then
   approve the payment in WorkNaija Admin and confirm the CV request moves
   to in progress. Repeat the webhook/verify check: it must stay one record.

## Before live money (separate approval)

Complete Paystack compliance (Profile, Address, Owner, Summary), set up
2FA, confirm settlement bank account, then change mode/keys deliberately
with owner approval. Do not put live keys in Vercel before activation.
