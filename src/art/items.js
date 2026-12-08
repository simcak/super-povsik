// Předměty: penízek, bedna KOVO, vylepšení, srdíčka a drobné ikony.
import { PixelBuffer, fromRows, mix } from '../engine/pixels.js';
import { drawText, TINY } from '../engine/font.js';

const GOLD = {
  outline: '#5a360a', dark: '#b8730f', mid: '#eea51e', light: '#ffd547', shine: '#fff4b0', emboss: '#9a5a08',
};

// ── Penízek: zlatá mince s ozubeným okrajem a ražbou „42“ ──────────────────────
function coinFace(back = false) {
  const S = 14, c = (S - 1) / 2;
  const b = new PixelBuffer(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - c, dy = y - c;
    const r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    const edge = 5.3 + (Math.cos(a * 8) > 0.15 ? 1.1 : 0); // zuby ozubeného kola
    if (r > edge) continue;
    const lightness = (-dx - dy) / 9; // světlo zleva shora
    let col;
    if (r > 4.3) col = lightness > 0.1 ? GOLD.light : lightness < -0.35 ? GOLD.dark : GOLD.mid;
    else col = lightness > 0.35 ? GOLD.shine : lightness > -0.2 ? GOLD.light : GOLD.mid;
    b.set(x, y, col);
  }
  if (!back) drawText(b, '42', 4, 5, GOLD.emboss, TINY);
  else b.fillRect(5, 6, 4, 2, GOLD.emboss);
  b.set(4, 3, GOLD.shine); b.set(3, 4, GOLD.shine);
  return b.outline(GOLD.outline);
}

/** Otočení mince: vodorovné zúžení obrázku (f = 1 plná, 0 hrana). */
function squeeze(src, f) {
  const out = new PixelBuffer(src.w, src.h);
  const c = (src.w - 1) / 2;
  if (f < 0.2) {
    for (let y = 2; y < src.h - 2; y++) {
      out.set(Math.floor(c), y, GOLD.dark);
      out.set(Math.ceil(c), y, y < src.h / 2 ? GOLD.light : GOLD.mid);
    }
    return out.outline(GOLD.outline);
  }
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const sx = Math.round(c + (x - c) / f);
    if (sx < 0 || sx >= src.w) continue;
    const i = (y * src.w + sx) * 4;
    if (src.data[i + 3]) out.set(x, y, [src.data[i], src.data[i + 1], src.data[i + 2], 255]);
  }
  return out;
}

export function buildCoinFrames() {
  const front = coinFace(false), back = coinFace(true);
  return [
    front, squeeze(front, 0.8), squeeze(front, 0.5), squeeze(front, 0.1),
    squeeze(back, 0.5), squeeze(back, 0.8), squeeze(back, 0.5), squeeze(front, 0.1), squeeze(front, 0.5), squeeze(front, 0.8),
  ];
}

// ── Bedna KOVO (náš „blok“): ocelová bedna se znakem ozubeného kola ────────────
/**
 * Ozubené kolo (znak KOVO). Hrany se počítají s podvzorkováním, takže je čisté.
 * colors = { light, mid, dark, outline? }
 */
export function drawGear(b, cx, cy, { teeth = 8, rOuter, rRoot, rHole, colors }) {
  const R = Math.ceil(rOuter) + 1;
  const mask = new PixelBuffer(R * 2 + 1, R * 2 + 1);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    let cover = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const px = x - 0.5 + (sx + 0.5) / 4, py = y - 0.5 + (sy + 0.5) / 4;
      const r = Math.hypot(px, py), a = Math.atan2(py, px);
      const tooth = Math.cos(a * teeth) > 0 ? rOuter : rRoot;
      if (r <= tooth && r >= rHole) cover++;
    }
    if (cover < 8) continue;
    const l = (-x - y) / (rOuter * 1.6);
    mask.set(x + R, y + R, l > 0.18 ? colors.light : l < -0.28 ? colors.dark : colors.mid);
  }
  if (colors.outline) mask.outline(colors.outline);
  b.blit(mask, Math.round(cx - R), Math.round(cy - R));
}

