// Pozadí levelu ve vrstvách (paralaxa). Dominanty se staví podle úseků levelu:
// každý úsek má klíč `backdrop` (praha, d10, mb, skoda, kovo) a vlastní kreslicí funkce.
import { PixelBuffer, mix, rng, parseColor } from '../engine/pixels.js';
import { drawText, textWidth, FONT, TINY } from '../engine/font.js';
import { VIEW_W_MAX, VIEW_W_NOMINAL } from '../config.js';
import { JACKET, KOVO_BLUE } from './palette.js';

const H = 270;
export const FAR_FACTOR = 0.25;
export const NEAR_FACTOR = 0.5;
export const HILLS_FACTOR = 0.1;
export const CLOUD_FACTOR = 0.04;

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ── Nebe ─────────────────────────────────────────────────────────────────────
const SKIES = {
  day: [[0, '#3a86dc'], [0.45, '#6fb6f2'], [0.8, '#b8e2ff'], [1, '#dff3ff']],
  golden: [[0, '#3d5fb4'], [0.4, '#c98aa0'], [0.7, '#f6b071'], [1, '#ffe0a0']],
};

function gradientAt(stops, t) {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const k = (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return [stops[i - 1][1], stops[i][1], k];
    }
  }
  return [stops[stops.length - 1][1], stops[stops.length - 1][1], 0];
}

export function buildSky(variant = 'day', W = VIEW_W_MAX) {
  const b = new PixelBuffer(W, H);
  const stops = SKIES[variant];
  const BANDS = 10; // posterizace do pásů s ditheringem = 16bit vzhled
  for (let y = 0; y < H; y++) {
    const [a, c, k] = gradientAt(stops, y / (H - 1));
    const q = k * BANDS;
    const lo = Math.floor(q) / BANDS, hi = Math.min(1, (Math.floor(q) + 1) / BANDS);
    const frac = q - Math.floor(q);
    const cLo = mix(a, c, lo), cHi = mix(a, c, hi);
    for (let x = 0; x < W; x++) b.set(x, y, frac * 16 > BAYER[y % 4][x % 4] ? cHi : cLo);
  }
  if (variant === 'golden') {
    // nízké slunce
    const sx = W - 120, sy = 150;
    for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) {
      const d = Math.hypot(x, y);
      if (d < 13) b.set(sx + x, sy + y, '#fff6d8');
      else if (d < 30 && (d - 13) / 17 * 16 < BAYER[(y + 64) % 4][(x + 64) % 4]) b.set(sx + x, sy + y, '#ffe6b0');
    }
  }
  return b;
}

export function buildClouds() {
  const make = (w, h, blobs, seed) => {
    const r = rng(seed);
    const b = new PixelBuffer(w, h);
    for (const [cx, cy, rad] of blobs) {
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        if (x * x + y * y > rad * rad) continue;
        const py = cy + y;
        if (py >= h - 1) continue;
        const shade = (py / h) + r() * 0.08;
        b.set(cx + x, py, shade > 0.78 ? '#c9dcf0' : shade > 0.55 ? '#e8f1fb' : '#ffffff');
      }
    }
    b.hline(4, w - 5, h - 2, '#b9d0ea');
    return b;
  };
  return [
    make(72, 28, [[14, 18, 9], [28, 12, 12], [44, 14, 11], [58, 19, 8], [36, 20, 8]], 1),
    make(52, 22, [[12, 14, 8], [26, 10, 10], [40, 15, 8]], 2),
    make(96, 30, [[14, 20, 9], [30, 13, 13], [50, 10, 14], [68, 15, 11], [84, 21, 8], [44, 22, 9]], 3),
  ];
}

