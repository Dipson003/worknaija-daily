'use strict';
const bundles = require('./bundle-manifest.json');
const preloader = require('./preloader');
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://worknaija-daily.vercel.app').replace(/\/+$/, '');
const CATEGORIES = ['Nigeria', 'Wages', 'Hiring', 'Government', 'Africa', 'World'];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160);
const dateOnly = v => v ? String(v).slice(0, 10) : '';
const nice = v => { if (!v) return 'Date not set'; const d = new Date(dateOnly(v) + 'T00:00:00Z'); return Number.isNaN(d) ? String(v) : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };
const safeHttps = v => { try { const u = new URL(String(v || '')); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
const list = v => Array.isArray(v) ? v.map(String).filter(Boolean) : !v ? [] : String(v).split(/\r?\n|,/).map(s => s.trim()).filter(Boolean);

const SEED = [
  {
    slug: 'minimum-wage-70000-still-the-floor', category: 'Wages',
    title: 'Minimum wage: ₦70,000 is still the legal floor',
    summary: 'Talk of a higher wage is not a new law yet. The floor in law is ₦70,000 a month, and the next review is the date to watch.',
    author_name: 'WorkNaija Daily', published_at: '2026-12-26', status: 'published',
    chart_data: [
      { label: '2019 floor', value: 30000, display: '₦30,000' },
      { label: '2024 floor', value: 70000, display: '₦70,000' }
    ],
    graph_caption: 'National minimum wage floor, ₦ per month. Source: National Minimum Wage (Amendment) Act 2024, checked 26 Dec 2026.',
    sources: [
      { label: 'Legal 500: legal implication of the new minimum wage', url: 'https://www.legal500.com/intelligence/nigeria/employment-and-hr/legal-implication-of-the-new-minimum-wage-in-nigeria' },
      { label: 'Minimum wage review timing explained', url: 'https://qeeva.com/minimum-wage-review-2027-nigeria-employers-payroll-budget/' }
    ],
    hashtags: ['#LabourNews', '#MinimumWage', '#NigeriaJobs'],
    body: `## What happened
The National Minimum Wage (Amendment) Act 2024 raised the national floor from ₦30,000 to ₦70,000 a month and shortened the review cycle to three years. Reports in late 2026 still describe ₦70,000 as the rate in law, with the next review falling due in 2027.
## Why it matters for job seekers
A demand, a proposal or a social media claim is not a salary. When an advert says pay is negotiable, the legal floor is only the starting point for covered employers, and lawful deductions can still affect take-home pay. Some small or part-time arrangements fall under exemptions in the Act, so the exact contract matters.
## What to do now
- Ask for the fixed monthly base in writing before you accept.
- Separate base pay from commission, transport and other allowances.
- Check whether pension and health cover are included, not only the headline figure.
## What is not decided yet
No higher national figure should be treated as agreed until it is enacted. WorkNaija will update this story when a new rate becomes law, not when it is only demanded.`
  },
  {
    slug: 'nigeria-unemployment-figure-is-not-current', category: 'Nigeria',
    title: 'Nigeria unemployment: the 4.3% figure is not current',
    summary: 'The widely quoted 4.3% unemployment rate is from Q2 2024. It must not be read as the labour market today.',
    author_name: 'WorkNaija Daily', published_at: '2026-12-26', status: 'published',
    chart_data: [
      { label: 'Unemployment Q1 2024', value: 5.3, display: '5.3%' },
      { label: 'Unemployment Q2 2024', value: 4.3, display: '4.3%' },
      { label: 'Informal employment Q2 2024', value: 93, display: '93.0%' }
    ],
    graph_caption: 'Nigeria Labour Force Survey indicators, Q1 to Q2 2024. Informal employment is a different measure from unemployment. Source: National Bureau of Statistics, checked 26 Dec 2026.',
    sources: [
      { label: 'NBS Nigeria Labour Force Survey Q2 2024 (PDF)', url: 'https://www.nigerianstat.gov.ng/pdfuploads/NLFS_Q2_2024.pdf' },
      { label: 'BusinessDay report on the Q2 2024 release', url: 'https://businessday.ng/news/article/nigerias-unemployment-rate-slows-to-4-3-in-q2-2024/' }
    ],
    hashtags: ['#LabourNews', '#NigeriaJobs', '#Unemployment'],
    body: `## What happened
The National Bureau of Statistics reported unemployment at 4.3% in the second quarter of 2024, down from 5.3% in the first quarter. The same release put informal employment at 93.0% of employed people.
## Why it matters for job seekers
A low unemployment rate can hide insecure, informal or very low-paid work. It does not mean good vacancies are easy to find, and an old quarter must never be presented as the present position.
## What to do now
- Judge a vacancy by its written pay, hours, location and contract, not by a national headline rate.
- Ask whether the role is formal employment with pension and health cover.
- Keep applying through official employer routes and keep records of every application.
## What is not decided yet
Until a newer official labour force release is checked, WorkNaija will date every unemployment figure and label the quarter it belongs to.`
  },
  {
    slug: 'africa-youth-work-neet-rate', category: 'Africa',
    title: 'Africa youth work: low unemployment can hide exclusion',
    summary: 'Sub-Saharan Africa youth unemployment was 8.4% in 2025, while 21.6% of young people were not in employment, education or training.',
    author_name: 'WorkNaija Daily', published_at: '2026-12-26', status: 'published',
    chart_data: [
      { label: 'Sub-Saharan Africa youth unemployment', value: 8.4, display: '8.4%' },
      { label: 'Global youth unemployment', value: 12.4, display: '12.4%' },
      { label: 'Sub-Saharan Africa NEET', value: 21.6, display: '21.6%' }
    ],
    graph_caption: 'Young people aged 15 to 24, 2025. NEET means not in employment, education or training and uses a wider denominator than unemployment. Source: ILO Global Employment Trends for Youth 2026, checked 26 Dec 2026.',
    sources: [
      { label: 'ILO Global Employment Trends for Youth 2026 (PDF)', url: 'https://www.ilo.org/sites/default/files/2026-08/35066_PDFA_Web_ENG.pdf' },
      { label: 'ITUC-Africa opinion on the ILO youth report', url: 'https://ITUC-AFRICA.ORG/IMG/pdf/1__expert_opinion_piece_ilo_youth_emplyment__report_en.pdf' }
    ],
    hashtags: ['#LabourNews', '#YouthEmployment', '#AfricaJobs'],
    body: `## What happened
The International Labour Organization estimated sub-Saharan Africa youth unemployment at 8.4% in 2025, below the global youth rate of 12.4%. Its NEET rate for the subregion was higher, at 21.6%.
## Why it matters for job seekers
Many young people cannot afford to stay without any income, so they take informal work or stop searching. A lower unemployment rate alone does not prove that decent jobs are plentiful.
## What to do now
- Build proof employers can check: a clear CV, work samples and references.
- Treat unpaid or token-only offers carefully and ask for fixed pay in writing.
- Use training only when it leads to a named skill, certificate or employer route.
## What is not decided yet
Regional figures are not Nigeria figures. WorkNaija will keep country, region, year and age band on every chart so the comparison stays honest.`
  }
];

function normalize(row) {
  const sources = (Array.isArray(row.sources) ? row.sources : []).map(s => ({
    label: String(s.label || s.name || 'Source').slice(0, 180), url: safeHttps(s.url)
  })).filter(s => s.url);
  const chart = (Array.isArray(row.chart_data) ? row.chart_data : []).map(c => ({
    label: String(c.label || '').slice(0, 90), value: Number(c.value), display: String(c.display || c.value || '').slice(0, 40)
  })).filter(c => c.label && Number.isFinite(c.value) && c.value >= 0);
  return {
    id: row.id || null, slug: slugify(row.slug || row.title), title: String(row.title || 'Labour News'),
    category: CATEGORIES.includes(row.category) ? row.category : 'Nigeria',
    summary: String(row.summary || ''), body: String(row.body || ''),
    author: String(row.author_name || row.author || 'WorkNaija Daily'),
    heroImage: safeHttps(row.hero_image_url || row.heroImage), chart,
    graphCaption: String(row.graph_caption || row.graphCaption || ''),
    sources, hashtags: list(row.hashtags), status: row.status || 'published',
    publishedAt: dateOnly(row.published_at || row.publishedAt || row.created_at),
    updatedAt: dateOnly(row.updated_at || row.updatedAt || row.published_at)
  };
}
const seedStories = () => SEED.map(normalize);

async function fetchLabourNews() {
  const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (base && key) {
    try {
      const res = await fetch(base + '/rest/v1/labour_news?select=*&status=eq.published&order=published_at.desc.nullslast,created_at.desc&limit=52', {
        headers: { apikey: key, Authorization: 'Bearer ' + key, Accept: 'application/json' }
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length) return rows.map(normalize).filter(s => s.slug && s.title);
      }
    } catch (e) { /* seed fallback keeps the section honest and available */ }
  }
  return seedStories();
}

function parseBody(body) {
  const sections = []; let current = { heading: '', blocks: [] };
  const push = () => { if (current.heading || current.blocks.length) sections.push(current); };
  for (const raw of String(body || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) { push(); current = { heading: line.slice(3).trim(), blocks: [] }; }
    else if (/^[-*]\s+/.test(line)) {
      const text = line.replace(/^[-*]\s+/, '');
      const last = current.blocks[current.blocks.length - 1];
      if (last && last.type === 'ul') last.items.push(text); else current.blocks.push({ type: 'ul', items: [text] });
    } else current.blocks.push({ type: 'p', text: line });
  }
  push(); return sections;
}
const readMinutes = story => Math.max(1, Math.round((story.summary + ' ' + story.body).split(/\s+/).filter(Boolean).length / 200));
const storyUrl = s => `${SITE}/labour-news/${encodeURIComponent(s.slug)}`;

function graphSvg(story, large, cls) {
  const data = story.chart.slice(0, 5);
  if (!data.length) return '';
  const max = Math.max(...data.map(d => d.value), 1);
  const w = large ? 920 : 520, limit = large ? 62 : 34, lh = large ? 28 : 22;
  let y = 6;
  const rows = data.map((d, i) => {
    const lines = [''];
    for (const word of String(d.label || '').split(/\s+/)) { const last = lines.length - 1; if ((lines[last] + ' ' + word).trim().length > limit && lines[last]) lines.push(word); else lines[last] = (lines[last] + ' ' + word).trim(); }
    const bw = Math.max(10, Math.round(w * d.value / max));
    const fill = i === data.length - 1 ? '#0f7a4d' : '#e8a33d';
    const label = lines.map((line, j) => `<tspan x="0" dy="${j ? lh : 0}">${esc(line)}</tspan>`).join('');
    const out = `<text x="0" y="${y + (large ? 22 : 18)}" class="lnGraphLabel">${label}</text><text x="0" y="${y + (large ? 22 : 18) + lines.length * lh}" class="lnGraphValue">${esc(d.display)}</text><rect x="0" y="${y + (large ? 34 : 26) + lines.length * lh}" width="${bw}" height="${large ? 20 : 16}" rx="${large ? 10 : 8}" fill="${fill}"></rect>`;
    y += (large ? 66 : 52) + lines.length * lh; return out;
  }).join('');
  const h = y + 6;
  return `<svg class="lnGraph${cls ? ' ' + cls : ''}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(story.graphCaption || story.title)}" preserveAspectRatio="xMidYMid meet"><style>.lnGraphLabel{font:600 ${large ? 22 : 18}px Inter,Arial,sans-serif;fill:#243044}.lnGraphValue{font:800 ${large ? 24 : 19}px Inter,Arial,sans-serif;fill:#132238}</style>${rows}</svg>`;
}

function shell({ title, description, canonical, schema, body }) {
  const css = bundles.labourCss || bundles.listingCss;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="only light"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="index,follow"><link rel="canonical" href="${esc(canonical)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="article"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${SITE}/og.png">
<link rel="icon" href="/assets/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet"><meta name="theme-color" content="#fff8f0">
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}<link rel="stylesheet" href="/assets/bundles/${esc(css)}"><link rel="stylesheet" href="/assets/labour-news.css?v=20261227a"><style>.lnCategories{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none}.lnCategories::-webkit-scrollbar{display:none}.lnCat{flex:0 0 auto!important;white-space:nowrap!important;width:auto!important}@media(min-width:1101px){.lnCategories{justify-content:center}}</style>${preloader.HEAD}</head>
<body class="labourPage" id="top">${preloader.BODY}<div class="lnProgress" id="lnProgress" aria-hidden="true"></div><a class="skipLink" href="#mainContent">Skip to content</a>
<header class="top"><a class="brand" href="/" aria-label="WorkNaija Daily home"><span class="logo">W</span><span>WorkNaija <b>Daily</b></span></a><nav id="mainNav" aria-label="Main navigation"><a href="/jobs">Jobs</a><a href="/categories">Categories</a><a href="/labour-news" aria-current="page">Labour News</a><a href="/cv-studio">Muse CV</a><a href="/prepare-interview">Interview</a><a href="/tools">Tools</a><a href="/post-job">Post a Job</a></nav></header>
${body}
<footer class="siteFooter" id="footer"><div class="footerGrid"><div class="footerBrand"><a class="footerLogo" href="/" aria-label="WorkNaija Daily home"><span class="logo">W</span><span>WorkNaija <b>Daily</b></span></a></div><nav class="footerCol" aria-label="Explore WorkNaija Daily"><h3>Explore</h3><a href="/jobs">Latest jobs</a><a href="/location/lagos">Jobs in Lagos</a><a href="/employers">Employers</a><a href="/labour-news">Labour News</a><a href="/categories">All categories</a><a href="/cv-studio">Muse CV</a><a href="/prepare-interview">Interview</a><a href="/post-job">Post a job</a><a href="/verification">Verification Report</a><a href="/privacy">Privacy</a></nav></div><div class="footerBottom"><small>© 2026 WorkNaija Daily.</small><a class="footerTop" href="#top">Back to top ↑</a></div></footer>
<nav class="mobileBottomNav" aria-label="Mobile navigation"><a href="/jobs"><span aria-hidden="true">▦</span>Jobs</a><a href="/alerts"><span aria-hidden="true">♥</span>Saved</a><a href="/cv-studio"><span aria-hidden="true">✎</span>CV</a><a href="/prepare-interview"><span aria-hidden="true">◉</span>Interview</a></nav>
<script src="/assets/supabase-client.js?v=20261229-analytics"></script><script src="/assets/bottom-nav.js?v=20261228a"></script><script>(function(){var b=document.getElementById("lnProgress");if(!b)return;function u(){var h=document.documentElement;var m=h.scrollHeight-h.clientHeight;b.style.width=(m>0?Math.min(100,h.scrollTop/m*100):0)+"%";}addEventListener("scroll",u,{passive:true});u();})();</script></body></html>`;
}

function categoryRow(active) {
  const all = ['All Posts', ...CATEGORIES];
  return `<nav class="lnCategories" aria-label="Labour News categories">${all.map(c =>
    `<button type="button" class="lnCat${c === active ? ' active' : ''}" data-ln-category="${esc(c)}" aria-pressed="${c === active}">${esc(c)}</button>`).join('')}</nav>`;
}

function renderIndex(stories) {
  const cards = stories.map((s, i) => `<article class="lnCard" data-ln-card data-category="${esc(s.category)}">
    <a class="lnCardGraph" href="/labour-news/${encodeURIComponent(s.slug)}" aria-label="Read: ${esc(s.title)}">${s.heroImage ? `<img src="${esc(s.heroImage)}" alt="" loading="${i ? 'lazy' : 'eager'}" decoding="async">` : graphSvg(s, false)}</a>
    <div class="lnCardText"><p class="lnMeta"><span>${esc(s.category)}</span> · ${esc(nice(s.publishedAt))} · ${readMinutes(s)} min read</p>
    <h2><a href="/labour-news/${encodeURIComponent(s.slug)}">${esc(s.title)}</a></h2><p>${esc(s.summary)}</p>
    <a class="lnRead" href="/labour-news/${encodeURIComponent(s.slug)}">Read story →</a></div></article>`).join('');
  const body = `<main id="mainContent" class="lnMain"><section class="lnHero"><p class="eyebrow">WorkNaija Daily</p><h1>Labour News</h1><p>One useful work story every week. Wages, hiring, government recruitment and what the figures really mean.</p></section>
  ${categoryRow('All Posts')}
  <section class="lnGrid" aria-label="Labour News stories">${cards || '<p>No labour story is published yet. Please check back after the next weekly update.</p>'}</section>
  <p class="lnEmpty" id="lnEmpty" hidden>No story in this category yet. Choose All Posts to see every published story.</p></main>
  <script>document.querySelectorAll('[data-ln-category]').forEach(function(b){b.addEventListener('click',function(){var c=b.dataset.lnCategory;document.querySelectorAll('[data-ln-category]').forEach(function(x){var on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on));});var shown=0;document.querySelectorAll('[data-ln-card]').forEach(function(card){var on=c==='All Posts'||card.dataset.category===c;card.hidden=!on;if(on)shown++;});document.getElementById('lnEmpty').hidden=shown>0;});});</script>`;
  const schema = { '@context': 'https://schema.org', '@type': 'Blog', name: 'WorkNaija Daily Labour News', url: SITE + '/labour-news', blogPost: stories.map(s => ({ '@type': 'BlogPosting', headline: s.title, url: storyUrl(s), datePublished: s.publishedAt || undefined })) };
  return shell({ title: 'Labour News: wages, hiring and work in Nigeria | WorkNaija Daily', description: 'One useful Nigerian labour story every week, with dated figures, sources and what job seekers should do next.', canonical: SITE + '/labour-news', schema, body });
}

function renderStory(story, stories, jobs) {
  const parsed = parseBody(story.body);
  const toc = parsed.filter(sec => sec.heading).map(sec => ({ heading: sec.heading, id: slugify(sec.heading) }));
  const sections = parsed.map(sec => `<section${sec.heading ? ` id="${esc(slugify(sec.heading))}"` : ''}>${sec.heading ? `<h2>${esc(sec.heading)}</h2>` : ''}${sec.blocks.map(b =>
    b.type === 'ul' ? `<ul>${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : `<p>${esc(b.text)}</p>`).join('')}</section>`).join('');
  const related = (jobs || []).filter(j => j && j.slug && j.title).slice(0, 3);
  const more = stories.filter(s => s.slug !== story.slug).slice(0, 3);
  const shareText = encodeURIComponent(story.title + ' \u2014 ' + storyUrl(story) + '?ref=whatsapp-share');
  const initials = story.author.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'W';
  const body = `<main id="mainContent" class="lnMain lnStoryMain">
  <article class="lnStory">
  <header class="lnStoryHead">
    <p class="lnBreadcrumb"><a href="/labour-news">Labour News</a> <span aria-hidden="true">/</span> <span>${esc(story.category)}</span></p>
    <h1>${esc(story.title)}</h1>
    <p class="lnStandfirst">${esc(story.summary)}</p>
    <div class="lnBylineRow">
      <span class="lnAvatar" aria-hidden="true">${esc(initials)}</span>
      <p class="lnByline"><b>${esc(story.author)}</b><span>${esc(nice(story.publishedAt))} \u00b7 ${readMinutes(story)} min read${story.updatedAt && story.updatedAt !== story.publishedAt ? ' \u00b7 Updated ' + esc(nice(story.updatedAt)) : ''}</span></p>
      <a class="lnShareBtn" href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
    </div>
    ${story.chart.length ? `<aside class="lnGlance" aria-label="At a glance"><h2>At a glance</h2><ul>${story.chart.slice(0,3).map(d => `<li><span>${esc(d.label)}</span><b>${esc(d.display)}</b></li>`).join('')}</ul></aside>` : ''}
  </header>
  <figure class="lnHeroFigure">${story.heroImage ? `<img src="${esc(story.heroImage)}" alt="" decoding="async">` : `<span class="lnGraphDesk">${graphSvg(story, true)}</span><span class="lnGraphMob" aria-hidden="true">${graphSvg(story, false)}</span>`}${story.graphCaption ? `<figcaption>${esc(story.graphCaption)}</figcaption>` : ''}</figure>
  <div class="lnStoryLayout">
    <div class="lnStoryBody">
      <div class="lnArticle">${sections}</div>
      <section class="lnSources"><h2>Sources checked</h2><ul>${story.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} \u2197</a></li>`).join('') || '<li>Source links will be added before this story is promoted.</li>'}</ul>
      <p>Figures are dated in the chart caption. If a source corrects a figure, this story will be updated and the change noted here.</p>
      <p class="lnShareRow"><a class="btn accent" href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a> <a class="btn ghost" href="/labour-news">All labour news</a></p></section>
    </div>
    ${toc.length ? `<aside class="lnToc" aria-label="In this story"><h2>In this story</h2><ol>${toc.map(t => `<li><a href="#${esc(t.id)}">${esc(t.heading)}</a></li>`).join('')}</ol><a class="lnTocJobs" href="/jobs">Browse verified jobs \u2192</a></aside>` : ''}
  </div>
  ${related.length ? `<section class="lnRelated"><h2>Related verified jobs</h2><div class="lnRelatedGrid">${related.map(j => `<article class="job"><h3><a href="/jobs/${encodeURIComponent(j.slug)}">${esc(j.title)}</a></h3><div class="meta"><span class="jobPlace">${esc(j.location || 'Nigeria')}</span></div><a class="btn" href="/jobs/${encodeURIComponent(j.slug)}">View job \u2192</a></article>`).join('')}</div></section>` : ''}
  ${more.length ? `<section class="lnRelated"><h2>More Labour News</h2><div class="lnMoreGrid">${more.map(s => `<a class="lnMoreCard" href="/labour-news/${encodeURIComponent(s.slug)}"><span class="lnMoreGraph">${s.heroImage ? `<img src="${esc(s.heroImage)}" alt="" loading="lazy" decoding="async">` : graphSvg(s, false)}</span><span class="lnMoreText"><span>${esc(s.category)} \u00b7 ${esc(nice(s.publishedAt))}</span><b>${esc(s.title)}</b></span></a>`).join('')}</div></section>` : ''}
  </article></main>`;
  const schema = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: story.title, description: story.summary, datePublished: story.publishedAt || undefined, dateModified: story.updatedAt || story.publishedAt || undefined, author: { '@type': 'Organization', name: story.author }, publisher: { '@type': 'Organization', name: 'WorkNaija Daily', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/og.png' } }, image: story.heroImage || SITE + '/og.png', mainEntityOfPage: storyUrl(story), articleSection: story.category };
  return shell({ title: story.title + ' | Labour News | WorkNaija Daily', description: story.summary, canonical: storyUrl(story), schema, body });
}

module.exports = { SITE, CATEGORIES, esc, slugify, normalize, seedStories, fetchLabourNews, parseBody, readMinutes, storyUrl, graphSvg, renderIndex, renderStory };
