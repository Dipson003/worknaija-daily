'use strict';
/* POST /api/paystack/initialize {reference, email}
   Starts hosted Paystack TEST checkout for an existing pending Supabase
   payment record. Amount/purpose always come from the database row and the
   server catalog, never from the browser. */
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
    if (!payment) return P.json(res, 404, { error: 'Payment record not found. Check the reference WorkNaija gave you.' });
    if (email !== P.clean(payment.payer_email).toLowerCase()) return P.json(res, 403, { error: 'Email does not match this payment record.' });
    const catalogError = P.checkCatalog(payment);
    if (catalogError) return P.json(res, 409, { error: catalogError });
    if (payment.status !== 'pending') return P.json(res, 409, { error: 'This payment is ' + payment.status + ' and cannot be paid again.' });
    if (P.alreadyPaid(payment)) return P.json(res, 200, { ok: true, alreadyPaid: true, payment: P.publicPayment(payment),
      message: 'Payment already recorded. WorkNaija manual approval is the next step.' });

    /* Featured: listing must be approved/published before any payment. */
    if (payment.purpose === 'featured_job') {
      if (!payment.job_id) return P.json(res, 409, { error: 'Featured payment is not linked to a job. Contact WorkNaija.' });
      const jobs = await P.sb(cfg, 'jobs?select=id,status,title&id=eq.' + encodeURIComponent(payment.job_id) + '&limit=1');
      const job = jobs && jobs[0];
      if (!job || !['approved', 'published'].includes(job.status)) {
        return P.json(res, 409, { error: 'Do not pay yet. WorkNaija must first approve the listing, then confirm Featured duration and refund terms in writing.' });
      }
    }

    const attempt = P.attemptReference(payment.reference);
    const txn = await P.paystack(cfg, '/transaction/initialize', { method: 'POST', body: {
      email,
      amount: Number(payment.amount_kobo),
      currency: 'NGN',
      reference: attempt,
      callback_url: cfg.site + '/payment-return?payment=' + encodeURIComponent(payment.reference),
      metadata: { payment_id: payment.id, payment_reference: payment.reference,
        purpose: payment.purpose, mode: 'test', manual_approval: true }
    } });
    await P.sb(cfg, 'payments?id=eq.' + encodeURIComponent(payment.id) + '&status=eq.pending', {
      method: 'PATCH', body: {
        provider: 'paystack',
        provider_reference: attempt,
        metadata: Object.assign({}, payment.metadata || {}, {
          method: 'paystack_test_manual_approval', paystack_status: 'initialized',
          paystack_reference: attempt, manual_approval: 'awaiting_payment' })
      } });
    return P.json(res, 200, { ok: true, mode: 'test',
      authorizationUrl: txn.authorization_url, accessCode: txn.access_code,
      payment: P.publicPayment(payment) });
  } catch (err) {
    return P.json(res, 502, { error: 'Checkout could not be started. No payment was taken. ' + (err.message || '') });
  }
};
