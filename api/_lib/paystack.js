'use strict';
/* WorkNaija Daily Paystack TEST integration.
   Server only. Secrets come from Vercel env, never code or browser.
   Manual approval rule: a successful Paystack test payment is recorded on
   the existing Supabase payments row (paid_at + metadata), but status stays
   'pending'. Only Owner/Admin approval in Admin starts the service or the
   Featured placement (existing apply_payment_approval trigger). */
const crypto = require('crypto');

const PRODUCTS = {
  cv_premium: { label: 'Premium CV rewrite', amountKobo: 300000 },
  cv_application_pack: { label: 'Application Pack', amountKobo: 500000 },
  cv_interview_prep: { label: 'Interview Prep', amountKobo: 750000 },
  cv_combined: { label: 'Application Pack + Interview Prep', amountKobo: 1000000 },
  featured_job: { label: 'Featured reach', amountKobo: 1500000 }
};

const clean = v => (typeof v === 'string' ? v.trim() : '');
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');

function config(env) {
  const e = env || process.env;
  const mode = clean(e.PAYSTACK_MODE).toLowerCase();
  const secret = clean(e.PAYSTACK_SECRET_KEY);
  const pub = clean(e.PAYSTACK_PUBLIC_KEY);
  const supabaseUrl = (clean(e.SUPABASE_URL) || clean(e.NEXT_PUBLIC_SUPABASE_URL)).replace(/\/$/, '');
  const serviceKey = clean(e.SUPABASE_SERVICE_ROLE_KEY);
  const site = (clean(e.NEXT_PUBLIC_SITE_URL) || clean(e.SITE_URL) || 'https://worknaija-daily.vercel.app').replace(/\/$/, '');
  const problems = [];
  if (mode !== 'test') problems.push('PAYSTACK_MODE must be test');
  if (!secret.startsWith('sk_test_')) problems.push('PAYSTACK_SECRET_KEY must be a test secret key (sk_test_...)');
  if (pub && !pub.startsWith('pk_test_')) problems.push('PAYSTACK_PUBLIC_KEY must be a test public key (pk_test_...)');
  if (!/^https:\/\//.test(supabaseUrl)) problems.push('SUPABASE_URL missing');
  if (!serviceKey) problems.push('SUPABASE_SERVICE_ROLE_KEY missing');
  return { mode, secret, pub, supabaseUrl, serviceKey, site, configured: problems.length === 0, problems };
}

function signatureValid(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function attemptReference(paymentReference) {
  return paymentReference + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

async function sb(cfg, path, options) {
  const res = await fetch(cfg.supabaseUrl + '/rest/v1/' + path, {
    method: (options && options.method) || 'GET',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: 'Bearer ' + cfg.serviceKey,
      'Content-Type': 'application/json',
      Prefer: (options && options.prefer) || 'return=representation'
    },
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) {
    const err = new Error('Supabase request failed (' + res.status + ')');
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

async function paystack(cfg, path, options) {
  const res = await fetch('https://api.paystack.co' + path, {
    method: (options && options.method) || 'GET',
    headers: { Authorization: 'Bearer ' + cfg.secret, 'Content-Type': 'application/json' },
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.status !== true) {
    const err = new Error((data && data.message) || ('Paystack request failed (' + res.status + ')'));
    err.status = res.status; err.data = data;
    throw err;
  }
  return data.data;
}

async function findPayment(cfg, reference) {
  const rows = await sb(cfg, 'payments?select=*&reference=eq.' + encodeURIComponent(reference) + '&limit=1');
  return rows && rows[0] ? rows[0] : null;
}
async function findByProviderReference(cfg, reference) {
  let rows = await sb(cfg, 'payments?select=*&provider_reference=eq.' + encodeURIComponent(reference) + '&limit=1');
  if (rows && rows[0]) return rows[0];
  return findPayment(cfg, reference);
}

function checkCatalog(payment) {
  const product = PRODUCTS[payment.purpose];
  if (!product) return 'This payment purpose is not payable online.';
  if (Number(payment.amount_kobo) !== product.amountKobo || payment.currency !== 'NGN') {
    return 'Payment amount does not match the published price. Contact WorkNaija before paying.';
  }
  return null;
}
const alreadyPaid = p => Boolean(p && (p.paid_at || (p.metadata && p.metadata.paystack_status === 'success')));

/* Record a verified Paystack success exactly once. Status stays pending for
   manual Owner/Admin approval. Returns {payment, alreadyRecorded}. */
async function recordSuccess(cfg, payment, txn) {
  if (alreadyPaid(payment) || payment.status === 'approved') {
    return { payment, alreadyRecorded: true };
  }
  const metadata = Object.assign({}, payment.metadata || {}, {
    method: 'paystack_test_manual_approval',
    paystack_status: 'success',
    paystack_reference: txn.reference,
    paystack_transaction_id: txn.id || null,
    paystack_channel: txn.channel || null,
    paystack_paid_at: txn.paid_at || new Date().toISOString(),
    manual_approval: 'awaiting_owner_admin'
  });
  /* Conditional update: only the first webhook/verify wins. */
  const rows = await sb(cfg,
    'payments?id=eq.' + encodeURIComponent(payment.id) + '&status=eq.pending&paid_at=is.null',
    { method: 'PATCH', body: {
      provider: 'paystack',
      provider_reference: txn.reference,
      paid_at: txn.paid_at || new Date().toISOString(),
      metadata
    } });
  if (rows && rows[0]) return { payment: rows[0], alreadyRecorded: false };
  const fresh = await findPayment(cfg, payment.reference);
  return { payment: fresh || payment, alreadyRecorded: true };
}

function validateTransaction(payment, txn) {
  if (!txn || txn.status !== 'success') return 'Payment is not successful yet.';
  if (txn.domain && txn.domain !== 'test') return 'Only Paystack test transactions are accepted.';
  if (Number(txn.amount) !== Number(payment.amount_kobo)) return 'Paid amount does not match the payment record.';
  if ((txn.currency || 'NGN') !== 'NGN') return 'Paid currency does not match the payment record.';
  const email = txn.customer && clean(txn.customer.email).toLowerCase();
  if (email && email !== clean(payment.payer_email).toLowerCase()) return 'Payer email does not match the payment record.';
  const meta = txn.metadata || {};
  if (meta.payment_id && meta.payment_id !== payment.id) return 'Transaction does not belong to this payment record.';
  return null;
}

function publicPayment(payment) {
  const product = PRODUCTS[payment.purpose] || {};
  return {
    reference: payment.reference,
    purpose: payment.purpose,
    label: product.label || payment.purpose,
    amountKobo: Number(payment.amount_kobo),
    currency: payment.currency,
    status: payment.status,
    paid: alreadyPaid(payment),
    manualApproval: payment.status === 'approved' ? 'approved'
      : alreadyPaid(payment) ? 'awaiting_owner_admin' : 'not_paid',
    mode: 'test'
  };
}

function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(status).json(body);
}

module.exports = { PRODUCTS, clean, validEmail, config, signatureValid, attemptReference,
  sb, paystack, findPayment, findByProviderReference, checkCatalog, alreadyPaid,
  recordSuccess, validateTransaction, publicPayment, json };
