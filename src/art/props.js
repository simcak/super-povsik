// Rekvizity v levelu: píchačky (checkpoint), 8. brána se závorou (cíl), pneumatiky,
// montážní pás, zvedací plošina, nosník, palety a dekorace.
import { PixelBuffer, mix, rng } from '../engine/pixels.js';
import { drawText, textWidth, FONT, TINY } from '../engine/font.js';
import { KOVO_BLUE } from './palette.js';

const OUT = '#16131a';

// ── Píchačky (docházkový terminál) = checkpoint ───────────────────────────────
function timeClock(state) {
  const b = new PixelBuffer(16, 32);
  // sloupek a podstavec
  b.fillRect(6, 14, 4, 16, '#59606b');
  b.vline(6, 14, 29, '#8a93a0');
  b.fillRect(3, 29, 10, 3, '#3f444d');
  b.hline(3, 12, 29, '#6c737e');
  // skříňka
  b.fillRect(1, 0, 14, 15, '#b9c2cc');
  b.hline(1, 14, 0, '#e4eaf0');
  b.vline(14, 1, 14, '#8a93a0');
  b.hline(1, 14, 14, '#7b838e');
  // ciferník
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
    if (x * x + y * y <= 10) b.set(6 + x, 5 + y, '#ffffff');
  }
  b.vline(6, 3, 5, '#222'); b.hline(6, 8, 5, '#222');
  // displej a štěrbina
  b.fillRect(2, 10, 8, 3, '#1d2a22');
  b.hline(3, 8, 11, state === 'off' ? '#2f6a40' : '#7dff9a');
  b.fillRect(11, 9, 3, 1, '#222');
  // kontrolka
  const lamp = state === 'off' ? '#e8323a' : '#40ff70';
  b.fillRect(11, 3, 3, 3, lamp);
  b.set(11, 3, '#ffffff');
  // píchací karta
  if (state !== 'off') {
    b.fillRect(11, 5 + (state === 'punch' ? 3 : 0), 3, 5, '#fff4c8');
    b.hline(11, 13, 7 + (state === 'punch' ? 3 : 0), '#d84a4a');
  }
  return b.outline(OUT);
}

export function buildCheckpoint() {
  return { off: timeClock('off'), punch: timeClock('punch'), on: timeClock('on') };
}

// ── 8. brána se závorou (cíl levelu) ────────────────────────────────────────
export const GATE_LABEL = '8. BRÁNA';

export function buildGatehouse() {
  const W = 56, H = 64;
  const b = new PixelBuffer(W, H);
  // cedule
  b.fillRect(1, 0, 54, 12, KOVO_BLUE.main);
  b.hline(1, 54, 0, KOVO_BLUE.light);
  drawText(b, GATE_LABEL, Math.round((56 - textWidth(GATE_LABEL)) / 2), 0, '#ffffff', FONT);
  // budka
  b.fillRect(2, 14, 52, 50, '#e8dcc0');
  b.fillRect(0, 12, 56, 3, '#5a5f6a');
  b.hline(0, 55, 12, '#8a909b');
  b.vline(53, 15, 63, '#c2b597');
  // okno
  b.fillRect(6, 20, 34, 18, '#3c5a78');
  b.fillRect(7, 21, 32, 16, '#8fcbec');
  for (let i = 0; i < 6; i++) b.set(10 + i, 23 + i, '#e8f8ff');
  b.vline(23, 21, 36, '#3c5a78');
  // vrátný za oknem (drobná postava)
  b.fillRect(29, 27, 6, 6, '#f0c09a');
  b.fillRect(28, 25, 8, 3, '#3a5a9a');
  b.fillRect(27, 33, 10, 4, '#3a5a9a');
  // dveře
  b.fillRect(42, 30, 9, 34, '#8a6a4a');
  b.vline(42, 30, 63, '#5a4430');
  b.set(49, 46, '#ffd24a');
  // podezdívka
  b.fillRect(2, 58, 52, 6, '#a89a80');
  return b.outline(OUT);
}

