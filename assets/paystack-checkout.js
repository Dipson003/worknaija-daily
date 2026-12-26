/* Shared Paystack TEST checkout starter. No keys in the browser: the server
   creates the hosted checkout from the Supabase payment record. */
(function () {
  'use strict';
  function start(reference, email) {
    try { sessionStorage.setItem('worknaijaPayment', JSON.stringify({ reference: reference, email: email })); } catch (e) {}
    return fetch('/api/paystack/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: reference, email: email })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.authorizationUrl) {
          throw new Error(data.error || 'Paystack test checkout is not available yet. No payment was taken.');
        }
        window.location.href = data.authorizationUrl;
        return data;
      });
    });
  }
  window.WorkNaijaPaystack = { start: start };
})();
