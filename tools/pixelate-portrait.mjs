// Fotka → pixelový portrét (src/art/portrait.js).
// Použití (macOS, používá vestavěný `sips`):
//   node tools/pixelate-portrait.mjs reference/povsik-tri-obdobi.png
// Volby: --crop x,y,w,h  --size w,h  --colors n  --out src/art/portrait.js
// Výsledek se dá ručně doladit přímo v textu (každý znak = 1 pixel).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { readBmp, writePng } from './png.mjs';

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
if (!input) {
  console.error('Použití: node tools/pixelate-portrait.mjs <fotka.png> [--crop x,y,w,h] [--size w,h] [--colors n]');
  process.exit(1);
}
const [cx, cy, cw, ch] = opt('crop', '530,20,240,280').split(',').map(Number);
const [tw, th] = opt('size', '60,70').split(',').map(Number);
const nColors = Number(opt('colors', '22'));
const outFile = opt('out', 'src/art/portrait.js');

mkdirSync('preview', { recursive: true });
const bmpPath = 'preview/_portrait-crop.bmp';
execFileSync('sips', ['-c', String(ch), String(cw), '--cropOffset', String(cy), String(cx), input, '--out', 'preview/_portrait-crop.png'], { stdio: 'ignore' });
execFileSync('sips', ['-s', 'format', 'bmp', 'preview/_portrait-crop.png', '--out', bmpPath], { stdio: 'ignore' });
const img = readBmp(bmpPath);

// 1) Bílé pozadí → průhledné (flood fill od okrajů, aby zůstal bílý vous).
const isBg = (i) => {
  const r = img.data[i], g = img.data[i + 1], b = img.data[i + 2];
  return r > 232 && g > 232 && b > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 28;
};
const mask = new Uint8Array(img.w * img.h);
const stack = [];
for (let x = 0; x < img.w; x++) stack.push([x, 0], [x, img.h - 1]);
for (let y = 0; y < img.h; y++) stack.push([0, y], [img.w - 1, y]);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
  const p = y * img.w + x;
  if (mask[p] || !isBg(p * 4)) continue;
  mask[p] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}

// 2) Kvantizace v plném rozlišení (k-means, deterministická inicializace podle jasu).
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const full = [];
for (let p = 0; p < img.w * img.h; p++) if (!mask[p]) full.push([img.data[p * 4], img.data[p * 4 + 1], img.data[p * 4 + 2]]);
const sample = full.filter((_, i) => i % 3 === 0);
const sorted = [...sample].sort((a, b) => lum(a) - lum(b));
let centers = Array.from({ length: nColors }, (_, i) => [...sorted[Math.floor(((i + 0.5) / nColors) * sorted.length)]]);
const dist = (a, b) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11;
const nearest = (c) => {
  let best = 0, bd = Infinity;
  for (let i = 0; i < centers.length; i++) { const d = dist(c, centers[i]); if (d < bd) { bd = d; best = i; } }
  return best;
};
for (let iter = 0; iter < 25; iter++) {
  const acc = centers.map(() => [0, 0, 0, 0]);
  for (const c of sample) { const i = nearest(c); acc[i][0] += c[0]; acc[i][1] += c[1]; acc[i][2] += c[2]; acc[i][3]++; }
  centers = centers.map((m, i) => (acc[i][3] ? [acc[i][0] / acc[i][3], acc[i][1] / acc[i][3], acc[i][2] / acc[i][3]] : m));
}
centers.sort((a, b) => lum(a) - lum(b));
const qi = new Int16Array(img.w * img.h).fill(-1);
for (let p = 0; p < img.w * img.h; p++) if (!mask[p]) qi[p] = nearest([img.data[p * 4], img.data[p * 4 + 1], img.data[p * 4 + 2]]);

