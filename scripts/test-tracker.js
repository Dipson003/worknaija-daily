const assert = require('assert');
const fs = require('fs');
const path = require('path');
const t = require('../assets/tracker.js');

// Old saved ids from both keys merge in as Saved, duplicates collapse.
let items = t.mergeSaved({}, ['1', '2', '2', 3]);
assert.deepStrictEqual(Object.keys(items).sort(), ['1', '2', '3']);
assert.strictEqual(items['1'].stage, 'saved');

// Existing stage/notes survive a later merge with saved ids.
items = t.mergeSaved({ 1: { stage: 'interview', notes: 'Called HR', deadline: '2027-01-05' } }, ['1', '9']);
assert.strictEqual(items['1'].stage, 'interview');
assert.strictEqual(items['1'].notes, 'Called HR');
assert.strictEqual(items['9'].stage, 'saved');

// Bad stage falls back to saved; external entries keep their details.
assert.strictEqual(t.cleanItem({ stage: 'hired' }).stage, 'saved');
const ext = t.cleanItem({ stage: 'applied', external: { title: 'Officer', company: 'Acme', url: 'https://x.example' } });
assert.strictEqual(ext.external.company, 'Acme');

// Counts cover all five stages.
const counts = t.stageCounts({ a: { stage: 'saved' }, b: { stage: 'applied' }, c: { stage: 'applied' },
  d: { stage: 'offer' }, e: { stage: 'rejected' }, f: { stage: 'interview' } });
assert.deepStrictEqual(counts, { saved: 1, applied: 2, interview: 1, offer: 1, rejected: 1 });

// Page wiring: tracker in alerts bundle manifest, no login copy, dock kept.
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/bundles/manifest.json'), 'utf8'));
assert.ok(manifest['alerts.html'].js.files.includes('assets/tracker.js'));
assert.ok(manifest['alerts.html'].css.files.includes('assets/tracker.css'));
const html = fs.readFileSync(path.join(root, 'alerts.html'), 'utf8');
assert.ok(html.includes('Application Tracker'));
assert.ok(html.includes('No login'));
assert.ok(html.includes('mobileBottomNav'));
const css = fs.readFileSync(path.join(root, 'assets/tracker.css'), 'utf8');
assert.ok(css.includes('@media(max-width:900px)'));
assert.ok(css.includes('@media(max-width:560px)'));
console.log('Tracker tests passed: storage merge, stages, counts, external, responsive wiring');

const trackerJs=fs.readFileSync(path.join(root,'assets/tracker.js'),'utf8');
assert.ok(!trackerJs.includes('Backup and privacy'));
assert.ok(!trackerJs.includes('Export backup'));
assert.ok(!trackerJs.includes('Import backup'));