/** Závora: snímky od zavřené (0) po otevřenou (frames-1). Otáčí se kolem levého konce. */
export function buildBarrier(frames = 8) {
  const L = 60;
  const bar = new PixelBuffer(L, 5);
  for (let x = 0; x < L; x++) {
    const red = Math.floor(x / 6) % 2 === 0;
    for (let y = 1; y < 4; y++) bar.set(x, y, red ? '#e0303a' : '#ffffff');
  }
  bar.outline(OUT);
  const out = [];
  const S = L + 4;
  for (let f = 0; f < frames; f++) {
    const ang = (-f / (frames - 1)) * (Math.PI * 0.47);
    const b = new PixelBuffer(S, S);
    const cos = Math.cos(ang), sin = Math.sin(ang);
    // otočení po pixelech (nejbližší soused)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - 2, dy = y - (S - 4);
      const sx = Math.round(dx * cos + dy * sin);
      const sy = Math.round(-dx * sin + dy * cos) + 2;
      if (sx < 0 || sy < 0 || sx >= bar.w || sy >= bar.h) continue;
      const i = (sy * bar.w + sx) * 4;
      if (bar.data[i + 3]) b.set(x, y, [bar.data[i], bar.data[i + 1], bar.data[i + 2], 255]);
    }
    out.push(b);
  }
  // sloupek se závěsem
  const post = new PixelBuffer(10, 24);
  post.fillRect(2, 0, 6, 24, '#2a2a30');
  for (let y = 0; y < 24; y += 4) post.fillRect(3, y, 4, 2, '#ffd23a');
  post.fillRect(1, 0, 8, 5, '#3a3f4a');
  post.outline(OUT);
  return { frames: out, post, pivotY: S - 4 };
}

// ── Dlaždice-rekvizity ───────────────────────────────────────────────────────
export function buildTires() {
  const draw = (squash) => {
    const b = new PixelBuffer(16, 16);
    const h = 7 - squash;
    for (let i = 0; i < 2; i++) {
      const y = 16 - (i + 1) * (h + 1);
      b.fillRect(1, y, 14, h, '#26262c');
      b.hline(2, 13, y, '#4a4a54');
      b.fillRect(5, y + 2, 6, Math.max(1, h - 4), '#8a909a');
      b.hline(1, 14, y + h - 1, '#121216');
    }
    if (squash) b.hline(0, 15, 16 - 2 * (h + 1) - 1, '#ffd24a');
    return b.outline(OUT);
  };
  return [draw(0), draw(2)];
}

export function buildConveyor() {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const b = new PixelBuffer(16, 16);
    b.fillRect(0, 0, 16, 5, '#2a2a30');
    b.hline(0, 15, 0, '#4a4a54');
    for (let x = -8; x < 24; x += 8) {
      const cx = x + f * 2;
      [[0, 2], [1, 1], [1, 3], [2, 2]].forEach(([dx, dy]) => b.set(cx + dx, dy, '#ffd23a'));
    }
    b.fillRect(0, 5, 16, 11, '#6a7380');
    b.hline(0, 15, 5, '#3a3f48');
    for (const cx of [4, 12]) {
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
        if (x * x + y * y <= 9) b.set(cx + x, 10 + y, x * x + y * y <= 2 ? '#c8d0da' : '#3a3f48');
      }
      const a = (f * Math.PI) / 4;
      b.set(cx + Math.round(Math.cos(a) * 2), 10 + Math.round(Math.sin(a) * 2), '#ffffff');
    }
    b.hline(0, 15, 15, '#2a2e36');
    frames.push(b);
  }
  return frames;
}

export function buildLift() {
  const b = new PixelBuffer(32, 10);
  b.fillRect(0, 0, 32, 6, '#f2b21e');
  b.hline(0, 31, 0, '#ffe08a');
  for (let x = 0; x < 32; x += 6) for (let i = 0; i < 3; i++) b.vline(x + i, 6, 9, i < 2 ? '#1c1c22' : '#f2b21e');
  b.fillRect(0, 6, 32, 4, '#2a2a30');
  for (let x = 0; x < 32; x += 6) { b.set(x + 3, 7, '#ffd23a'); b.set(x + 4, 8, '#ffd23a'); b.set(x + 2, 8, '#ffd23a'); }
  for (const x of [2, 29]) b.set(x, 3, '#8a6a10');
  return b.outline(OUT);
}

export function buildGirder() {
  const b = new PixelBuffer(16, 8);
  b.fillRect(0, 0, 16, 2, '#e0663a');
  b.hline(0, 15, 0, '#ffa070');
  b.fillRect(0, 2, 16, 4, '#b8452a');
  for (const x of [3, 11]) b.fillRect(x, 3, 2, 2, '#3a1a12');
  b.fillRect(0, 6, 16, 2, '#8a3020');
  return b;
}

export function buildPallet() {
  const b = new PixelBuffer(16, 16);
  const plank = '#c8955a', dark = '#8a5f34', light = '#e6b880';
  for (let i = 0; i < 2; i++) {
    const y = i * 8;
    b.fillRect(0, y, 16, 2, plank);
    b.hline(0, 15, y, light);
    b.fillRect(0, y + 2, 2, 4, dark); b.fillRect(7, y + 2, 2, 4, dark); b.fillRect(14, y + 2, 2, 4, dark);
    b.fillRect(0, y + 6, 16, 2, plank);
    b.hline(0, 15, y + 7, dark);
  }
  return b;
}

