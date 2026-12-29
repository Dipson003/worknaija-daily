/* WorkNaija experience levels: Entry (0-1 year), Experienced junior
   (2 years), Mid level (3-4), Senior (5+ or senior/lead/head scope).
   A stored Admin level wins, except a stored Entry is raised to
   Experienced junior when the advert itself states a 2-year minimum,
   so education is never confused with experience. */
(function (root) {
  'use strict';
  var LABELS = { entry: 'Entry level', 'experienced-junior': 'Experienced junior', mid: 'Mid level', senior: 'Senior' };
  function stored(job) {
    var v = String((job && (job.experienceLevel || job.experience_level || job.level)) || '').toLowerCase().trim();
    if (v === 'experienced-junior' || v === 'experienced junior') return 'experienced-junior';
    if (v === 'entry' || v === 'entry level' || v === 'junior') return 'entry';
    if (v === 'mid' || v === 'mid level' || v === 'mid-level' || v === 'middle') return 'mid';
    if (v === 'senior' || v === 'executive') return 'senior';
    return '';
  }
  function listText(v) { return Array.isArray(v) ? v.join(' ') : String(v || ''); }
  function minimumYears(text) {
    var words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
    var t = ' ' + text.toLowerCase().replace(/[–—]/g, '-').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=\s*(?:-|to|years?|yrs?))/g,function(w){return words[w];}) + ' ';
    if (/phd awarded within/.test(t)) return null;
    var range = t.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)/);
    if (range) return Number(range[1]);
    var nums = [];
    var re = /(?:minimum|min\.?|at least|over|more than)?\s*(\d+)\s*(?:\+|years?|yrs?)/g;
    var m;
    while ((m = re.exec(t))) nums.push(Number(m[1]));
    return nums.length ? Math.min.apply(null, nums) : null;
  }
  function classify(job) {
    job = job || {};
    var fixed = stored(job);
    if (fixed) {
      if (fixed === 'entry') {
        var stated = minimumYears(String(job.experience || ''));
        if (stated !== null && stated >= 2 && stated < 3) return 'experienced-junior';
        if (stated !== null && stated >= 3 && stated < 5) return 'mid';
        if (stated !== null && stated >= 5) return 'senior';
      }
      return fixed;
    }
    var title = String(job.title || '').toLowerCase();
    var experience = String(job.experience || '');
    var detail = [experience, listText(job.requirements), listText(job.qualifications)].join(' ');
    var all = (title + ' ' + detail).toLowerCase();
    if (/postdoctoral|research associate|graphic designer|pharmacist|data engineer/.test(title)) return 'mid';
    if (/sales personnel|customer service representative/.test(title) && /proven|two to three|2\s*(?:-|to)\s*3/.test(all)) return 'mid';
    if (/senior|head of|director|chief|superintendent|mid-senior|senior-level|staff or lead/.test(all) && !/process lead/.test(title)) return 'senior';
    var years = minimumYears(detail);
    if (years !== null) {
      if (years >= 5) return 'senior';
      if (years >= 3) return 'mid';
      if (years >= 2) return 'experienced-junior';
      return 'entry';
    }
    if (/intern|trainee|junior|assistant|cleaner|steward|security guard|generator operator|officer ii|field sales|pos field|bedroom steward/.test(title)) return 'entry';
    if (/manager|coordinator|specialist|engineer|designer|teacher|officer|associate|executive|scientist|coach|advisor/.test(title)) return 'mid';
    return 'mid';
  }
  function label(jobOrLevel) {
    var level = typeof jobOrLevel === 'string' ? stored({ level: jobOrLevel }) : classify(jobOrLevel);
    return LABELS[level] || LABELS.mid;
  }
  var api = { classify: classify, label: label, labels: LABELS, values: ['entry', 'experienced-junior', 'mid', 'senior'] };
  root.WN_LEVEL = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
