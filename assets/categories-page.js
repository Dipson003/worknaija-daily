/* WorkNaija Daily /categories page: all 23 categories, live counts.
   Each card opens that category's own page. Design matches the
   homepage category cards. */
(function () {
  var grid = document.getElementById('allCategoryGrid');
  if (!grid) return;
  var cats = window.WORKNAIJA_CATEGORIES || [];
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var slugify = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); };
  var expired = function (j) { return Boolean(j.deadline && new Date(String(j.deadline).slice(0, 10) + 'T23:59:59+01:00') < new Date()); };
  function render(jobs) {
    var live = (jobs || []).filter(function (j) { return !expired(j); });
    grid.innerHTML = cats.map(function (c) {
      var n = live.filter(function (j) { return j.category === c.name; }).length;
      return '<a class="cat" href="/category/' + slugify(c.name) + '" aria-label="Show ' + esc(c.name) + ' jobs">' +
        '<span class="catText"><b>' + esc(c.name) + '</b>' +
        '<span class="catCount">' + (n ? n + ' checked listing' + (n === 1 ? '' : 's') : 'No live listing yet') + '</span>' +
        '<small>' + esc(c.desc || '') + '</small></span></a>';
    }).join('');
  }
  render(window.WORKNAIJA_JOBS || []);
  var db = window.WorkNaijaSupabase || null;
  if (db && db.fetchPublishedJobs) {
    db.fetchPublishedJobs().then(function (jobs) { if (jobs && jobs.length) render(jobs); }).catch(function () { /* keep checked listings */ });
  }
})();
