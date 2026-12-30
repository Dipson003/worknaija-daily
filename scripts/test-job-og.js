'use strict';
const assert = require('assert');
const seo = require('../api/_lib/seo');
const { renderJobOg, renderJobOgJpeg, WIDTH, HEIGHT } = require('../api/_lib/job-og');

(async () => {
  const jobs = await seo.fetchJobs();
  const refa = jobs.find(j => j.slug.includes('programme-manager-refa'));
  assert(refa, 'REFA job in fallback data');

  // Meta points at a per-job, content-versioned PNG, not the generic image.
  const html = seo.renderJob(refa, jobs);
  const og = html.match(/<meta property="og:image" content="([^"]+)">/);
  assert(og, 'og:image present');
  assert(/\/og\/job\/[a-z0-9]+\//.test(og[1]) && og[1].endsWith('/' + refa.slug + '.jpg') && !og[1].includes('?'), 'path-versioned jpg og:image, no query: ' + og[1]);
  assert(html.includes('<meta name="twitter:image" content="' + og[1] + '">'), 'twitter:image matches og:image');
  assert(html.includes('summary_large_image'), 'large twitter card');
  assert(html.includes('og:image:width" content="1200"') && html.includes('og:image:height" content="630"'), 'og dimensions');
  assert(seo.jobOgUrl(refa) === og[1], 'jobOgUrl stable');
  assert(seo.jobOgUrl({ ...refa, salaryDisplay: '₦1 per month' }) !== og[1], 'version changes with pay');

  // WhatsApp share: versioned link first so WhatsApp refetches a fresh card
  // instead of serving its cached preview for the bare job URL.
  const share = decodeURIComponent(seo.whatsappShare(refa).split('text=')[1]);
assert.strictEqual(share, seo.jobUrl(refa) + '?s=' + seo.SHARE_VERSION + '&ref=whatsapp-share', 'share text is the bare versioned link only');
  const shared = seo.renderJob(refa, jobs, { ogUrl: seo.jobUrl(refa) + '?s=' + seo.SHARE_VERSION });
  assert(shared.includes('<meta property="og:url" content="' + seo.jobUrl(refa) + '?s=' + seo.SHARE_VERSION + '">'), 'og:url matches shared URL');
  assert(shared.includes('<link rel="canonical" href="' + seo.jobUrl(refa) + '">'), 'canonical stays clean');
  assert(!html.includes('og:image:url'), 'no duplicate og:image:url');
  assert(html.indexOf('og:image') < html.indexOf('<title>'), 'og tags before title');
  assert.strictEqual((html.match(/property="og:image"/g)||[]).length, 1, 'exactly one og:image');
  const ogTitle = html.match(/<meta property="og:title" content="([^"]+)">/)[1];
  assert(ogTitle.length <= 110 && /^[ -~]+$/.test(ogTitle), 'short ascii og:title: ' + ogTitle);
  assert(html.includes('og:image:type" content="image/jpeg"'), 'jpeg og type');

  // Renderer emits a real 1200x630 PNG, distinct per job, safe with long text.
  const png = renderJobOg({ ...refa, deadlineText: seo.nice(refa.deadline) });
  assert.strictEqual(png.slice(1, 4).toString(), 'PNG');
  assert.strictEqual(png.readUInt32BE(16), WIDTH);
  assert.strictEqual(png.readUInt32BE(20), HEIGHT);
  assert(png.length > 8000 && png.length < 300000, 'png size sane: ' + png.length);
  const other = renderJobOg({ title: 'Cleaner', company: 'FMR Agency', location: 'Lagos', salaryDisplay: 'Salary not stated', deadlineText: '', category: 'Cleaning' });
  assert(!png.equals(other), 'image differs per job');
  const long = renderJobOg({ title: 'Senior Business Development and Partnerships Manager for Northern Nigeria', company: 'A Very Long Company Name Nigeria Limited and Subsidiaries', location: 'Kano, Kaduna and Abuja with frequent travel', salaryDisplay: '₦850,000 – ₦1,200,000 per month', deadlineText: '31 Jan 2027', category: 'Sales' });
  assert.strictEqual(long.readUInt32BE(16), 1200);

  // Rewrite exists so the pretty .png URL reaches the function.
  const vercel = require('../vercel.json');
assert(vercel.rewrites.some(r => r.source === '/og/job/:version/:slug.jpg' && r.destination === '/api/og?slug=:slug&format=jpg'), 'jpg og rewrite');
  const jpg = renderJobOgJpeg({ ...refa, salaryDisplay: seo.ascii(refa.salaryDisplay), deadlineText: seo.nice(refa.deadline) });
  assert.strictEqual(jpg[0], 0xff); assert.strictEqual(jpg[1], 0xd8);
  assert.strictEqual(jpg[jpg.length-2], 0xff); assert.strictEqual(jpg[jpg.length-1], 0xd9);
  assert(jpg.length > 8000 && jpg.length < 300000, 'jpg under WhatsApp 300KB: ' + jpg.length);

  console.log('Job OG tests passed: og-first ascii meta, path-versioned JPEG no query, link-only WhatsApp share, rewrite');
})().catch(e => { console.error(e); process.exit(1); });
