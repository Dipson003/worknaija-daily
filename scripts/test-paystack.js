'use strict';
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const P = require('../api/_lib/paystack');
const root = path.join(__dirname, '..');

/* Catalog prices (kobo). */
assert.strictEqual(P.PRODUCTS.cv_premium.amountKobo, 300000);
assert.strictEqual(P.PRODUCTS.cv_application_pack.amountKobo, 500000);
assert.strictEqual(P.PRODUCTS.cv_interview_prep.amountKobo, 750000);
assert.strictEqual(P.PRODUCTS.cv_combined.amountKobo, 1000000);
assert.strictEqual(P.PRODUCTS.featured_job.amountKobo, 1500000);

/* Test-mode guard: live keys and missing mode are refused. */
const base = { PAYSTACK_MODE: 'test', PAYSTACK_SECRET_KEY: 'sk_test_x', PAYSTACK_PUBLIC_KEY: 'pk_test_x',
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service' };
assert.strictEqual(P.config(base).configured, true);
assert.strictEqual(P.config({ ...base, PAYSTACK_SECRET_KEY: 'sk_live_x' }).configured, false);
assert.strictEqual(P.config({ ...base, PAYSTACK_PUBLIC_KEY: 'pk_live_x' }).configured, false);
assert.strictEqual(P.config({ ...base, PAYSTACK_MODE: 'live' }).configured, false);
assert.strictEqual(P.config({ ...base, SUPABASE_SERVICE_ROLE_KEY: '' }).configured, false);

/* Webhook signature: HMAC SHA512 of raw body. */
const raw = Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'WN-1' } }));
const sig = crypto.createHmac('sha512', 'sk_test_x').update(raw).digest('hex');
assert.strictEqual(P.signatureValid(raw, sig, 'sk_test_x'), true);
assert.strictEqual(P.signatureValid(raw, sig, 'sk_test_other'), false);
assert.strictEqual(P.signatureValid(Buffer.from('{}'), sig, 'sk_test_x'), false);

/* Catalog + transaction validation. */
const payment = { id: 'pay-1', reference: 'WN-CV-1', purpose: 'cv_combined', amount_kobo: 1000000,
  currency: 'NGN', payer_email: 'a@example.com', status: 'pending', metadata: {} };
assert.strictEqual(P.checkCatalog(payment), null);
assert.ok(P.checkCatalog({ ...payment, amount_kobo: 999 }));
const txn = { status: 'success', domain: 'test', amount: 1000000, currency: 'NGN',
  reference: 'WN-CV-1-ABCD', customer: { email: 'A@example.com' }, metadata: { payment_id: 'pay-1' } };
assert.strictEqual(P.validateTransaction(payment, txn), null);
assert.ok(P.validateTransaction(payment, { ...txn, amount: 1 }));
assert.ok(P.validateTransaction(payment, { ...txn, domain: 'live' }));
assert.ok(P.validateTransaction(payment, { ...txn, customer: { email: 'b@example.com' } }));

/* Manual approval state: paid but pending = awaiting owner/admin. */
const paid = { ...payment, paid_at: new Date().toISOString(), metadata: { paystack_status: 'success' } };
assert.strictEqual(P.publicPayment(paid).manualApproval, 'awaiting_owner_admin');
assert.strictEqual(P.publicPayment({ ...paid, status: 'approved' }).manualApproval, 'approved');

/* No keys in code, no homepage pricing, pages wired. */
const files = ['api/_lib/paystack.js', 'api/paystack/initialize.js', 'api/paystack/verify.js',
  'api/paystack/webhook.js', 'assets/paystack-checkout.js', 'assets/payment.js', 'pay.html', 'payment-return.html'];
for (const f of files) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  assert.ok(!/sk_(test|live)_[A-Za-z0-9]{8,}/.test(s), f + ' contains a secret key');
  assert.ok(!/pk_(test|live)_[A-Za-z0-9]{8,}/.test(s), f + ' contains a public key value');
}
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(!home.includes('Pay with Paystack'), 'homepage must not gain pricing/checkout');
const cv = fs.readFileSync(path.join(root, 'cv-studio.html'), 'utf8');
assert.ok(cv.includes('value="combined"') && cv.includes('₦10,000'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/bundles/manifest.json'), 'utf8'));
assert.ok(manifest['cv-studio.html'].js.files.includes('assets/paystack-checkout.js'));
const sql = fs.readFileSync(path.join(root, 'supabase/006_paystack_test.sql'), 'utf8');
assert.ok(sql.includes('cv_combined') && sql.includes('1000000'));
console.log('Paystack tests passed: catalog, test-mode guard, signature, validation, manual approval, no keys in code');