// ── Kopce (opakující se pás) ─────────────────────────────────────────────────
export function buildHills(W = 512) {
  const b = new PixelBuffer(W, H);
  const TAU = Math.PI * 2;
  const ridge = (x, base, amp, k1, k2, ph) =>
    base - amp * (0.55 * Math.sin((x / W) * TAU * k1 + ph) + 0.45 * Math.sin((x / W) * TAU * k2 + ph * 2.3));
  for (let x = 0; x < W; x++) {
    const far = Math.round(ridge(x, 168, 18, 2, 5, 0.6));
    const near = Math.round(ridge(x, 196, 12, 3, 7, 2.1));
    for (let y = far; y < H; y++) {
      const t = (y - far) / 30;
      b.set(x, y, t < 0.1 ? '#a9d4cc' : t * 16 > BAYER[y % 4][x % 4] + 8 ? '#7fb8a8' : '#94c6b8');
    }
    for (let y = near; y < H; y++) {
      const t = (y - near) / 26;
      b.set(x, y, y === near ? '#a6dc8a' : t * 16 > BAYER[y % 4][x % 4] + 6 ? '#5ea866' : '#78bf76');
    }
    // stromořadí na hřebeni
    if (Math.sin(x * 0.9) > 0.55) b.vline(x, near - 3, near - 1, '#5c9e6a');
  }
  return b;
}

// ── Pomocné kreslení budov ───────────────────────────────────────────────────
function windows(b, x, y, w, h, { cols, rows, color, lit = '#fff2b0', r }) {
  const cw = w / cols, rh = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const wx = Math.round(x + i * cw + cw * 0.25), wy = Math.round(y + j * rh + rh * 0.25);
    b.fillRect(wx, wy, Math.max(1, Math.round(cw * 0.5)), Math.max(1, Math.round(rh * 0.5)), r && r() < 0.12 ? lit : color);
  }
}

function office(b, x, base, w, h, color, r) {
  b.fillRect(x, base - h, w, h, color);
  b.vline(x + w - 1, base - h, base - 1, mix(color, '#000', 0.2));
  b.hline(x, x + w - 1, base - h, mix(color, '#fff', 0.25));
  windows(b, x + 2, base - h + 4, w - 4, h - 6, { cols: Math.max(2, Math.floor(w / 7)), rows: Math.floor(h / 8), color: mix(color, '#2a4a6a', 0.45), r });
}

function afiTower(b, x, base) {
  const r = rng(42);
  // nižší budova AFI City
  b.fillRect(x - 34, base - 40, 120, 40, '#9fb1c4');
  b.hline(x - 34, x + 85, base - 40, '#d6e0ea');
  windows(b, x - 32, base - 36, 116, 34, { cols: 16, rows: 4, color: '#5e7c9c', r });
  drawText(b, 'AFI CITY', x - 28, base - 49, '#2d4560', TINY);
  // věž
  const tw = 50, th = 160, tx = x, ty = base - th;
  b.fillRect(tx, ty, tw, th, '#79a6d2');
  for (let y = ty + 3; y < base; y += 6) b.hline(tx, tx + tw - 1, y, '#e6eef5');
  for (let xx = tx + 4; xx < tx + tw; xx += 7) b.vline(xx, ty, base - 1, '#5f8cb8');
  for (let i = 0; i < 90; i++) {
    const y = ty + 10 + i * 1.5, xx = tx + 8 + Math.floor(i * 0.35);
    if (xx < tx + tw - 2) b.fillRect(xx, Math.floor(y), 3, 1, '#b8d8f4');
  }
  b.vline(tx, ty, base - 1, '#a8c8e6');
  b.vline(tx + tw - 1, ty, base - 1, '#4a74a0');
  b.fillRect(tx - 2, ty - 4, tw + 4, 5, '#e6eef5');
  // logo 42 Prague – černý panel s velkou dvojnásobnou „42“ a nápisem PRAGUE
  const panelW = 44, panelH = 30, panelX = tx + Math.round((tw - panelW) / 2), panelY = ty - 4 - panelH;
  b.fillRect(panelX, panelY, panelW, panelH, '#101014');
  const big = new PixelBuffer(12, 10);
  drawText(big, '42', 0, 0, '#ffffff', FONT);
  for (let y = 3; y < 10; y++) for (let xx = 0; xx < 12; xx++) {
    if (big.alpha(xx, y)) b.fillRect(panelX + 11 + xx * 2, panelY + 3 + (y - 3) * 2, 2, 2, '#ffffff');
  }
  drawText(b, 'PRAGUE', panelX + Math.round((panelW - textWidth('PRAGUE')) / 2), panelY + 17 - 3, '#ffffff', FONT);
  // jeřáb – Praha pořád staví
  const cx = x + 110;
  for (let y = base - 120; y < base; y += 4) { b.hline(cx, cx + 4, y, '#f2b21e'); b.set(cx, y + 2, '#f2b21e'); b.set(cx + 4, y + 2, '#f2b21e'); }
  b.vline(cx, base - 120, base - 1, '#f2b21e'); b.vline(cx + 4, base - 120, base - 1, '#f2b21e');
  b.hline(cx - 30, cx + 50, base - 122, '#f2b21e');
  b.hline(cx - 30, cx + 50, base - 118, '#f2b21e');
  for (let i = cx - 30; i < cx + 50; i += 4) b.set(i, base - 120, '#f2b21e');
  b.vline(cx + 40, base - 118, base - 80, '#30303a');
}

