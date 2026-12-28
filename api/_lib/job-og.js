'use strict';
/* Dynamic 1200x630 job share image (PNG) with no external dependencies.
   Layout keeps every essential line centred inside x=220..980 so WhatsApp's
   square thumbnail crop still shows logo, title, company, pay and deadline. */
const zlib = require('zlib');
const FONTS = require('./og-fonts');

const W = 1200, H = 630;
const INK = [16, 35, 59], CREAM = [255, 246, 234], WHITE = [255, 255, 255];
const PEACH = [246, 201, 168], GREEN = [4, 120, 87], MUTED = [91, 74, 56], LINE = [240, 220, 196];

const inflated = {};
function font(name) {
  if (!inflated[name]) {
    const f = FONTS[name];
    inflated[name] = { size: f.size, meta: f.meta, pixels: zlib.inflateSync(Buffer.from(f.data, 'base64')) };
  }
  return inflated[name];
}
const SUPPORTED = new Set(Object.keys(FONTS.sans.meta));
function clean(v) {
  return String(v ?? '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ').trim()
    .split('').map(c => (SUPPORTED.has(c) ? c : ' ')).join('')
    .replace(/\s+/g, ' ').trim();
}

function canvas() {
  const px = new Uint8Array(W * H * 3);
  const blend = (x, y, rgb, a) => {
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 3, t = Math.min(1, a);
    px[i] += (rgb[0] - px[i]) * t;
    px[i + 1] += (rgb[1] - px[i + 1]) * t;
    px[i + 2] += (rgb[2] - px[i + 2]) * t;
  };
  const fill = (x, y, w, h, rgb) => {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) blend(i, j, rgb, 1);
  };
  const rounded = (x, y, w, h, r, rgb, border) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const dx = Math.max(x + r - i, i - (x + w - r - 1), 0);
      const dy = Math.max(y + r - j, j - (y + h - r - 1), 0);
      const d = Math.hypot(dx, dy);
      if (d <= r) blend(i, j, border && d > r - 3 ? border : rgb, Math.min(1, r - d + 0.5));
    }
  };
  const circle = (cx, cy, r, rgb, a) => {
    for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) {
      const d = Math.hypot(i - cx, j - cy);
      if (d <= r) blend(i, j, rgb, a * Math.min(1, r - d + 0.5));
    }
  };
  const measure = (text, size, name, tracking = 0) => {
    const f = font(name), s = size / f.size;
    let w = 0;
    for (const c of text) { const g = f.meta[c]; if (g) w += g[0] * s + tracking; }
    return text.length ? w - tracking : 0;
  };
  const drawText = (text, cx, baseline, size, name, rgb, tracking = 0) => {
    const f = font(name), s = size / f.size;
    let pen = cx - measure(text, size, name, tracking) / 2;
    for (const c of text) {
      const g = f.meta[c];
      if (!g) continue;
      const [adv, xoff, yoff, gw, gh, off] = g;
      if (gw && gh) {
        const dx0 = Math.round(pen + xoff * s), dy0 = Math.round(baseline + yoff * s);
        const dw = Math.max(1, Math.round(gw * s)), dh = Math.max(1, Math.round(gh * s));
        for (let j = 0; j < dh; j++) {
          const sy = Math.min(gh - 1, Math.floor((j + 0.5) / s));
          for (let i = 0; i < dw; i++) {
            const sx = Math.min(gw - 1, Math.floor((i + 0.5) / s));
            const a = f.pixels[off + sy * gw + sx] * 17 / 255;
            if (a) blend(dx0 + i, dy0 + j, rgb, a);
          }
        }
      }
      pen += adv * s + tracking;
    }
  };
  return { px, fill, rounded, circle, measure, drawText };
}

