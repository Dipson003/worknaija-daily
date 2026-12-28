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

function drawJob(job) {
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

  return cv.px;
}
function renderJobOg(job) { return encodePng(drawJob(job)); }

/* Baseline JPEG encoder (4:4:4, quality 85). WhatsApp's preview fetcher is
   happiest with a plain .jpg and no query string, so job cards ship as JPEG. */
const QY=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
const QC=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99];
const ZIG=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
const DC_L_BITS=[0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0],DC_L_VALS=[0,1,2,3,4,5,6,7,8,9,10,11];
const DC_C_BITS=[0,3,1,1,1,1,1,1,1,1,1,0,0,0,0,0],DC_C_VALS=[0,1,2,3,4,5,6,7,8,9,10,11];
const AC_L_BITS=[0,2,1,3,3,2,4,3,5,5,4,4,0,0,1,0x7d];
const AC_L_VALS=[0x01,0x02,0x03,0x00,0x04,0x11,0x05,0x12,0x21,0x31,0x41,0x06,0x13,0x51,0x61,0x07,0x22,0x71,0x14,0x32,0x81,0x91,0xa1,0x08,0x23,0x42,0xb1,0xc1,0x15,0x52,0xd1,0xf0,0x24,0x33,0x62,0x72,0x82,0x09,0x0a,0x16,0x17,0x18,0x19,0x1a,0x25,0x26,0x27,0x28,0x29,0x2a,0x34,0x35,0x36,0x37,0x38,0x39,0x3a,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4a,0x53,0x54,0x55,0x56,0x57,0x58,0x59,0x5a,0x63,0x64,0x65,0x66,0x67,0x68,0x69,0x6a,0x73,0x74,0x75,0x76,0x77,0x78,0x79,0x7a,0x83,0x84,0x85,0x86,0x87,0x88,0x89,0x8a,0x92,0x93,0x94,0x95,0x96,0x97,0x98,0x99,0x9a,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xb2,0xb3,0xb4,0xb5,0xb6,0xb7,0xb8,0xb9,0xba,0xc2,0xc3,0xc4,0xc5,0xc6,0xc7,0xc8,0xc9,0xca,0xd2,0xd3,0xd4,0xd5,0xd6,0xd7,0xd8,0xd9,0xda,0xe1,0xe2,0xe3,0xe4,0xe5,0xe6,0xe7,0xe8,0xe9,0xea,0xf1,0xf2,0xf3,0xf4,0xf5,0xf6,0xf7,0xf8,0xf9,0xfa];
const AC_C_BITS=[0,2,1,2,4,4,3,4,7,5,4,4,0,1,2,0x77];
const AC_C_VALS=[0x00,0x01,0x02,0x03,0x11,0x04,0x05,0x21,0x31,0x06,0x12,0x41,0x51,0x07,0x61,0x71,0x13,0x22,0x32,0x81,0x08,0x14,0x42,0x91,0xa1,0xb1,0xc1,0x09,0x23,0x33,0x52,0xf0,0x15,0x62,0x72,0xd1,0x0a,0x16,0x24,0x34,0xe1,0x25,0xf1,0x17,0x18,0x19,0x1a,0x26,0x27,0x28,0x29,0x2a,0x35,0x36,0x37,0x38,0x39,0x3a,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4a,0x53,0x54,0x55,0x56,0x57,0x58,0x59,0x5a,0x63,0x64,0x65,0x66,0x67,0x68,0x69,0x6a,0x73,0x74,0x75,0x76,0x77,0x78,0x79,0x7a,0x82,0x83,0x84,0x85,0x86,0x87,0x88,0x89,0x8a,0x92,0x93,0x94,0x95,0x96,0x97,0x98,0x99,0x9a,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xb2,0xb3,0xb4,0xb5,0xb6,0xb7,0xb8,0xb9,0xba,0xc2,0xc3,0xc4,0xc5,0xc6,0xc7,0xc8,0xc9,0xca,0xd2,0xd3,0xd4,0xd5,0xd6,0xd7,0xd8,0xd9,0xda,0xe2,0xe3,0xe4,0xe5,0xe6,0xe7,0xe8,0xe9,0xea,0xf2,0xf3,0xf4,0xf5,0xf6,0xf7,0xf8,0xf9,0xfa];
function huffTable(bits,vals){const codes={};let code=0,k=0;for(let len=1;len<=16;len++){for(let i=0;i<bits[len-1];i++){codes[vals[k++]]={code,len};code++;}code<<=1;}return codes;}
const H_DC_L=huffTable(DC_L_BITS,DC_L_VALS),H_DC_C=huffTable(DC_C_BITS,DC_C_VALS),H_AC_L=huffTable(AC_L_BITS,AC_L_VALS),H_AC_C=huffTable(AC_C_BITS,AC_C_VALS);
const COS=[];for(let u=0;u<8;u++){COS.push([]);for(let x=0;x<8;x++)COS[u].push(Math.cos((2*x+1)*u*Math.PI/16));}
function encodeJpeg(px){
 const quality=72,scale=quality<50?5000/quality:200-quality*2;
 const qy=QY.map(v=>Math.max(1,Math.floor((v*scale+50)/100))),qc=QC.map(v=>Math.max(1,Math.floor((v*scale+50)/100)));
 const out=[];let bitBuf=0,bitCnt=0;
 const pushBytes=a=>{for(const b of a)out.push(b);};
 const marker=(m,data)=>{out.push(0xff,m);if(data){out.push((data.length+2)>>8,(data.length+2)&255);pushBytes(data);}};
 const writeBits=(code,len)=>{bitBuf=(bitBuf<<len)|code;bitCnt+=len;while(bitCnt>=8){bitCnt-=8;const b=(bitBuf>>bitCnt)&255;out.push(b);if(b===0xff)out.push(0);}bitBuf&=((1<<bitCnt)-1);};
 const cat=v=>{let n=0;v=Math.abs(v);while(v){n++;v>>=1;}return n;};
 function encodeBlock(block,q,dcTable,acTable,pred){
  const coef=new Array(64);
  for(let v=0;v<8;v++)for(let u=0;u<8;u++){
   let sum=0;for(let y=0;y<8;y++){let row=0;for(let x=0;x<8;x++)row+=block[y*8+x]*COS[u][x];sum+=row*COS[v][y];}
   const cu=u===0?Math.SQRT1_2:1,cv=v===0?Math.SQRT1_2:1;
   coef[v*8+u]=Math.round((cu*cv/4)*sum/q[v*8+u]);
  }
  const zz=ZIG.map(i=>coef[i]);
  const diff=zz[0]-pred,n=cat(diff),dc=dcTable[n];
  writeBits(dc.code,dc.len);
  if(n)writeBits(diff>=0?diff:diff+(1<<n)-1,n);
  let run=0;
  for(let i=1;i<64;i++){
   if(!zz[i]){run++;continue;}
   while(run>15){const z=acTable[0xf0];writeBits(z.code,z.len);run-=16;}
   const s=cat(zz[i]),ac=acTable[(run<<4)|s];
   writeBits(ac.code,ac.len);
   writeBits(zz[i]>=0?zz[i]:zz[i]+(1<<s)-1,s);
   run=0;
  }
  if(run){const eob=acTable[0];writeBits(eob.code,eob.len);}
  return zz[0];
 }
 marker(0xd8);
 marker(0xe0,[0x4a,0x46,0x49,0x46,0,1,1,0,0,1,0,1,0,0]);
 marker(0xdb,[0,...ZIG.map(i=>qy[i])]);
 marker(0xdb,[1,...ZIG.map(i=>qc[i])]);
 marker(0xc0,[8,H>>8,H&255,W>>8,W&255,3,1,0x11,0,2,0x11,1,3,0x11,1]);
 const dht=(cls,id,bits,vals)=>marker(0xc4,[(cls<<4)|id,...bits,...vals]);
 dht(0,0,DC_L_BITS,DC_L_VALS);dht(1,0,AC_L_BITS,AC_L_VALS);dht(0,1,DC_C_BITS,DC_C_VALS);dht(1,1,AC_C_BITS,AC_C_VALS);
 marker(0xda,[3,1,0x00,2,0x11,3,0x11,0,63,0]);
 let predY=0,predCb=0,predCr=0;
 const by=new Array(64),bcb=new Array(64),bcr=new Array(64);
 for(let byy=0;byy<H;byy+=8)for(let bxx=0;bxx<W;bxx+=8){
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
   const sx=Math.min(W-1,bxx+x),sy=Math.min(H-1,byy+y),i=(sy*W+sx)*3;
   const r=px[i],g=px[i+1],b=px[i+2],k=y*8+x;
   by[k]=0.299*r+0.587*g+0.114*b-128;
   bcb[k]=-0.16873589*r-0.33126411*g+0.5*b;
   bcr[k]=0.5*r-0.41868759*g-0.08131241*b;
  }
  predY=encodeBlock(by,qy,H_DC_L,H_AC_L,predY);
  predCb=encodeBlock(bcb,qc,H_DC_C,H_AC_C,predCb);
  predCr=encodeBlock(bcr,qc,H_DC_C,H_AC_C,predCr);
 }
 if(bitCnt){const b=((bitBuf<<(8-bitCnt))|((1<<(8-bitCnt))-1))&255;out.push(b);if(b===0xff)out.push(0);}
 marker(0xd9);
 return Buffer.from(out);
}
function renderJobOgJpeg(job){return encodeJpeg(drawJob(job));}

module.exports = { renderJobOg, renderJobOgJpeg, clean, WIDTH: W, HEIGHT: H };
