/* WorkNaija Application Tracker: no login, device only.
   Extends Saved Jobs. Storage: worknaijaTrackerV1 plus the existing
   saved keys (worknaijaSavedJobs / wn-saved) kept in sync for hearts/dock. */
(function (root) {
  'use strict';
  var STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
  var LABELS = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' };

  function cleanItem(raw, fallbackStage) {
    raw = raw || {};
    var stage = STAGES.indexOf(raw.stage) >= 0 ? raw.stage : (fallbackStage || 'saved');
    var item = { stage: stage, notes: String(raw.notes || ''), deadline: String(raw.deadline || ''),
      addedAt: raw.addedAt || null, updatedAt: raw.updatedAt || null };
    if (raw.external && typeof raw.external === 'object') {
      item.external = { title: String(raw.external.title || ''), company: String(raw.external.company || ''),
        location: String(raw.external.location || ''), category: String(raw.external.category || ''),
        url: String(raw.external.url || '') };
    }
    return item;
  }
  /* Merge existing saved ids (both old keys) into tracker items.
     Existing tracker entries keep their stage/notes; new saved ids enter as Saved. */
  function mergeSaved(items, savedIds) {
    var out = {};
    Object.keys(items || {}).forEach(function (id) { out[String(id)] = cleanItem(items[id]); });
    (savedIds || []).forEach(function (id) {
      id = String(id);
      if (!out[id]) out[id] = cleanItem({}, 'saved');
    });
    return out;
  }
  function stageCounts(items) {
    var counts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    Object.keys(items || {}).forEach(function (id) { counts[cleanItem(items[id]).stage]++; });
    return counts;
  }
  function lagosToday(now) {
    return (now || new Date()).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
  }
  function deadlineDiffDays(deadline, now) {
    if (!deadline) return null;
    var a = Date.parse(String(deadline).slice(0, 10) + 'T00:00:00Z');
    var b = Date.parse(lagosToday(now) + 'T00:00:00Z');
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    return Math.round((a - b) / 86400000);
  }
  function isClosing48(deadline, now) {
    var d = deadlineDiffDays(deadline, now);
    return d === 0 || d === 1;
  }
  var api = { STAGES: STAGES, LABELS: LABELS, cleanItem: cleanItem, mergeSaved: mergeSaved,
    stageCounts: stageCounts, deadlineDiffDays: deadlineDiffDays, isClosing48: isClosing48 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WN_TRACKER = api;
  if (typeof document === 'undefined') return;

  var wrap = document.getElementById('rmSaved');
  if (!wrap) return;
  var jobs = root.WORKNAIJA_JOBS || [];
  var byId = {};
  jobs.forEach(function (j) { byId[String(j.id)] = j; });
  var KEY = 'worknaijaTrackerV1';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var read = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var savedIds = function () {
    return Array.from(new Set([].concat(read('worknaijaSavedJobs', []), read('wn-saved', [])).map(String)));
  };
  var store = read(KEY, {});
  var items = mergeSaved(store && store.items, savedIds());
  var activeStage = 'saved';

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 1, items: items }));
      /* Saved keys mirror the Saved stage only, so hearts, the Saved
         filter and the dock badge always match the Saved tab count.
         Applied/interview/offer/rejected jobs stay in the tracker
         without inflating the saved count. */
      var ids = Object.keys(items).filter(function (id) {
        return !items[id].external && items[id].stage === 'saved';
      });
      localStorage.setItem('worknaijaSavedJobs', JSON.stringify(ids));
      localStorage.setItem('wn-saved', JSON.stringify(ids));
    } catch (e) { /* storage full/blocked: tracker still works this visit */ }
    try { window.dispatchEvent(new CustomEvent('wn-saved-changed')); } catch (e) { /* older browser: dock refreshes on next page */ }
  }
  function nice(v) {
    return v ? new Date(v + 'T00:00:00').toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }
  function deadlineOf(id, item) {
    if (item.deadline) return item.deadline;
    var j = byId[id];
    return (j && j.deadline) || '';
  }
  function view(id, item) {
    if (item.external) return item.external;
    var j = byId[id];
    if (j) return { title: j.title, company: j.company, location: j.location, category: j.category,
      url: j.slug ? '/jobs/' + encodeURIComponent(j.slug) : '/job?id=' + encodeURIComponent(j.id), job: j };
    return { title: 'Saved listing no longer on WorkNaija', company: '', location: '', category: '', url: '' };
  }
  function card(id) {
    var item = items[id], v = view(id, item), dl = deadlineOf(id, item);
    var expired = dl && new Date(dl + 'T23:59:59+01:00') < new Date();
    var opts = STAGES.map(function (s) {
      return '<option value="' + s + '"' + (s === item.stage ? ' selected' : '') + '>' + LABELS[s] + '</option>';
    }).join('');
    var cv = v.job
      ? '<button type="button" class="trkLink" data-trk-cv="' + esc(id) + '">Check CV</button>' +
        '<button type="button" class="trkLink" data-trk-interview="' + esc(id) + '">Practise interview</button>'
      : '<a class="trkLink" href="/cv-studio#instant-match">Check CV</a>' +
        '<a class="trkLink" href="/prepare-interview#practice">Practise interview</a>';
    return '<article class="trkCard">' +
      '<div class="trkMain"><h3>' + (v.url ? '<a href="' + esc(v.url) + '"' + (item.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(v.title) + '</a>' : esc(v.title)) + '</h3>' +
      '<p class="trkMeta">' + esc([v.company, v.location].filter(Boolean).join(' · ')) +
      (item.external ? ' <span class="trkTag">Added by you</span>' : '') + '</p>' +
      '<p class="trkDeadline' + (expired ? ' trkExpired' : '') + '">' +
      (dl ? (expired ? 'Deadline passed ' : 'Closes ') + esc(nice(dl)) : 'Deadline not stated') + '</p></div>' +
      '<label class="trkStage"><span>Stage</span><select data-trk-stage="' + esc(id) + '" aria-label="Stage for ' + esc(v.title) + '">' + opts + '</select></label>' +
      '<div class="trkActions">' + (v.url && !item.external ? '<a class="btn trkView" href="' + esc(v.url) + '">View job →</a>' : '') + cv + '</div>' +
      '<details class="trkFold"><summary>Notes and deadline</summary>' +
      '<label>Your deadline<input type="date" data-trk-deadline="' + esc(id) + '" value="' + esc(item.deadline || dl) + '"></label>' +
      '<label>Notes<textarea rows="2" data-trk-notes="' + esc(id) + '" placeholder="e.g. Applied 26 Dec, waiting for reply">' + esc(item.notes) + '</textarea></label>' +
      '<button type="button" class="trkRemove" data-trk-remove="' + esc(id) + '">Remove from tracker</button></details></article>';
  }
  function render() {
    var counts = stageCounts(items);
    var tabs = STAGES.map(function (s) {
      return '<button type="button" class="trkTab' + (s === activeStage ? ' active' : '') + '" data-trk-tab="' + s +
        '" aria-pressed="' + String(s === activeStage) + '">' + LABELS[s] + ' <b>' + counts[s] + '</b></button>';
    }).join('');
    var ids = Object.keys(items).filter(function (id) { return items[id].stage === activeStage; })
      .sort(function (a, b) {
        var da = deadlineOf(a, items[a]) || '9999', db = deadlineOf(b, items[b]) || '9999';
        return da < db ? -1 : da > db ? 1 : 0;
      });
    var list = ids.length ? ids.map(card).join('')
      : '<p class="rmNote">Nothing in ' + LABELS[activeStage] + ' yet. ' +
        (activeStage === 'saved' ? 'Tap the heart on any listing, or add an application below.' :
         'Move a job here when its stage changes.') + '</p>';
    var closing = Object.keys(items).filter(function (id) {
      return items[id].stage === 'saved' && isClosing48(deadlineOf(id, items[id]));
    }).sort(function (a, b) {
      var da = deadlineOf(a, items[a]), db = deadlineOf(b, items[b]);
      return da < db ? -1 : da > db ? 1 : 0;
    });
    var strip = closing.length
      ? '<section class="trkClosing" aria-label="Saved jobs closing in 48 hours">' +
        '<h3>Saved jobs closing in 48 hours</h3><ul>' + closing.map(function (id) {
          var v = view(id, items[id]), dl = deadlineOf(id, items[id]);
          var when = deadlineDiffDays(dl) === 0 ? 'Closes today' : 'Closes tomorrow';
          return '<li><span><b>' + esc(v.title) + '</b>' +
            (v.company ? ' · ' + esc(v.company) : '') +
            '<small>' + when + ' · ' + esc(nice(dl)) + '</small></span>' +
            (v.url ? '<a href="' + esc(v.url) + '"' + (items[id].external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>View job →</a>' : '') +
            '</li>';
        }).join('') + '</ul></section>'
      : '';
    wrap.innerHTML = strip +
      '<div class="trkTabs" role="group" aria-label="Application stages">' + tabs + '</div>' +
      '<div class="trkList">' + list + '</div>' +
      '<details class="trkFold trkBox"><summary>Add an application from elsewhere</summary>' +
      '<form id="trkAdd" class="trkForm">' +
      '<label>Job title<input name="title" required maxlength="120" placeholder="e.g. Customer Service Officer"></label>' +
      '<label>Company<input name="company" required maxlength="120"></label>' +
      '<label>Location<input name="location" maxlength="80" placeholder="e.g. Lagos"></label>' +
      '<label>Deadline<input name="deadline" type="date"></label>' +
      '<label>Link (optional)<input name="url" type="url" placeholder="https://"></label>' +
      '<label>Stage<select name="stage">' + STAGES.map(function (s) {
        return '<option value="' + s + '"' + (s === 'applied' ? ' selected' : '') + '>' + LABELS[s] + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn accent" type="submit">Add to tracker</button>' +
      '<p class="trkSmall">WorkNaija has not checked vacancies you add yourself. Never pay an application fee.</p></form></details>';
    bind();
  }
  function touch(id) { items[id].updatedAt = new Date().toISOString(); persist(); }
  function bind() {
    wrap.querySelectorAll('[data-trk-tab]').forEach(function (b) {
      b.addEventListener('click', function () { activeStage = b.dataset.trkTab; render(); });
    });
    wrap.querySelectorAll('[data-trk-stage]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var id = sel.dataset.trkStage;
        items[id].stage = sel.value; touch(id); activeStage = sel.value; render();
      });
    });
    wrap.querySelectorAll('[data-trk-notes]').forEach(function (ta) {
      ta.addEventListener('change', function () { items[ta.dataset.trkNotes].notes = ta.value; touch(ta.dataset.trkNotes); });
    });
    wrap.querySelectorAll('[data-trk-deadline]').forEach(function (inp) {
      inp.addEventListener('change', function () { items[inp.dataset.trkDeadline].deadline = inp.value; touch(inp.dataset.trkDeadline); render(); });
    });
    wrap.querySelectorAll('[data-trk-remove]').forEach(function (b) {
      b.addEventListener('click', function () { delete items[b.dataset.trkRemove]; persist(); render(); });
    });
    wrap.querySelectorAll('[data-trk-cv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var j = byId[b.dataset.trkCv]; if (!j) return;
        try { localStorage.setItem('worknaijaCvTarget', JSON.stringify({ jobId: j.id, title: j.title, company: j.company,
          category: j.category, description: [j.summary, j.description, j.education ? 'Education: ' + j.education : '',
          j.licence ? 'Licence: ' + j.licence : '', 'Responsibilities:'].concat(j.responsibilities || [])
          .concat(['Requirements:'], j.requirements || []).filter(Boolean).join('\n') })); } catch (e) {}
        location.href = '/cv-studio#instant-match';
      });
    });
    wrap.querySelectorAll('[data-trk-interview]').forEach(function (b) {
      b.addEventListener('click', function () {
        var j = byId[b.dataset.trkInterview]; if (!j) return;
        try { localStorage.setItem('worknaijaInterviewTarget', JSON.stringify({ jobId: j.id, title: j.title,
          company: j.company, category: j.category, location: j.location, licence: j.licence || '',
          salary: j.salaryDisplay || '' })); } catch (e) {}
        location.href = '/prepare-interview#practice';
      });
    });
    var form = document.getElementById('trkAdd');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = Object.fromEntries(new FormData(form));
      var id = 'ext-' + Date.now().toString(36);
      items[id] = cleanItem({ stage: f.stage, deadline: f.deadline, addedAt: new Date().toISOString(),
        external: { title: f.title, company: f.company, location: f.location, url: f.url } });
      persist(); activeStage = items[id].stage; render();
    });
  }
  persist();
  render();
  if (root.WorkNaijaSupabase && root.WorkNaijaSupabase.fetchPublishedJobs) {
    root.WorkNaijaSupabase.fetchPublishedJobs().then(function (dbJobs) {
      if (!dbJobs || !dbJobs.length) return;
      dbJobs.forEach(function (j) { byId[String(j.id)] = j; if (j.legacyId) byId[String(j.legacyId)] = j; });
      render();
    }).catch(function () {});
  }
})(typeof window !== 'undefined' ? window : this);
