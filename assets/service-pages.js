/* WorkNaija service pages: clean stagger reveal. Nothing entered is sent or stored. */
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.ivPanel,.pack,.cvPageMain .panel,.postJobMain .panel,.sideCard,.eligCard,.applyCard,.loginPanel,.similarJobs .job,.similarJobs article';
  var seen = new WeakSet();
  var io = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('spIn'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }) : null;

  function tag(root) {
    var nodes = (root || document).querySelectorAll(SEL);
    nodes.forEach(function (el, i) {
      if (seen.has(el)) return;
      seen.add(el);
      if (!io) return;
      el.classList.add('spReveal');
      el.style.transitionDelay = Math.min(i % 6, 5) * 55 + 'ms';
      io.observe(el);
      /* safety: never leave content hidden */
      setTimeout(function () { el.classList.add('spIn'); }, 1600);
    });
  }
  tag(document);
  /* job detail renders dynamically after fetch */
  if ('MutationObserver' in window) {
    var mo = new MutationObserver(function () { tag(document); });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 12000);
  }
})();