function zizkovTower(b, x, base) {
  b.fillRect(x, base - 130, 4, 130, '#c8ced6');
  b.fillRect(x + 6, base - 110, 3, 110, '#c8ced6');
  b.fillRect(x - 3, base - 92, 14, 8, '#aab2bc');
  b.fillRect(x - 3, base - 70, 14, 8, '#aab2bc');
  b.fillRect(x + 1, base - 150, 2, 22, '#d0d6de');
}

function church(b, x, base, onion = true) {
  b.fillRect(x, base - 40, 12, 40, '#f2ecdf');
  b.vline(x + 11, base - 40, base - 1, '#cfc6b4');
  b.fillRect(x + 3, base - 32, 6, 8, '#2a2a34');
  if (onion) {
    for (let y = 0; y < 10; y++) {
      const half = Math.round(Math.sin((y / 10) * Math.PI) * 6);
      b.hline(x + 6 - half, x + 6 + half, base - 52 + y, '#b8442e');
    }
    b.vline(x + 6, base - 60, base - 52, '#d8b040');
  }
  b.fillRect(x + 12, base - 18, 26, 18, '#f2ecdf');
  for (let i = 0; i < 9; i++) b.hline(x + 12 + i, x + 37 - i, base - 18 - i, '#b8442e');
}

function pylon(b, x, base) {
  const c = '#7e8894';
  for (let y = 0; y < 90; y++) {
    const half = 2 + Math.round((y / 90) * 9);
    b.set(x - half, base - 90 + y, c);
    b.set(x + half, base - 90 + y, c);
    if (y % 6 === 0) b.hline(x - half, x + half, base - 90 + y, c);
  }
  b.hline(x - 16, x + 16, base - 80, c);
  b.hline(x - 12, x + 12, base - 64, c);
}

function castle(b, x, base) {
  // kopec
  for (let xx = -60; xx < 200; xx++) {
    const hh = Math.round(34 * Math.max(0, Math.sin(((xx + 60) / 260) * Math.PI)));
    b.vline(x + xx, base - hh, base - 1, xx % 3 === 0 ? '#6aa86a' : '#7ab87a');
  }
  const gx = x, gy = base - 30;
  // hradby
  b.fillRect(gx - 10, gy - 12, 150, 12, '#c9bba0');
  for (let i = gx - 10; i < gx + 140; i += 6) b.fillRect(i, gy - 15, 3, 3, '#c9bba0');
  // zámecká budova
  b.fillRect(gx + 10, gy - 44, 110, 32, '#efe4cc');
  b.hline(gx + 10, gx + 119, gy - 44, '#fff6e2');
  for (let i = 0; i < 9; i++) b.hline(gx + 10 - 2 + i, gx + 121 - i, gy - 44 - 9 + i, i < 2 ? '#d86a50' : '#b8442e');
  windows(b, gx + 14, gy - 40, 102, 24, { cols: 12, rows: 2, color: '#4a5a6a' });
  // věž
  b.fillRect(gx + 40, gy - 86, 20, 46, '#e6dac0');
  b.vline(gx + 59, gy - 86, gy - 40, '#c4b698');
  b.fillRect(gx + 47, gy - 78, 6, 8, '#3a4652');
  b.fillRect(gx + 47, gy - 62, 6, 8, '#3a4652');
  for (let i = 0; i < 16; i++) b.hline(gx + 50 - Math.floor(i * 0.75), gx + 50 + Math.floor(i * 0.75), gy - 86 - 16 + i, i < 2 ? '#6a707c' : '#4a4f5a');
  b.vline(gx + 50, gy - 110, gy - 102, '#d8b040');
}

