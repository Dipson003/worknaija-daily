/* Pay + payment-return pages. Reference/email only; amount comes from server. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var menu = $('#menu');
  if (menu) menu.onclick = function () {
    var nav = document.querySelector('header nav');
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  };
  var params = new URLSearchParams(location.search);
  var stored = {};
  try { stored = JSON.parse(sessionStorage.getItem('worknaijaPayment') || '{}'); } catch (e) {}

  var payForm = $('#payForm');
  if (payForm) {
    $('#payReference').value = params.get('reference') || stored.reference || '';
    $('#payEmail').value = params.get('email') || stored.email || '';
    payForm.onsubmit = function (e) {
      e.preventDefault();
      var msg = $('#payMsg'), button = $('#paySubmit');
      button.disabled = true;
      msg.textContent = 'Opening secure Paystack test checkout…';
      window.WorkNaijaPaystack.start($('#payReference').value.trim(), $('#payEmail').value.trim())
        .catch(function (err) { msg.textContent = err.message; button.disabled = false; });
    };
  }

  var verifyForm = $('#verifyForm');
  if (verifyForm) {
    $('#verifyReference').value = params.get('payment') || stored.reference || '';
    $('#verifyEmail').value = stored.email || '';
    var run = function () {
      var msg = $('#verifyMsg');
      var reference = $('#verifyReference').value.trim();
      var email = $('#verifyEmail').value.trim();
      if (!reference || !email) { msg.textContent = 'Add the payment reference and the email used for the request.'; return; }
      msg.textContent = 'Checking the payment with Paystack…';
      fetch('/api/paystack/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: reference, email: email })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || 'Verification failed.');
          if (data.payment && data.payment.manualApproval === 'approved') {
            msg.textContent = 'Payment approved by WorkNaija. Reference ' + data.payment.reference + '.';
          } else if (data.paid || (data.payment && data.payment.paid)) {
            msg.textContent = 'Test payment recorded for ' + data.payment.label + ' (reference ' + data.payment.reference + '). WorkNaija manual approval is next; work or Featured placement starts only after that approval.';
          } else {
            msg.textContent = data.message || 'Payment not confirmed yet. If you just paid, wait a moment and check again.';
          }
        });
      }).catch(function (err) { msg.textContent = err.message; });
    };
    verifyForm.onsubmit = function (e) { e.preventDefault(); run(); };
    if ($('#verifyReference').value && $('#verifyEmail').value) run();
  }
})();
