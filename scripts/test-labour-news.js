'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const labour = require('../api/_lib/labour-news');

const stories = labour.seedStories();
assert.strictEqual(stories.length, 3, 'three checked launch stories');
for (const s of stories) {
  assert.ok(s.slug && s.title && s.summary.length >= 30, s.slug + ' headline/summary');
  assert.ok(labour.CATEGORIES.includes(s.category), s.slug + ' category');
  assert.ok(s.chart.length >= 2, s.slug + ' chart bars');
  assert.ok(s.graphCaption.includes('Source:'), s.slug + ' graph source caption');
  assert.ok(s.sources.length >= 1 && s.sources.every(x => x.url.startsWith('https://')), s.slug + ' sources');
  const sections = labour.parseBody(s.body);
  assert.ok(sections.some(x => x.heading === 'What happened'), s.slug + ' what happened');
  assert.ok(sections.some(x => x.heading === 'What to do now'), s.slug + ' action section');
}
const index = labour.renderIndex(stories);
assert.ok(index.includes('Labour News') && index.includes('data-ln-category="Wages"'), 'blog index categories');
assert.ok(index.includes('/labour-news/minimum-wage-70000-still-the-floor'), 'blog story link');
assert.ok(index.includes('mobileBottomNav') && index.includes('WorkNaija <b>Daily</b>'), 'design retained on blog');
const story = labour.renderStory(stories[0], stories, [{ slug: 'test-job', title: 'Test Job', location: 'Lagos, Nigeria' }]);
assert.ok(story.includes('Sources checked') && story.includes('Share on WhatsApp'), 'story sources/share');
assert.ok(story.includes('Related verified jobs') && story.includes('/jobs/test-job'), 'story related jobs');
assert.ok(story.includes('NewsArticle'), 'story schema');
assert.ok(story.includes('lnBylineRow') && story.includes('lnAvatar') && story.includes('lnBreadcrumb'), 'story byline model');
assert.ok(story.includes('lnToc') && story.includes('In this story'), 'story contents rail');
assert.ok(story.includes('lnMoreGrid') || story.includes('More Labour News'), 'story more cards');

const home = read('index.html');
assert.ok(home.indexOf('Popular job searches') < home.indexOf('id="labourCarousel"'), 'carousel below Popular job searches');
assert.ok(home.indexOf('id="labourCarousel"') < home.indexOf('<footer'), 'carousel directly above footer');
assert.ok(home.includes('id="labourPause"') && home.includes('id="labourPrev"') && home.includes('id="labourNext"'), 'carousel controls');
assert.ok(home.includes('href="/labour-news"'), 'homepage labour link');

const adminHtml = read('admin.html');
assert.ok(adminHtml.includes('data-tab="labour"') && adminHtml.includes('data-panel="labour"'), 'admin labour tab/panel');
assert.ok(adminHtml.includes('id="labourForm"') && adminHtml.includes('id="publishLabourBtn"'), 'admin labour form/publish');
const adminJs = read('assets/admin.js');
assert.ok(adminJs.includes('labour_news?select=*') && adminJs.includes('function saveLabour'), 'admin labour load/save');
assert.ok(adminJs.includes('Owner or Admin publishes'), 'admin publish guard copy');

const sql = read('supabase/009_labour_news.sql');
for (const needle of ['create table if not exists public.labour_news', 'enable row level security',
  "status='published' or private.is_staff()", 'private.guard_labour_news', 'private.audit_labour_news',
  'grant select on public.labour_news to anon', 'published_labour_news']) {
  assert.ok(sql.includes(needle), 'SQL contains ' + needle);
}
for (const s of stories) assert.ok(sql.includes(s.slug), 'SQL seeds ' + s.slug);

const vercel = JSON.parse(read('vercel.json'));
assert.ok(vercel.rewrites.some(r => r.source === '/labour-news'), 'labour index rewrite');
assert.ok(vercel.rewrites.some(r => r.source === '/labour-news/:slug'), 'labour story rewrite');
assert.ok(read('api/sitemap.js').includes("'/labour-news'"), 'sitemap labour index');
assert.ok(read('assets/labour-news.js').includes('prefers-reduced-motion'), 'carousel reduced motion');
assert.ok(read('assets/labour-news.js').includes('/api/labour-news'), 'carousel API fetch');
const labourCss = read('assets/labour-news.css');
for (const needle of ['min-height:218px', 'max-height:104px', 'font-size:20.5px', '-webkit-line-clamp:3',
  'flex-wrap:nowrap', 'white-space:nowrap', 'padding:13px 16px 15px']) {
  assert.ok(labourCss.includes(needle), 'compact carousel css ' + needle);
}
assert.ok(read('assets/labour-news.js').includes('var rowH = 52'), 'compact carousel chart rows');
assert.ok(labourCss.includes('main#home>#labour-news{order:15!important}'), 'labour order below faq at every width, never above hero');
assert.ok(read('assets/homepage-order.css').includes('main#home>#labour-news{order:20}'), 'homepage order includes labour last');
assert.ok(labourCss.includes('@media(min-width:861px) and (max-width:1100px)'), 'tablet labour sizing');
for (const f of ['assets/labour-news.js', 'api/_lib/labour-news.js', 'index.html']) {
  assert.ok(!read(f).includes('textLength'), f + ' graph labels are never stretched/squashed');
}
assert.ok(!/\.labourSlideGraph svg[^}]*max-height/.test(labourCss), 'carousel svg height is never capped/distorted');
const graphOut = labour.graphSvg(stories[0], false) + labour.graphSvg(stories[1], true);
assert.ok(labourCss.includes('flex-wrap:nowrap') && labourCss.includes('overflow-x:auto'), 'categories one swipeable row, never stacked');
assert.ok(story.includes('lnGraphDesk') && story.includes('lnGraphMob'), 'story graph sized per interface');
assert.ok(graphOut.includes('text-anchor="end"') && graphOut.includes('2019 floor') && graphOut.includes('Informal employment Q2 2024'), 'label and value above full-width bar');
const manifest = JSON.parse(read('assets/bundles/manifest.json'));
assert.ok(manifest['index.html'].css.files.includes('assets/labour-news.css'), 'homepage css bundle includes labour');
assert.ok(manifest['index.html'].js.files.includes('assets/labour-news.js'), 'homepage js bundle includes labour');

assert.ok(story.includes('labour-news.css?v=') && story.includes('.lnCategories{display:flex!important'), 'story critical category row css, cache-busted');
assert.ok(index.includes('labour-news.css?v=') && index.includes('flex-wrap:nowrap!important'), 'blog critical category row css, cache-busted');
assert.ok(labourCss.includes('flex-direction:row!important'), 'categories never stack');
assert.ok(story.includes('lnGlance') && story.includes('At a glance') && story.includes('lnProgress'), 'advanced editorial glance/progress');
assert.ok(labourCss.includes('max-width:65ch') && labourCss.includes('text-wrap:balance'), 'editorial measure/hierarchy');
console.log('Labour News tests passed: 3 seed stories, blog/story render, homepage carousel, Admin posting, SQL RLS, routes, sitemap');