function townHouses(b, x, base, count, r) {
  const colors = ['#f2d27a', '#f0a8a0', '#a8dcc0', '#a8c8ec', '#f4e8d0', '#e8b880'];
  let cx = x;
  for (let i = 0; i < count; i++) {
    const w = 22 + Math.floor(r() * 8), hh = 34 + Math.floor(r() * 16);
    const col = colors[Math.floor(r() * colors.length)];
    b.fillRect(cx, base - hh, w, hh, col);
    b.vline(cx + w - 1, base - hh, base - 1, mix(col, '#000', 0.15));
    // štít
    const gable = 10;
    for (let k = 0; k < gable; k++) b.hline(cx + Math.floor(k * 0.6), cx + w - 1 - Math.floor(k * 0.6), base - hh - k, k === gable - 1 ? '#7a3a2a' : col);
    b.hline(cx - 1, cx + w, base - hh, '#9a4a32');
    windows(b, cx + 3, base - hh + 5, w - 6, hh - 14, { cols: 2, rows: 3, color: '#4a5a72', r });
    b.fillRect(cx + Math.floor(w / 2) - 2, base - 9, 5, 9, '#6a4a30');
    cx += w + 1;
  }
  return cx;
}

const CHIMNEY_BANDS = [0, 12]; // červené pruhy na komíně (od vrcholu, výška 5 px)

function skodaFactory(b, x, base, r, marks) {
  // velká hala se šedovou střechou
  const w = 240, hh = 52;
  b.fillRect(x, base - hh, w, hh, '#dfe3e7');
  b.vline(x + w - 1, base - hh, base - 1, '#b4bac0');
  b.fillRect(x, base - hh + 18, w, 12, '#7fa6c8');
  for (let i = x; i < x + w; i += 10) b.vline(i, base - hh + 18, base - hh + 29, '#5e86aa');
  for (let i = 0; i < w; i += 16) {
    for (let k = 0; k < 10; k++) b.hline(x + i, x + i + 15 - Math.floor(k * 1.5), base - hh - k, '#aeb5bc');
    b.vline(x + i + 15, base - hh - 10, base - hh, '#7fa6c8');
  }
  // vrata
  for (let i = 0; i < 4; i++) b.fillRect(x + 20 + i * 56, base - 16, 20, 16, '#8a939c');
  // nápis ŠKODA na hale (pocta, ne logo)
  const label = 'ŠKODA';
  const tw = textWidth(label) * 2;
  const px = x + Math.round((w - tw) / 2) - 6;
  b.fillRect(px, base - hh - 34, tw + 12, 22, '#ffffff');
  b.hline(px, px + tw + 11, base - hh - 34, '#d8dde2');
  const tmp = new PixelBuffer(textWidth(label) + 1, 11);
  drawText(tmp, label, 0, 0, '#2f9a3a', FONT);
  for (let y = 0; y < tmp.h; y++) for (let xx = 0; xx < tmp.w; xx++) {
    if (tmp.alpha(xx, y)) b.fillRect(px + 6 + xx * 2, base - hh - 36 + y * 2, 2, 2, '#2f9a3a');
  }
  b.vline(px + 4, base - hh - 12, base - hh, '#8a939c');
  b.vline(px + tw + 7, base - hh - 12, base - hh, '#8a939c');
  // komín (ve hře svítí zeleně, viz drawChimneyGlow)
  const cx = x + w + 14;
  b.fillRect(cx, base - 130, 10, 130, '#c8b8a8');
  b.vline(cx + 9, base - 130, base - 1, '#a89888');
  for (const y of CHIMNEY_BANDS) b.fillRect(cx, base - 130 + y, 10, 5, '#d8303a');
  marks.chimney = { x: cx, top: base - 130, w: 10, h: 130 };
  // druhá hala
  b.fillRect(x + w + 30, base - 40, 90, 40, '#d0d6dc');
  b.fillRect(x + w + 30, base - 28, 90, 8, '#7fa6c8');
  b.hline(x + w + 30, x + w + 119, base - 40, '#eef1f4');
  windows(b, x + w + 34, base - 18, 82, 14, { cols: 8, rows: 1, color: '#8a939c', r });
}

