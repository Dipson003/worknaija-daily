'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const preloader = require(path.join(root, 'api/_lib/preloader.js'));

// Snippet rules: session-once, reduced-motion, Data Saver, hard cap, no-JS safe.
for (const needle of ['wnPreSeen', 'sessionStorage', 'prefers-reduced-motion', 'saveData',
  'Loading WorkNaija Daily', 'Jobs checked against their source. Pay and deadline shown.', '<noscript>',
  'setTimeout(kill,1250)', 'wnPreKill']) {
  assert((preloader.HEAD + preloader.BODY).includes(needle), 'preloader missing ' + needle);
}
assert(Buffer.byteLength(preloader.HEAD + preloader.BODY) < 6000, 'preloader snippet too large');

// Static public pages carry it exactly once; Admin/payment pages never do.
const skip = new Set(['admin.html', 'pay.html', 'payment-return.html']);
for (const page of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const count = (html.match(/id="wnPre"/g) || []).length;
  if (skip.has(page)) assert.strictEqual(count, 0, page + ' must not have a preloader');
  else {
    assert.strictEqual(count, 1, page + ' must have exactly one preloader');
    assert(html.indexOf('id="wnPreStyle"') < html.indexOf('</head>'), page + ' preloader CSS must be in head');
    assert(html.indexOf('id="wnPre"') > html.indexOf('<body'), page + ' preloader must be in body');
  }
}

// Server-rendered shells (job/category, Find Jobs, Labour News) include it.
for (const file of ['api/_lib/seo.js', 'api/_lib/labour-news.js']) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  assert(src.includes("require('./preloader')"), file + ' must require preloader');
  assert(src.includes('preloader.HEAD') && src.includes('preloader.BODY'), file + ' must inject preloader');
}
console.log('preloader checks passed');
