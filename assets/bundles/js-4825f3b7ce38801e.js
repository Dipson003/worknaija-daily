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

;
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

;
/* WorkNaija advanced bottom navigation.
   One consistent dock everywhere: Jobs, Saved, CV, Interview.
   Real SVG icons, sliding active pill, saved-count badge.
   Stores nothing; reads only the saved-jobs list already on device. */
(function () {
  var nav = document.querySelector('.mobileBottomNav');
  if (!nav) return;

  var ICONS = {
    jobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="wnFill" x="3" y="7.5" width="18" height="12.5" rx="2.5" fill="none"/><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5"/><path d="M3 13h18"/></svg>',
    saved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="wnFill" fill="none" d="M12 20.3 4.7 13a4.9 4.9 0 1 1 7.3-6.2A4.9 4.9 0 1 1 19.3 13Z"/></svg>',
    cv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="wnFill" fill="none" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13.5h6M9 17h4"/></svg>',
    interview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="wnFill" x="9" y="3" width="6" height="11" rx="3" fill="none"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/></svg>'
  };

  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page === '') page = 'index.html';
  /* Server pages (/jobs/<slug>, /category/<slug>, /location/<slug>)
     count as Jobs, same dock and active pill as the homepage. */
  if (/^\/(jobs?|category|location)\//.test(location.pathname)) page = 'job.html';
  var onHome = page === 'index.html';

  var ITEMS = [
    { key: 'jobs', label: 'Jobs', href: onHome ? '#jobs' : '/#jobs', pages: ['index.html', 'find-jobs.html', 'job.html', 'job', 'find-jobs', ''] },
    { key: 'saved', label: 'Saved', href: '/alerts', pages: ['alerts.html', 'alerts'] },
    { key: 'cv', label: 'CV', href: '/cv-studio', pages: ['cv-studio.html', 'cv-studio'] },
    { key: 'interview', label: 'Interview', href: '/prepare-interview', pages: ['prepare-interview.html', 'prepare-interview'] }
  ];

  var savedCount = 0;
  try {
    var saved = [].concat(JSON.parse(localStorage.getItem('worknaijaSavedJobs') || '[]'),JSON.parse(localStorage.getItem('wn-saved') || '[]'));
    savedCount = new Set(saved.map(String)).size;
  } catch (e) { savedCount = 0; }

  nav.classList.add('wnDock');
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = '<span class="wnDockPill" aria-hidden="true"></span>' + ITEMS.map(function (item) {
    var current = item.pages.indexOf(page) !== -1;
    var badge = item.key === 'saved' && savedCount > 0
      ? '<span class="wnDockBadge" aria-label="' + savedCount + ' saved jobs">' + (savedCount > 9 ? '9+' : savedCount) + '</span>' : '';
    return '<a href="' + item.href + '" data-wn-key="' + item.key + '"' +
      (current ? ' class="wnCurrent" aria-current="page"' : '') + '>' +
      '<span class="wnDockIcon">' + ICONS[item.key] + badge + '</span>' +
      '<span class="wnDockLabel">' + item.label + '</span></a>';
  }).join('');

  var pill = nav.querySelector('.wnDockPill');
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));

  function movePill(link, animate) {
    if (!link) { pill.classList.remove('wnOn'); return; }
    if (!animate) pill.classList.add('wnNoAnim');
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    pill.classList.add('wnOn');
    if (!animate) requestAnimationFrame(function () { pill.classList.remove('wnNoAnim'); });
  }

  function currentLink() { return nav.querySelector('a.wnCurrent'); }

  function place() { movePill(currentLink(), false); }
  place();
  window.addEventListener('resize', place);
  window.addEventListener('orientationchange', function () { setTimeout(place, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  links.forEach(function (link) {
    link.addEventListener('click', function () {
      links.forEach(function (l) { l.classList.remove('wnCurrent', 'wnPop'); });
      link.classList.add('wnCurrent', 'wnPop');
      movePill(link, true);
    });
  });
})();

