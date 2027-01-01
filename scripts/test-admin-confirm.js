const fs = require("fs");
const assert = (ok, msg) => { if (!ok) { console.error("FAIL:", msg); process.exit(1); } };
const js = fs.readFileSync("assets/admin.js", "utf8");
const css = fs.readFileSync("assets/admin.css", "utf8");
assert(!/(^|[^\w.])confirm\s*\(/.test(js), "native confirm() remains in admin.js");
assert(!js.includes("window.confirm"), "window.confirm remains");
for (const needle of ["function confirmAction", "adminConfirmScrim", "role=\"alertdialog\"", "aria-modal=\"true\"",
  "$(\"#adminConfirmCancel\").focus()", "event.key === \"Escape\"", "event.key === \"Tab\"",
  "go.disabled = true; cancel.disabled = true", "confirmSpinner", "Delete permanently",
  "Deadline ${fmtDay(job.deadline)}", "JOB_STATUS_LABELS[job.status]"]) {
  assert(js.includes(needle), `missing ${needle}`);
}
assert((js.match(/await confirmAction\(/g) || []).length === 5, "expected 5 confirmAction flows");
const perm = js.indexOf("Your role cannot delete this listing.");
const card = js.indexOf('title: "Delete this job?"');
const del = js.indexOf('method: "DELETE"');
const audit = js.indexOf('audit("job_deleted"');
assert(perm > -1 && perm < card && card < del && del < audit, "job delete order: permission, card, DELETE, audit");
for (const needle of [".confirmScrim", ".confirmCard.isDanger", "align-items:end", "env(safe-area-inset-bottom)",
  "prefers-reduced-motion", ".btn.deleteSolid"]) {
  assert(css.includes(needle), `missing CSS ${needle}`);
}
console.log("Admin confirm checks passed");
