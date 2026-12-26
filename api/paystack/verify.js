'use strict';
/* POST /api/paystack/verify {reference, email}
   Server-side verification after callback. Records success once; status
   stays pending until Owner/Admin manual approval. */
const P = require('../_lib/paystack');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return P.json(res, 405, { error: 'Method not allowed' }); }
  const cfg = P.config();
  if (!cfg.configured) return P.json(res, 503, { error: 'Paystack test checkout is not switched on yet.', mode: 'test' });
  const body = req.body || {};
  const reference = P.clean(body.reference);
  const email = P.clean(body.email).toLowerCase();
  if (!reference || !P.validEmail(email)) return P.json(res, 400, { error: 'Payment reference and a valid email are required.' });
  try {
    const payment = await P.findPayment(cfg, reference);
    if (!payment) return P.json(res, 404, { error: 'Payment record not found.' });
    if (email !== P.clean(payment.payer_email).toLowerCase()) return P.json(res, 403, { error: 'Email does not match this payment record.' });
    if (P.alreadyPaid(payment) || payment.status === 'approved') {
      return P.json(res, 200, { ok: true, alreadyRecorded: true, payment: P.publicPayment(payment) });
    }
    if (!payment.provider_reference) {
      return P.json(res, 200, { ok: true, paid: false, payment: P.publicPayment(payment),
        message: 'No Paystack checkout has been started for this record yet.' });
    }
    const txn = await P.paystack(cfg, '/transaction/verify/' + encodeURIComponent(payment.provider_reference));
    const invalid = P.validateTransaction(payment, txn);
    if (invalid) return P.json(res, 200, { ok: true, paid: false, payment: P.publicPayment(payment), message: invalid });
    const recorded = await P.recordSuccess(cfg, payment, txn);
    return P.json(res, 200, { ok: true, paid: true, alreadyRecorded: recorded.alreadyRecorded,
      payment: P.publicPayment(recorded.payment),
      message: 'Test payment recorded. WorkNaija manual approval is the next step before work or placement starts.' });
  } catch (err) {
    return P.json(res, 502, { error: 'Payment could not be verified yet. Keep your reference and try again. ' + (err.message || '') });
  }
};
