/* Reliable scam-report navigation.
   Production uses Vercel clean URLs, so report links go straight to
   /scam-checker#report instead of /scam-checker.html#report. The extra
   redirect from the .html URL can lose the #report fragment on some
   mobile browsers, landing people at the top of the checker or making
   the tap look dead. Local/preview copies still resolve to the sibling
   scam-checker.html file so the preview remains clickable. */
(function () {
  function reportUrl() {
    var path = window.location.pathname || '';
    var isFilePreview = window.location.protocol === 'file:' || /\.html$/i.test(path) || path.indexOf('/worknaija-daily-preview/') !== -1;
    return isFilePreview ? 'scam-checker.html#report' : '/scam-checker#report';
  }

  function goToReport(event) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.location.assign(reportUrl());
  }

  document.querySelectorAll('a[data-report-link], a.footerReport').forEach(function (link) {
    link.setAttribute('href', reportUrl());
    link.addEventListener('click', goToReport);
  });

  function showReportSection() {
    if (window.location.hash !== '#report') return;
    var target = document.getElementById('report');
    if (!target) return;
    target.classList.add('reportTarget');
    target.setAttribute('tabindex', '-1');
    window.setTimeout(function () {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }, 60);
    window.setTimeout(function () { target.classList.remove('reportTarget'); }, 2600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showReportSection);
  } else {
    showReportSection();
  }
  window.addEventListener('load', showReportSection);
  window.addEventListener('hashchange', showReportSection);
})();
