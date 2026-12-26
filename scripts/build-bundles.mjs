import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root = process.cwd();
const outDir = path.join(root, 'assets/bundles');
fs.mkdirSync(outDir, {recursive:true});
const manifestPath = path.join(outDir,'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath,'utf8')) : {};
function localAssets(html, kind) {
  const re = kind === 'css'
    ? /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>|<link\b[^>]*href="([^"]+)"[^>]*rel="stylesheet"[^>]*>/g
    : /<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g;
  const found = [];
  for (const m of html.matchAll(re)) {
    const href = m[1] || m[2];
    if (/^https?:\/\//.test(href)) continue;
    const file = href.split('?')[0].replace(/^\//,'');
    if (!file.startsWith('assets/') || file.startsWith('assets/bundles/')) continue;
    found.push({tag:m[0], href, file});
  }
  return found;
}
function bundle(page, kind, assets) {
  if (!assets.length) return null;
  const parts = assets.map(a => fs.readFileSync(path.join(root,a.file),'utf8'));
  const sep = kind === 'css' ? '\n' : '\n;\n';
  const content = parts.join(sep) + '\n';
  const hash = crypto.createHash('sha256').update(assets.map(a=>a.file).join('\n')+'\0'+content).digest('hex').slice(0,16);
  const name = `${kind}-${hash}.${kind}`;
  fs.writeFileSync(path.join(outDir,name), content);
  return {name, hash, files:assets.map(a=>a.file), bytes:Buffer.byteLength(content), sourceBytes:parts.reduce((n,p)=>n+Buffer.byteLength(p),0)};
}
for (const page of fs.readdirSync(root).filter(f=>f.endsWith('.html')).sort()) {
  let html = fs.readFileSync(path.join(root,page),'utf8');
  const previous = manifest[page] || {};
  manifest[page] = {};
  for (const kind of ['css','js']) {
    let assets = localAssets(html, kind);
    if (!assets.length && previous[kind]?.files?.length) {
      assets = previous[kind].files.map(file => ({tag:'', href:file, file}));
      const b = bundle(page, kind, assets);
      manifest[page][kind] = b;
      if (b) html = html.replace(new RegExp('/assets/bundles/'+kind+'-[a-f0-9]+\.'+kind), '/assets/bundles/'+b.name);
      continue;
    }
    const b = bundle(page, kind, assets);
    manifest[page][kind] = b;
    if (!b) continue;
    let inserted = false;
    for (const a of assets) {
      const replacement = inserted ? '' : (kind === 'css'
        ? `<link rel="stylesheet" href="/assets/bundles/${b.name}">`
        : `<script src="/assets/bundles/${b.name}"></script>`);
      html = html.replace(a.tag, replacement);
      inserted = true;
    }
  }
  fs.writeFileSync(path.join(root,page), html);
}
fs.writeFileSync(path.join(root,'assets/bundles/manifest.json'), JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