function kovoBuilding(b, x, base, r) {
  const w = 110, hh = 84;
  b.fillRect(x, base - hh, w, hh, '#f4efe6');
  b.vline(x + w - 1, base - hh, base - 1, '#cfc6b6');
  for (let j = 0; j < 4; j++) {
    b.fillRect(x, base - hh + 10 + j * 18, w, 3, KOVO_BLUE.mid);
    windows(b, x + 4, base - hh + 14 + j * 18, w - 8, 12, { cols: 9, rows: 1, color: '#4a6a8a', r });
  }
  // cedule na střeše
  const label = 'ODBORY KOVO';
  const tw = textWidth(label);
  b.fillRect(x + Math.round((w - tw) / 2) - 4, base - hh - 15, tw + 8, 13, KOVO_BLUE.main);
  drawText(b, label, x + Math.round((w - tw) / 2), base - hh - 15, '#ffffff', FONT);
  // stožáry s vlajkami
  for (const [fx, col] of [[x - 16, KOVO_BLUE.main], [x + w + 8, KOVO_BLUE.mid], [x + w + 22, '#f4f4f4']]) {
    b.vline(fx, base - 76, base - 1, '#d0d6de');
    b.fillRect(fx + 1, base - 75, 14, 9, col);
    b.hline(fx + 1, fx + 14, base - 75, mix(col, '#fff', 0.35));
  }
}

function tree(b, x, base, size, r, colors = ['#4f9a52', '#6cb860', '#3a7c44']) {
  b.fillRect(x - 1, base - size, 3, size, '#6a4a30');
  const rad = Math.round(size * 0.45);
  const cy = base - size;
  for (let y = -rad; y <= rad; y++) for (let xx = -rad; xx <= rad; xx++) {
    if (xx * xx + y * y > rad * rad) continue;
    const l = (-xx - y) / rad + r() * 0.3;
    b.set(x + xx, cy + y, l > 0.6 ? colors[1] : l > -0.5 ? colors[0] : colors[2]);
  }
}

function poplar(b, x, base, size, r) {
  b.fillRect(x, base - 6, 2, 6, '#6a4a30');
  for (let y = 0; y < size; y++) {
    const half = Math.round(Math.sin((y / size) * Math.PI) * 4);
    for (let xx = -half; xx <= half; xx++) b.set(x + xx + 1, base - 6 - y, r() < 0.3 ? '#6cb860' : xx > 0 ? '#3a7c44' : '#4f9a52');
  }
}

/** Ztmavení do mlhy – vzdálenější vrstvy jsou světlejší a modřejší. */
function haze(b, color, t) {
  const C = parseColor(color);
  for (let i = 0; i < b.data.length; i += 4) {
    if (!b.data[i + 3]) continue;
    b.data[i] += (C[0] - b.data[i]) * t;
    b.data[i + 1] += (C[1] - b.data[i + 1]) * t;
    b.data[i + 2] += (C[2] - b.data[i + 2]) * t;
  }
}

/** Kde ve vrstvě s paralaxou `f` stojí věc, která má být uprostřed obrazovky, když je kamera nad světovým x. */
export function layerX(worldX, f) {
  return Math.round(VIEW_W_NOMINAL / 2 + (worldX - VIEW_W_NOMINAL / 2) * f);
}