export function buildCrateFrames() {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const b = new PixelBuffer(16, 16);
    b.fillRect(0, 0, 16, 16, '#4a5a70');
    b.fillRect(2, 2, 12, 12, '#6b819b');
    b.hline(1, 14, 1, '#9fb4cb');
    b.vline(1, 1, 14, '#8399b2');
    b.hline(2, 13, 14, '#3a475a');
    b.vline(14, 2, 14, '#3a475a');
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) b.set(x, y, '#d5e1ee');
    const glow = [0, 0.25, 0.5, 0.25][f];
    drawGear(b, 7.5, 7.5, {
      teeth: 8, rOuter: 5.2, rRoot: 3.9, rHole: 1.6,
      colors: { light: mix('#ffd36a', '#ffffff', glow), mid: mix('#f39a2a', '#ffd36a', glow), dark: '#b8611a', outline: '#2c3442' },
    });
    // obrys uvnitř dlaždice
    b.hline(0, 15, 0, '#1c222c'); b.hline(0, 15, 15, '#1c222c');
    b.vline(0, 0, 15, '#1c222c'); b.vline(15, 0, 15, '#1c222c');
    frames.push(b);
  }
  return frames;
}

export function buildCrateUsed() {
  const b = new PixelBuffer(16, 16);
  b.fillRect(0, 0, 16, 16, '#4d4f57');
  b.fillRect(2, 2, 12, 12, '#61646e');
  b.hline(1, 14, 1, '#7c808b');
  b.hline(2, 13, 14, '#3c3e45');
  for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) b.set(x, y, '#8c909a');
  b.hline(0, 15, 0, '#1c1d22'); b.hline(0, 15, 15, '#1c1d22');
  b.vline(0, 0, 15, '#1c1d22'); b.vline(15, 0, 15, '#1c1d22');
  return b;
}

// ── Vylepšení ────────────────────────────────────────────────────────────────
// Baterka: od nabíjení baterek v roce 1977 až po elektromobily.
const BATTERY = fromRows([
  '.....OOOO.....',
  '.....OccO.....',
  '...OOOOOOOO...',
  '...OLggggdO...',
  '...OLgyygdO...',
  '...OLgyyGdO...',
  '...OLyyGGdO...',
  '...OyyyyydO...',
  '...OLGyyGdO...',
  '...OLgyygdO...',
  '...OLgygGdO...',
  '...OLgyggdO...',
  '...OLGGGGdO...',
  '...OOOOOOOO...',
], { O: '#14281a', c: '#c8d2dc', L: '#8ff0a0', g: '#3fbf5a', G: '#2a9446', d: '#1f6e34', y: '#ffe24a' });

// Kolektivní smlouva: štít se smlouvou a pečetí.
const CONTRACT = fromRows([
  '..OOOOOOOOOO..',
  '.OyyyyyyyyyyO.',
  'OyBBBBBBBBBByO',
  'OyBwwwwwwwBByO',
  'OyBwkkkkkwBByO',
  'OyBwwwwwwwBByO',
  'OyBwkkkkkwBByO',
  'OyBwwwwwrrBByO',
  '.OyBwwwwrrByO.',
  '.OyBBBBBBBByO.',
  '..OyBBBBBByO..',
  '...OyBBBByO...',
  '....OyyyyO....',
  '.....OOOO.....',
], { O: '#1b1530', y: '#ffd34a', B: '#2f6fd0', w: '#f6f1e4', k: '#8f8a80', r: '#d8343c' });

// Solidarita: skupinka kolegů (lidé drží spolu).
const SOLIDARITY = fromRows([
  '......OOO......',
  '.....OsssO.....',
  '.OOO.OsssO.OOO.',
  'OsssO.OOO.OsssO',
  'OsssOOrrrOOsssO',
  '.OOO.ORrrO.OOO.',
  'OoooOORrrOOoooO',
  'OOooOORrrOOooOO',
  'OoooOORrrOOoooO',
  'OOOOOOOOOOOOOOO',
], { O: '#2a1416', s: '#f1b48a', o: '#f08a30', r: '#e2403a', R: '#ff8a70' });