function wrap(cv, text, size, name, maxWidth, maxLines) {
  const words = clean(text).split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (cv.measure(next, size, name) <= maxWidth || !line) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && cv.measure(last + '…', size, name) > maxWidth) last = last.slice(0, -1).trim();
    kept[maxLines - 1] = last + '…';
    return kept;
  }
  return lines;
}
function fitSize(cv, text, name, maxWidth, sizes) {
  for (const size of sizes) if (cv.measure(clean(text), size, name) <= maxWidth) return size;
  return sizes[sizes.length - 1];
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(px) {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderJobOg(job) {
  const cv = canvas();
  const cx = W / 2, safe = 640; // text width that survives a square thumbnail crop
  cv.fill(0, 0, W, H, CREAM);
  cv.circle(90, 40, 190, PEACH, 0.35);
  cv.circle(1130, 610, 220, PEACH, 0.35);
  cv.circle(1120, 60, 90, GREEN, 0.12);
  cv.rounded(56, 42, W - 112, H - 84, 36, WHITE, LINE);

  // Logo lockup, centred.
  const brand = 'WorkNaija Daily';
  const brandSize = 46, tile = 66, gap = 18;
  const brandW = cv.measure(brand, brandSize, 'serif');
  const lockX = cx - (tile + gap + brandW) / 2, lockY = 76;
  cv.rounded(Math.round(lockX), lockY, tile, tile, 18, INK);
  cv.fill(Math.round(lockX) + 8, lockY + tile - 10, tile - 16, 5, GREEN);
  cv.drawText('W', lockX + tile / 2, lockY + 50, 44, 'serif', WHITE);
  cv.drawText(brand, lockX + tile + gap + brandW / 2, lockY + 50, brandSize, 'serif', INK);

  // Eyebrow pill.
  let eyebrow = clean('Checked job' + (job.category ? '  •  ' + job.category : '')).toUpperCase();
  const eyeSize = fitSize(cv, eyebrow, 'sans', safe - 80, [23, 21, 19]);
  eyebrow = wrap(cv, eyebrow, eyeSize, 'sans', safe - 80, 1)[0] || 'CHECKED JOB';
  const eyeW = Math.min(safe, cv.measure(eyebrow, eyeSize, 'sans', 2) + 56);
  cv.rounded(Math.round(cx - eyeW / 2), 162, Math.round(eyeW), 40, 20, [255, 240, 224]);
  cv.drawText(eyebrow, cx, 190, eyeSize, 'sans', MUTED, 2);

  // Title: largest size that fits in at most 3 centred lines.
  let titleLines = [], titleSize = 44;
  for (const size of [66, 60, 54, 48, 44, 40]) {
    const lines = wrap(cv, job.title, size, 'serif', 720, 3);
    titleLines = lines; titleSize = size;
    if (lines.length <= 2) break;
  }
  const lineH = Math.round(titleSize * 1.12);
  let y = titleLines.length === 1 ? 262 + lineH / 2 : titleLines.length === 3 ? 244 : 262;
  for (const line of titleLines) { cv.drawText(line, cx, y, titleSize, 'serif', INK); y += lineH; }
  const titleEnd = y - lineH;

  // Company.
  const company = clean(job.company);
  const compSize = fitSize(cv, company, 'sans', 620, [37, 34, 31, 28, 26]);
  const compLines = wrap(cv, company, compSize, 'sans', 620, 2);
  const compLineH = Math.round(compSize * 1.15);

  // Facts band: pay, location, deadline.
  const bandY = 448, bandH = 128;
  y = Math.min(Math.max(titleEnd + 54, 380), bandY - 16 - (compLines.length - 1) * compLineH);
  for (const line of compLines) { cv.drawText(line, cx, y, compSize, 'sans', MUTED); y += compLineH; }
  cv.rounded(220, bandY, 760, bandH, 26, INK);
  let salary = clean(job.salaryDisplay || 'Salary not stated');
  // Long pay notes ("..., normally starting towards the lower end") keep
  // their first clause on the card; the full text stays on the job page.
  if (salary.length > 42 || cv.measure(salary, 29, 'sans') > safe - 70) {
    const clause = salary.split(/;\s|,\s(?=[A-Za-z])/)[0].trim();
    if (clause.length >= 12) salary = clause;
  }
  const salSize = fitSize(cv, salary, 'sans', safe - 70, [38, 35, 32, 29, 26]);
  salary = wrap(cv, salary, salSize, 'sans', safe - 70, 1)[0] || 'Salary not stated';
  cv.drawText(salary, cx, bandY + 46, salSize, 'sans', WHITE);
  const locationLine = wrap(cv, job.location || 'Nigeria', 28, 'sans', safe - 70, 1)[0] || 'Nigeria';
  cv.drawText(locationLine, cx, bandY + 86, 28, 'sans', PEACH);
  cv.drawText(clean(job.deadlineText ? 'Deadline ' + job.deadlineText : 'Deadline not stated'), cx, bandY + 118, 28, 'sans', PEACH);

  return encodePng(cv.px);
}

module.exports = { renderJobOg, clean, WIDTH: W, HEIGHT: H };