// ── Vzdálená vrstva s dominantami ────────────────────────────────────────────
const FAR_PAINTERS = {
  praha(b, x0, x1, base, r) {
    let x = x0 - 60;
    while (x < x1 + 60) {
      const w = 26 + Math.floor(r() * 20), h = 40 + Math.floor(r() * 50);
      office(b, x, base, w, h, ['#9fb1c4', '#b4c0cc', '#8fa3b8'][Math.floor(r() * 3)], r);
      x += w + 4;
    }
    const mid = Math.round((x0 + x1) / 2);
    zizkovTower(b, mid - 90, base);
    afiTower(b, mid - 10, base);
  },
  d10(b, x0, x1, base, r) {
    for (let x = x0; x < x1; x += 70) pylon(b, x + Math.floor(r() * 20), base);
    church(b, Math.round((x0 + x1) / 2) - 20, base);
    for (let x = x0; x < x1; x += 9) tree(b, x, base, 12 + Math.floor(r() * 6), r, ['#6aa47a', '#84bb8a', '#5a9070']);
  },
  mb(b, x0, x1, base, r) {
    castle(b, Math.round((x0 + x1) / 2) - 70, base);
    townHouses(b, x0 - 20, base, 4, r);
    church(b, x1 - 10, base);
  },
  skoda(b, x0, x1, base, r, marks) {
    skodaFactory(b, Math.round((x0 + x1) / 2) - 150, base, r, marks);
  },
  kovo(b, x0, x1, base, r) {
    let x = x0 - 40;
    while (x < x1 + 80) {
      office(b, x, base, 30, 40 + Math.floor(r() * 20), '#b8c4d0', r);
      x += 34;
    }
  },
};

const NEAR_PAINTERS = {
  praha(b, x0, x1, base, r) {
    for (let x = x0; x < x1; x += 34 + Math.floor(r() * 30)) tree(b, x, base, 26 + Math.floor(r() * 10), r);
  },
  d10(b, x0, x1, base, r) {
    b.fillRect(x0, base - 8, x1 - x0, 8, '#f2d43a');
    for (let x = x0; x < x1; x += 3) if (r() < 0.5) b.set(x, base - 9, '#ffe86a');
    for (let x = x0; x < x1; x += 26) poplar(b, x, base - 8, 34 + Math.floor(r() * 10), r);
  },
  mb(b, x0, x1, base, r) {
    let x = x0;
    while (x < x1) x = townHouses(b, x, base, 1, r) + 2;
  },
  skoda(b, x0, x1, base, r) {
    for (let x = x0; x < x1; x += 4) b.vline(x, base - 18, base - 1, '#9aa3ae');
    b.hline(x0, x1, base - 18, '#c8d0da');
    b.hline(x0, x1, base - 10, '#c8d0da');
    for (let x = x0 + 30; x < x1; x += 90) {
      b.fillRect(x, base - 26, 40, 26, r() < 0.5 ? '#2f7fb0' : '#c84a2a');
      for (let i = 2; i < 40; i += 4) b.vline(x + i, base - 25, base - 2, '#00000030');
    }
  },
  kovo(b, x0, x1, base, r) {
    kovoBuilding(b, Math.round((x0 + x1) / 2) + 10, base, r);
    for (let x = x0; x < x0 + 60; x += 30) tree(b, x + Math.floor(r() * 10), base, 28, r);
  },
};

function buildLayer(sections, levelW, f, painters, hazeAmount, base, seed, marks = {}) {
  const W = Math.ceil(levelW * f + VIEW_W_MAX + 64);
  const b = new PixelBuffer(W, H);
  const r = rng(seed);
  for (const s of sections) {
    const paint = painters[s.backdrop];
    if (!paint) continue;
    // rozsah úseku přepočtený do vrstvy (kraje se trochu překrývají)
    paint(b, layerX(s.x0, f), layerX(s.x1, f), base, r, marks);
  }
  haze(b, '#cfe6fa', hazeAmount);
  return b;
}

/**
 * Celé pozadí levelu. sections = [{ x0, x1, backdrop }] v pixelech světa.
 * chimney = svítící komín ve vzdálené vrstvě ({ x, y, green, blue }) nebo null.
 */
