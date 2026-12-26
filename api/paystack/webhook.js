'use strict';
/* POST /api/paystack/webhook
   Verifies x-paystack-signature (HMAC SHA512 of the raw body) before any
   processing. charge.success is recorded idempotently; manual Owner/Admin
   approval still starts the service or Featured placement. */
const P = require('../_lib/paystack');

function rawBody(req) {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (typeof req.body === 'string') return Promise.resolve(Buffer.from(req.body));
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return P.json(res, 405, { error: 'Method not allowed' }); }
  const cfg = P.config();
  if (!cfg.configured) return P.json(res, 503, { error: 'Paystack test webhook is not switched on yet.' });
  let raw;
  try { raw = await rawBody(req); } catch (e) { return P.json(res, 400, { error: 'Unreadable body' }); }
  const signature = req.headers['x-paystack-signature'];
  if (!P.signatureValid(raw, signature, cfg.secret)) return P.json(res, 401, { error: 'Invalid signature' });
  let event;
  try { event = JSON.parse(raw.toString('utf8')); } catch (e) { return P.json(res, 400, { error: 'Invalid JSON' }); }
  if (!event || event.event !== 'charge.success' || !event.data) {
    return P.json(res, 200, { ok: true, ignored: event && event.event ? event.event : 'unknown' });
  }
  try {
    const txn = event.data;
    const payment = await P.findByProviderReference(cfg, P.clean(txn.reference));
    if (!payment) return P.json(res, 200, { ok: true, ignored: 'unknown_reference' });
    const invalid = P.validateTransaction(payment, txn);
    if (invalid) return P.json(res, 200, { ok: true, ignored: 'validation_failed', message: invalid });
    const recorded = await P.recordSuccess(cfg, payment, txn);
    return P.json(res, 200, { ok: true, alreadyRecorded: recorded.alreadyRecorded,
      reference: payment.reference, manualApproval: 'awaiting_owner_admin' });
  } catch (err) {
    /* 500 makes Paystack retry; recording is idempotent. */
    return P.json(res, 500, { error: 'Webhook processing failed; retry expected.' });
  }
}
handler.config = { api: { bodyParser: false } };
module.exports = handler;