// ── Dekorace ─────────────────────────────────────────────────────────────────
export function buildCone() {
  const b = new PixelBuffer(10, 13);
  for (let y = 0; y < 10; y++) {
    const half = 1 + Math.floor(y / 3);
    b.hline(5 - half, 4 + half, y, y === 3 || y === 4 || y === 7 ? '#ffffff' : '#ff7a1a');
  }
  b.fillRect(0, 10, 10, 2, '#e05a10');
  b.hline(0, 9, 12, '#3a2a20');
  return b.outline(OUT);
}

export function buildRoadSign() {
  const W = 82, H = 66;
  const b = new PixelBuffer(W, H);
  b.fillRect(16, 30, 3, 36, '#7a828e');
  b.fillRect(63, 30, 3, 36, '#7a828e');
  b.fillRect(1, 0, 80, 32, '#1f8a4a');
  b.fillRect(2, 1, 78, 30, '#ffffff');
  b.fillRect(3, 2, 76, 28, '#1f8a4a');
  // značka dálnice D10
  b.fillRect(5, 5, 16, 9, '#d8303a');
  drawText(b, 'D10', 7, 7, '#ffffff', TINY);
  drawText(b, 'MLADÁ', 26, 2, '#ffffff', FONT);
  // šipka doprava (tudy do Boleslavi)
  const ax = 63, ay = 8;
  b.fillRect(ax, ay - 1, 7, 3, '#ffe24a');
  for (let i = 0; i < 5; i++) b.vline(ax + 7 + i, ay - (4 - i), ay + (4 - i), '#ffe24a');
  drawText(b, 'BOLESLAV', Math.round((W - textWidth('BOLESLAV')) / 2), 15, '#ffffff', FONT);
  return b.outline(OUT);
}

export function buildLamp() {
  const b = new PixelBuffer(14, 56);
  b.fillRect(6, 6, 2, 50, '#3e4650');
  b.vline(6, 6, 55, '#5f6a76');
  b.fillRect(4, 52, 6, 4, '#2e353e');
  b.fillRect(6, 3, 7, 2, '#3e4650');
  b.fillRect(9, 4, 5, 3, '#2e353e');
  b.fillRect(10, 7, 3, 1, '#fff2a8');
  return b.outline(OUT);
}

export function buildBush(seed = 3) {
  const r = rng(seed);
  const W = 34, H = 16;
  const b = new PixelBuffer(W, H);
  const blobs = [[7, 10, 6], [16, 8, 8], [26, 10, 6]];
  for (const [cx, cy, rad] of blobs) {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      if (x * x + y * y > rad * rad || cy + y >= H) continue;
      const l = (-x - y * 1.4) / rad;
      const n = r() * 0.4;
      b.set(cx + x, cy + y, l + n > 0.9 ? '#9ee06a' : l + n > 0 ? '#4fb04a' : '#2e7a38');
    }
  }
  b.hline(0, W - 1, H - 1, '#24602e');
  return b.outline(OUT);
}

export function buildFence() {
  const b = new PixelBuffer(16, 16);
  b.hline(0, 15, 4, '#9aa3ae');
  b.hline(0, 15, 11, '#9aa3ae');
  for (const x of [1, 6, 11]) b.fillRect(x, 1, 2, 15, '#c8d0da');
  return b.outline(OUT);
}

export function buildTree(seed = 7) {
  const r = rng(seed);
  const W = 40, H = 60;
  const b = new PixelBuffer(W, H);
  b.fillRect(18, 34, 5, 26, '#7a4e2e');
  b.vline(18, 34, 59, '#a06a40');
  const blobs = [[20, 16, 13], [11, 24, 9], [29, 24, 9], [20, 28, 10]];
  for (const [cx, cy, rad] of blobs) {
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      if (x * x + y * y > rad * rad) continue;
      const l = (-x - y * 1.3) / rad + r() * 0.35;
      b.set(cx + x, cy + y, l > 0.95 ? '#a6e870' : l > 0.15 ? '#5bbf4f' : l > -0.6 ? '#3a9442' : '#276e34');
    }
  }
  return b.outline(OUT);
}

/** Transparent nad pódiem z palet – na něm Povšík ve finále rozhazuje penízky. */
export function buildStageBanner() {
  const W = 70, H = 14;
  const b = new PixelBuffer(W, H);
  b.fillRect(0, 0, W, H, KOVO_BLUE.main);
  b.hline(0, W - 1, 0, KOVO_BLUE.light);
  drawText(b, 'KOVO MB', Math.round((W - textWidth('KOVO MB')) / 2), 1, '#ffffff', FONT);
  return b.outline(OUT);
}

export function buildPersonShadow(w = 14) {
  const b = new PixelBuffer(w, 3);
  for (let x = 1; x < w - 1; x++) b.set(x, 1, '#00000055');
  for (let x = 3; x < w - 3; x++) { b.set(x, 0, '#00000033'); b.set(x, 2, '#00000033'); }
  return b;
}

export { mix };
