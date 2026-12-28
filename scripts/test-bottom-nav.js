'use strict';
const fs=require('fs'),assert=require('assert');
const css=fs.readFileSync('assets/bottom-nav.css','utf8');
const js=fs.readFileSync('assets/bottom-nav.js','utf8');
// Canonical homepage dock colours, locked against later page sheets.
assert.ok(css.includes('background:linear-gradient(160deg,rgba(10,32,56,.92),rgba(4,16,31,.96))!important'),'navy dock');
assert.ok(css.includes('background:linear-gradient(150deg,#10b981,#047857)!important'),'emerald pill');
assert.ok(css.includes('a.wnCurrent{background:transparent!important;color:#fff!important'),'white current');
assert.ok(css.includes('a.wnCurrent .wnDockLabel{color:#fff!important}'),'white current label');
assert.ok(css.includes('a.wnCurrent .wnDockIcon{color:#fff!important'),'white current icon');
assert.ok(css.includes('color:#c9b8a6!important'),'muted cream idle');
assert.ok(css.includes('background:#f59e0b!important;color:#071a33!important'),'amber badge');
// No page sheet recolours the dock.
for(const f of ['assets/interview-reference.css','assets/sitewide-warm.css','assets/labour-news.css','assets/editorial.css','assets/logo-constant.css']){
 const s=fs.readFileSync(f,'utf8');
 assert.ok(!/\.wnDockPill\{[^}]*background/.test(s),f+' must not recolour pill');
 assert.ok(!/wnCurrent[^}]*color:(?!#fff)/.test(s),f+' must not recolour current');
}
// Non-dock pages keep homepage colours via visual Jobs pill, no false aria-current.
assert.ok(js.includes("!hasCurrent && item.key === 'jobs'"),'visual Jobs default');
assert.ok(js.includes('aria-current="page"'),'aria present');
// Every public page bundle includes the canonical dock sheet; server pages cache-bust the script.
const manifest=JSON.parse(fs.readFileSync('assets/bundles/manifest.json','utf8'));
for(const [page,v] of Object.entries(manifest)){
 if(page==='admin.html') continue;
 assert.ok(v.css.files.includes('assets/bottom-nav.css'),page+' dock css');
 assert.ok(v.js.files.includes('assets/bottom-nav.js'),page+' dock js');
}
for(const f of ['api/_lib/labour-news.js','api/_lib/seo.js'])
 assert.ok(fs.readFileSync(f,'utf8').includes('/assets/bottom-nav.js?v=20261228a'),f+' cache-bust');
const labour=fs.readFileSync('assets/labour-news.css','utf8');
const labourApi=fs.readFileSync('api/_lib/labour-news.js','utf8');
assert.ok(!labourApi.includes('lnStoryCats'),'story page has no category top row');
assert.ok(labourApi.includes("categoryRow('All Posts')"),'blog index keeps category row');
assert.ok(labour.includes('.lnStoryHead{position:relative;clear:both}'),'story head in flow');
assert.ok(!labourApi.includes('lnHashtags'),'story page has no hashtags line');
// Saved badge must update live on unsave, never stay static until reload.
assert.ok(js.includes("addEventListener('wn-saved-changed', updateSavedBadge)"),'dock listens for saved changes');
assert.ok(js.includes('window.WN_UPDATE_SAVED_BADGE = updateSavedBadge'),'dock badge updater exposed');
assert.ok(js.includes('badge.remove()'),'badge removed at zero saved');
for(const f of ['assets/advanced-ui.js','assets/roadmap.js','assets/job.js','assets/tracker.js'])
 assert.ok(fs.readFileSync(f,'utf8').includes("CustomEvent('wn-saved-changed'"),f+' dispatches saved change');
assert.ok(fs.readFileSync('assets/naija-identity.js','utf8').includes('Removed from saved jobs.'),'unsave toast wording');
console.log('bottom dock colours: canonical homepage dock on every page; saved badge updates live');
// Regression 28 Dec 2026: Tracker Saved 4 but dock badge 5 after unsaving.
// Saved stage is the single source of truth across dock, hearts and keys.
assert.ok(js.includes("localStorage.getItem('worknaijaTrackerV1')"),'dock counts tracker Saved stage');
assert.ok(js.includes("item.stage === 'saved'"),'dock counts saved stage only');
assert.ok(js.includes("e.key === 'worknaijaTrackerV1'"),'dock refreshes on tracker storage change');
const trackerSrc=fs.readFileSync('assets/tracker.js','utf8');
assert.ok(trackerSrc.includes("items[id].stage === 'saved'"),'tracker saved keys mirror Saved stage only');
for(const f of ['assets/advanced-ui.js','assets/roadmap.js','assets/job.js']){
 const s=fs.readFileSync(f,'utf8');
 assert.ok(s.includes('worknaijaTrackerV1'),f+' syncs tracker on heart toggle');
 assert.ok(s.includes("delete items[id]"),f+' unsave removes tracker entry, no resurrection');
}
console.log('saved count regression: dock, hearts, keys and Tracker Saved tab share one count');
