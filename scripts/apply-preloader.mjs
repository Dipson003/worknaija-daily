import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { HEAD, BODY } = require('../api/_lib/preloader.js');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Public pages only: never Admin, never payment/checkout return pages.
const skip = new Set(['admin.html', 'pay.html', 'payment-return.html']);
for (const page of fs.readdirSync(root).filter(f => f.endsWith('.html')).sort()) {
  if (skip.has(page)) continue;
  const file = path.join(root, page);
  let html = fs.readFileSync(file, 'utf8');
  // Idempotent: strip any previous preloader before re-applying.
  html = html.replace(/<style id="wnPreStyle">[\s\S]*?<\/noscript>/, '');
  html = html.replace(/<div class="wnPre" id="wnPre">[\s\S]*?<\/script>/, '');
  if (!html.includes('</head>') || !/<body[^>]*>/.test(html)) throw new Error(page + ': no head/body');
  html = html.replace('</head>', HEAD + '</head>');
  html = html.replace(/<body[^>]*>/, m => m + BODY);
  fs.writeFileSync(file, html);
  console.log('preloader applied:', page);
}
