/* Job detail calm: description first, trust detail folded.
   Verification report and eligibility checker become one quiet line each,
   moved after How to apply. IDs, forms and buttons are preserved, so the
   checker, report and apply actions keep working. Nothing is stored. */
(function () {
  "use strict";
  var done = false;

  function fold(el, title, meta) {
    if (!el || el.closest(".jobFold")) return null;
    var d = document.createElement("details");
    d.className = "jobFold";
    var s = document.createElement("summary");
    var wrap = document.createElement("span");
    wrap.textContent = title;
    if (meta) {
      var m = document.createElement("span");
      m.className = "foldMeta";
      m.textContent = meta;
      wrap.appendChild(m);
    }
    s.appendChild(wrap);
    var b = document.createElement("div");
    b.className = "jobFoldBody";
    el.parentNode.insertBefore(d, el);
    b.appendChild(el);
    d.appendChild(s);
    d.appendChild(b);
    return d;
  }

  function verificationMeta(card) {
    var status = "", checked = "";
    card.querySelectorAll(".rmTable tr").forEach(function (row) {
      var th = row.querySelector("th"), td = row.querySelector("td");
      if (!th || !td) return;
      var key = th.textContent.trim().toLowerCase();
      if (key === "verification") status = td.textContent.trim();
      if (key === "last checked") checked = td.textContent.trim();
    });
    var parts = [];
    if (status) parts.push(status);
    if (checked) parts.push("Checked " + checked);
    parts.push("Official source, salary and deadline as stated");
    return parts.join(" · ");
  }

  function arrange() {
    if (done) return;
    var article = document.querySelector(".jobArticle");
    if (!article) return;
    var verify = article.querySelector(".rmCard");
    var elig = article.querySelector(".eligCard");
    if (!verify && !elig) return;
    var verifyFold = verify ? fold(verify, "Verification report", verificationMeta(verify)) : null;
    var eligFold = elig ? fold(elig, "Am I eligible?",
      "Five quick questions, judged only on what this advert states") : null;
    /* Reading order: description, duties, requirements, how to apply,
       then the two trust folds. */
    if (verifyFold) article.appendChild(verifyFold);
    if (eligFold) article.appendChild(eligFold);
    done = true;
  }

  arrange();
  if (window.MutationObserver && !done) {
    var mo = new MutationObserver(function () {
      arrange();
      if (done) mo.disconnect();
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 8000);
  }
})();
