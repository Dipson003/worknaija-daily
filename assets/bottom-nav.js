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
    { key: 'jobs', label: 'Jobs', href: '/jobs', pages: ['index.html', 'find-jobs.html', 'job.html', 'job', 'find-jobs', 'jobs', 'categories', 'tools', ''] },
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

/* Clean URLs (26 Dec 2026): homepage sections live at /jobs, /categories
   and /tools instead of /#jobs-style hash links. Same design and sections;
   only the address bar changes. Old hash links still work: they scroll to
   the section, then the URL is rewritten clean. Functional deep links
   (#instant-match, #practice, #report) open first, then the hash is
   stripped so shared/copied links stay clean. */
(function () {
  var SECTIONS = { '/jobs': 'jobs', '/categories': 'categories', '/tools': 'roadmap-tools' };
  var HASH_CLEAN = { jobs: '/jobs', categories: '/categories', 'roadmap-tools': '/tools', home: '/', trust: '/verification', legal: '/privacy' };
  function scrollToId(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    return true;
  }
  function cleanPath() { return location.pathname + location.search; }
  /* Arrived on a clean section URL: scroll to that homepage section.
     Repeat once after async listings render so position holds. */
  var sectionId = SECTIONS[location.pathname];
  if (sectionId && document.getElementById(sectionId)) {
    setTimeout(function () { scrollToId(sectionId, false); }, 30);
    setTimeout(function () { scrollToId(sectionId, false); }, 650);
  }
  /* Arrived on an old hash link: honour it, then rewrite clean. */
  if (location.hash.length > 1) {
    var hash = location.hash.slice(1);
    setTimeout(function () {
      if (HASH_CLEAN[hash] && document.getElementById(hash)) {
        scrollToId(hash, false);
        history.replaceState(null, '', HASH_CLEAN[hash] + location.search);
      } else if (document.getElementById(hash)) {
        scrollToId(hash, false);
        history.replaceState(null, '', cleanPath());
      }
    }, 700);
  }
  /* Same-page clean-section and anchor clicks: scroll, no hash, no reload. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute('href') || '';
    if (SECTIONS[href] && document.getElementById(SECTIONS[href])) {
      e.preventDefault();
      history.pushState(null, '', href);
      scrollToId(SECTIONS[href], true);
      return;
    }
    if (href.charAt(0) === '#' && href.length > 1 && document.getElementById(href.slice(1))) {
      e.preventDefault();
      scrollToId(href.slice(1), true);
      if (location.hash) history.replaceState(null, '', cleanPath());
    }
  });
})();