export function buildPowerups() {
  return { battery: BATTERY, contract: CONTRACT, solidarity: SOLIDARITY };
}

// ── HUD ikony ────────────────────────────────────────────────────────────────
const HEART_ROWS = [
  '.OOO.OOO.',
  'OrLrOrrrO',
  'OLrrrrrrO',
  'OrrrrrrdO',
  '.OrrrrdO.',
  '..OrrdO..',
  '...OdO...',
  '....O....',
];

export function buildHearts() {
  return {
    full: fromRows(HEART_ROWS, { O: '#2a0f14', r: '#ef3e4a', L: '#ffb3b8', d: '#a8212e' }),
    empty: fromRows(HEART_ROWS, { O: '#2a0f14', r: '#55465a', L: '#6f6276', d: '#3e3344' }),
  };
}

export function buildParkingSign() {
  const b = fromRows([
    'OOOOOOOOO',
    'ObbbbbbbO',
    'ObwwwwbbO',
    'ObwbbbwbO',
    'ObwwwwbbO',
    'ObwbbbbbO',
    'ObwbbbbbO',
    'ObbbbbbbO',
    'OOOOOOOOO',
  ], { O: '#0d1f40', b: '#1f5fd0', w: '#ffffff' });
  return b;
}

export function buildIcons() {
  const box = (draw) => {
    const b = new PixelBuffer(16, 16);
    b.fillRect(1, 1, 14, 14, '#2a2238');
    b.hline(2, 13, 1, '#4b3f62');
    draw(b);
    b.outline('#0e0a14');
    return b;
  };
  const pause = box((b) => { b.fillRect(5, 4, 2, 8, '#ffffff'); b.fillRect(9, 4, 2, 8, '#ffffff'); });
  const speaker = (b) => {
    b.fillRect(3, 6, 2, 4, '#ffffff');
    b.vline(5, 5, 10, '#ffffff'); b.vline(6, 4, 11, '#ffffff'); b.vline(7, 3, 12, '#ffffff');
  };
  const soundOn = box((b) => {
    speaker(b);
    b.vline(9, 6, 9, '#ffd547'); b.vline(11, 4, 11, '#ffd547'); b.set(10, 5, '#ffd547'); b.set(10, 10, '#ffd547');
  });
  const soundOff = box((b) => {
    speaker(b);
    for (let i = 0; i < 4; i++) { b.set(9 + i, 6 + i, '#ff6070'); b.set(12 - i, 6 + i, '#ff6070'); }
  });
  return { pause, soundOn, soundOff };
}

/** Dotyková tlačítka (kruh se symbolem). */
export function buildTouchButtons() {
  const circle = (r, draw) => {
    const S = r * 2 + 4;
    const b = new PixelBuffer(S, S);
    const c = (S - 1) / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d <= r) b.set(x, y, d > r - 1.5 ? '#ffffffdd' : '#0e0a1470');
    }
    draw(b, Math.round(c));
    return b;
  };
  const arrow = (dir) => (b, c) => {
    for (let i = 0; i < 6; i++) b.vline(c + dir * (3 - i), c - i, c + i, '#ffffffee');
  };
  return {
    left: circle(17, arrow(-1)),
    right: circle(17, arrow(1)),
    jump: circle(22, (b, c) => {
      for (let i = 0; i < 7; i++) b.hline(c - i, c + i, c - 5 + i, '#ffffffee');
      b.fillRect(c - 3, c + 2, 7, 5, '#ffffffee');
    }),
  };
}

/** Malé částice: jiskra, prach, konfety, srdíčko. */
export function buildParticles() {
  const spark = fromRows(['.y.', 'yWy', '.y.'], { y: '#ffd547', W: '#ffffff' });
  const bolt = fromRows(['..y', '.y.', 'yyy', '.y.', 'y..'], { y: '#aef4ff' });
  const heart = fromRows(['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#ff4f6a' });
  return { spark, bolt, heart };
}