// 3) Zmenšení: v každém bloku vyhraje nejčastější barva (tmavé detaily jako oči mají váhu navíc).
const idx = [];
const sx = img.w / tw, sy = img.h / th;
for (let y = 0; y < th; y++) {
  for (let x = 0; x < tw; x++) {
    const votes = new Map();
    let total = 0, transparent = 0;
    for (let yy = Math.floor(y * sy); yy < Math.floor((y + 1) * sy); yy++) {
      for (let xx = Math.floor(x * sx); xx < Math.floor((x + 1) * sx); xx++) {
        total++;
        const q = qi[yy * img.w + xx];
        if (q < 0) { transparent++; continue; }
        const w = q < 3 ? 1.6 : 1; // nejtmavší barvy (oči, obrysy) neztratit
        votes.set(q, (votes.get(q) || 0) + w);
      }
    }
    if (transparent / total >= 0.5) { idx.push(-1); continue; }
    let best = -1, bv = -1;
    for (const [q, v] of votes) if (v > bv) { bv = v; best = q; }
    idx.push(best);
  }
}

// 5) Výstup: znaky palety (od nejtmavší), '.' = průhledná.
// 4) Úklid šumu: osamocený pixel převezme nejčastější barvu sousedů, pokud se jí podobá
//    (tmavé detaily jako oči a ústa zůstanou, protože se od okolí výrazně liší).
for (let pass = 0; pass < 2; pass++) {
  const src = idx.slice();
  for (let y = 1; y < th - 1; y++) {
    for (let x = 1; x < tw - 1; x++) {
      const q = src[y * tw + x];
      if (q < 0) continue;
      const counts = new Map();
      let same = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const n = src[(y + dy) * tw + x + dx];
        if (n === q) same++;
        if (n >= 0) counts.set(n, (counts.get(n) || 0) + 1);
      }
      if (same > 1) continue;
      let best = q, bc = 0;
      for (const [n, c] of counts) if (c > bc) { bc = c; best = n; }
      if (best !== q && dist(centers[q], centers[best]) < 1400) idx[y * tw + x] = best;
    }
  }
}

// 5) Tmavý obrys kolem siluety (portrét pak drží na jakémkoli pozadí).
const OUTLINE = centers.length;
centers.push([42, 24, 16]);
{
  const src = idx.slice();
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    if (src[y * tw + x] >= 0) continue;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx >= 0 && ny >= 0 && nx < tw && ny < th && src[ny * tw + nx] >= 0;
    });
    if (near) idx[y * tw + x] = OUTLINE;
  }
}

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rows = [];
for (let y = 0; y < th; y++) {
  let row = '';
  for (let x = 0; x < tw; x++) {
    const q = idx[y * tw + x];
    row += q >= 0 ? CHARS[q] : '.';
  }
  rows.push(row);
}
const palette = Object.fromEntries(centers.map((c, i) => [CHARS[i], toHex(c)]));
const js = `// Pixelový portrét Jaroslava Povšíka (vygenerováno nástrojem tools/pixelate-portrait.mjs, pak ručně doladěno).
// Každý znak = 1 pixel, '.' = průhledná. Barvy jsou v paletě níže.
export const PORTRAIT = {
  palette: ${JSON.stringify(palette, null, 2).replace(/\n/g, '\n  ')},
  rows: [
${rows.map((r) => `    '${r}',`).join('\n')}
  ],
};
`;
writeFileSync(outFile, js);

// Náhled
const rgba = new Uint8ClampedArray(tw * th * 4);
rows.forEach((r, y) => [...r].forEach((ch, x) => {
  if (ch === '.') return;
  const c = centers[CHARS.indexOf(ch)];
  rgba.set([c[0], c[1], c[2], 255], (y * tw + x) * 4);
}));
writePng('preview/' + outFile.split('/').pop().replace('.js', '') + '.png', tw, th, rgba, 6);
console.log(`Hotovo: ${outFile} (${tw}×${th}, ${nColors} barev), náhled v preview/`);
