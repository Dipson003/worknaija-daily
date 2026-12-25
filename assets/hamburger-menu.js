/* Functioning hamburger menu: toggle, close button, link click,
   outside click, Escape, and resize past the mobile breakpoint.
   Runs after app.js and replaces its bare class toggle so
   aria-expanded, the icon and focus stay truthful. */
(function () {
  var btn = document.getElementById('menu');
  var nav = document.getElementById('mainNav');
  if (!btn || !nav) return;
  var closeBtn = document.getElementById('menuClose');

  function isOpen() { return nav.classList.contains('open'); }
  function setOpen(open, refocus) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    btn.textContent = open ? '×' : '☰';
    if (open && closeBtn) closeBtn.focus();
    if (!open && refocus) btn.focus();
  }

  btn.onclick = function () { setOpen(!isOpen(), false); };
  if (closeBtn) closeBtn.onclick = function () { setOpen(false, true); };
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false, false); });
  });
  document.addEventListener('click', function (e) {
    if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) setOpen(false, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 820 && isOpen()) setOpen(false, false);
  });
})();
