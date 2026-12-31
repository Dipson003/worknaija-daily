/* Homepage Labour News carousel: one weekly story, max 4 slides. */
(function () {
  'use strict';
  var root = document.getElementById('labourCarousel');
  if (!root) return;
  var track = document.getElementById('labourSlides');
  var dotsBox = document.getElementById('labourDots');
  var pauseBtn = document.getElementById('labourPause');
  var prevBtn = document.getElementById('labourPrev');
  var nextBtn = document.getElementById('labourNext');
  var stories = [];
  var index = 0, timer = null, paused = false;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nice(v) {
    if (!v) return '';
    var d = new Date(String(v).slice(0, 10) + 'T00:00:00Z');
    return isNaN(d) ? String(v) : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  function graph(story) {
    var data = (story.chart || []).slice(0, 5);
    if (story.heroImage) return '<img src="' + esc(story.heroImage) + '" alt="" loading="lazy" decoding="async">';
    if (!data.length) return '';
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.value) || 0; }).concat([1]));
    var y = 4, rows = data.map(function (d, i) {
      var words = String(d.label || '').split(/\s+/), lines = [''];
      words.forEach(function (word) { var last = lines.length - 1; if ((lines[last] + ' ' + word).trim().length > 34 && lines[last]) lines.push(word); else lines[last] = (lines[last] + ' ' + word).trim(); });
      var bw = Math.max(10, Math.round(520 * (Number(d.value) || 0) / max));
      var fill = i === data.length - 1 ? '#1d4a36' : '#c07f1d';
      var label = lines.map(function (line, j) { return '<tspan x="0" dy="' + (j ? 22 : 0) + '">' + esc(line) + '</tspan>'; }).join('');
      var out = '<text x="0" y="' + (y + 17) + '" style="font:600 18px Inter,Arial,sans-serif;fill:#243044">' + label + '</text>' +
        '<text x="0" y="' + (y + 17 + lines.length * 22) + '" style="font:800 19px Inter,Arial,sans-serif;fill:#132238">' + esc(d.display) + '</text>' +
        '<rect x="0" y="' + (y + 26 + lines.length * 22) + '" width="' + bw + '" height="16" rx="8" fill="' + fill + '"></rect>';
      y += 52 + lines.length * 22; return out;
    }).join(''), h = y + 6;
    return '<svg viewBox="0 0 520 ' + h + '" role="img" aria-label="' + esc(story.graphCaption || story.title) + '">' + rows + '</svg>';
  }
  function render() {
    if (!stories.length) { root.hidden = true; return; }
    root.hidden = false;
    track.innerHTML = stories.map(function (s, i) {
      return '<article class="labourSlide' + (i === index ? ' active' : '') + '" aria-hidden="' + (i !== index) + '">' +
        '<a class="labourSlideGraph" href="/labour-news/' + encodeURIComponent(s.slug) + '" aria-label="Read: ' + esc(s.title) + '" tabindex="' + (i === index ? '0' : '-1') + '">' + graph(s) + '</a>' +
        '<div class="labourSlideText"><p class="lnMeta"><span>' + esc(s.category) + '</span> · ' + esc(nice(s.publishedAt)) + '</p>' +
        '<h3><a href="/labour-news/' + encodeURIComponent(s.slug) + '" tabindex="' + (i === index ? '0' : '-1') + '">' + esc(s.title) + '</a></h3>' +
        '<p>' + esc(s.summary) + '</p><a class="lnRead" href="/labour-news/' + encodeURIComponent(s.slug) + '" tabindex="' + (i === index ? '0' : '-1') + '">Read story →</a></div></article>';
    }).join('');
    dotsBox.innerHTML = stories.map(function (s, i) {
      return '<button type="button" class="' + (i === index ? 'active' : '') + '" data-labour-dot="' + i + '" aria-label="Show story ' + (i + 1) + ': ' + esc(s.title) + '" aria-current="' + (i === index) + '"></button>';
    }).join('');
    dotsBox.querySelectorAll('[data-labour-dot]').forEach(function (b) {
      b.addEventListener('click', function () { go(Number(b.dataset.labourDot)); restart(); });
    });
    var single = stories.length < 2;
    [prevBtn, nextBtn, pauseBtn].forEach(function (b) { if (b) b.hidden = single; });
    dotsBox.hidden = single;
  }
  function go(next) { index = (next + stories.length) % stories.length; render(); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function start() {
    stop();
    if (paused || reduced || stories.length < 2 || document.hidden) return;
    timer = setInterval(function () { go(index + 1); }, 6000);
  }
  function restart() { start(); }
  function setPaused(value) {
    paused = value;
    if (pauseBtn) { pauseBtn.textContent = paused ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-pressed', String(paused)); }
    start();
  }
  if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); restart(); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); restart(); });
  if (pauseBtn) pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  document.addEventListener('visibilitychange', start);
  var touchX = null;
  root.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; stop(); }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (touchX == null) return;
    var dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
    start();
  }, { passive: true });
  if (reduced && pauseBtn) { paused = true; pauseBtn.textContent = 'Play'; pauseBtn.setAttribute('aria-pressed', 'true'); }

  fetch('/api/labour-news', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      stories = ((data && data.stories) || []).slice(0, window.matchMedia && window.matchMedia('(max-width:680px)').matches ? 1 : 4);
      index = 0; render(); start();
    })
    .catch(function () { /* static fallback slide in the page stays visible */ });
})();