export function buildBackdrop(sections, levelW) {
  const marks = {};
  const far = buildLayer(sections, levelW, FAR_FACTOR, FAR_PAINTERS, 0.32, 214, 11, marks);
  return {
    skyDay: buildSky('day'),
    skyGolden: buildSky('golden'),
    clouds: buildClouds(),
    hills: buildHills(),
    far,
    near: buildLayer(sections, levelW, NEAR_FACTOR, NEAR_PAINTERS, 0.12, 226, 23),
    chimney: marks.chimney ? buildChimneyGlow(marks.chimney) : null,
  };
}

// ── Svítící komín Škodovky ───────────────────────────────────────────────────
const GLOW = {
  green: { core: '#d8ffd0', mid: '#5cf07e', edge: '#1fa04c', halo: '#5cff8a', band: '#ff5a64' },
  // modrá jako bunda: hrany přesně v barvě bundy, střed rozsvícený
  blue: { core: '#7486ff', mid: '#3043f0', edge: JACKET.main, halo: '#3043f0', band: '#ff5a64' },
};
const GLOW_MARGIN = 6;

/** Komín „rozsvícený“ reflektory + měkká záře kolem (dithering). Kreslí se přes vzdálenou vrstvu. */
function buildChimneyGlow({ x, top, w, h }) {
  const M = GLOW_MARGIN;
  const make = (c) => {
    const b = new PixelBuffer(w + M * 2, h + M);
    const halo = parseColor(c.halo);
    // záře: čím dál od komína, tím řidší a průhlednější
    for (let y = 0; y < b.h; y++) for (let xx = 0; xx < b.w; xx++) {
      const dx = Math.max(0, M - xx, xx - (M + w - 1)), dy = Math.max(0, M - y);
      const d = Math.hypot(dx, dy);
      if (d === 0 || d > M) continue;
      const k = 1 - d / (M + 0.5);
      if (k * 16 < BAYER[y % 4][xx % 4] * 0.9) continue;
      const i = (y * b.w + xx) * 4;
      b.data[i] = halo[0]; b.data[i + 1] = halo[1]; b.data[i + 2] = halo[2];
      b.data[i + 3] = Math.round(40 + 120 * k);
    }
    // tělo komína: světlo uprostřed, ke krajům tmavší (válec)
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const t = Math.abs(xx - (w - 1) * 0.4) / (w * 0.6);
      const ring = y % 14 === 13;
      let col = t < 0.25 ? c.core : t < 0.7 ? c.mid : c.edge;
      if (t >= 0.25 && t < 0.4 && (xx + y) % 2) col = c.core;
      if (ring) col = mix(col, '#000000', 0.18);
      b.set(M + xx, M + y, col);
    }
    for (const by of CHIMNEY_BANDS) for (let y = by; y < by + 5; y++) for (let xx = 0; xx < w; xx++) {
      b.set(M + xx, M + y, xx > w - 3 ? mix(c.band, '#000000', 0.25) : c.band);
    }
    return b;
  };
  return { x: x - M, y: top - M, green: make(GLOW.green), blue: make(GLOW.blue) };
}

/**
 * Nakreslí svítící komín. Volá se až po bližší vrstvě (a po tónování západu slunce), aby komín
 * svítil čistou barvou; bližší vrstva ho přesto zakrývá, protože se kreslí jen „za ní“.
 * blue = 0 zelená … 1 modrá (ve finále, když Povšík rozhazuje penízky), t = čas pro jemné pulzování.
 */
export function drawChimneyGlow(r, backdrop, camX, blue = 0, t = 0) {
  const ch = backdrop.chimney;
  if (!ch) return;
  const x = ch.x - camX * FAR_FACTOR;
  if (x > r.viewW || x + ch.green.width < 0) return;
  const pulse = 0.88 + Math.sin(t * 2.2) * 0.12;
  const coverX = -camX * NEAR_FACTOR;
  if (blue < 1) r.imageBehind(ch.green, x, ch.y, backdrop.near, coverX, 0, (1 - blue) * pulse);
  if (blue > 0) r.imageBehind(ch.blue, x, ch.y, backdrop.near, coverX, 0, blue * (0.92 + Math.sin(t * 7) * 0.08));
}
