// Dlaždice terénu podle tématu úseku. Každé téma = jiný povrch (park, dálnice,
// dlažba Mladé Boleslavi, podlaha závodu, náměstí u KOVO, …).
import { PixelBuffer, rng } from '../engine/pixels.js';

export const THEMES = {
  park: {
    top: { a: '#7ad048', b: '#4fae3a', c: '#2f7a34', tip: '#b4f07a' },
    fill: { base: '#8a5a34', dark: '#6a4226', light: '#a87448', stone: '#b9a48a' },
    block: 'stone',
  },
  highway: {
    fill: { base: '#8c8577', dark: '#6e685d', light: '#a8a092', stone: '#c4bcae' },
    block: 'concrete',
  },
  town: {
    fill: { base: '#7c6450', dark: '#5e4a3a', light: '#977b62', stone: '#b4a08a' },
    block: 'brick',
  },
  factory: {
    fill: { base: '#5c6672', dark: '#434b55', light: '#76818e', stone: '#8e99a6' },
    block: 'steel',
  },
  plaza: {
    fill: { base: '#8a5a34', dark: '#6a4226', light: '#a87448', stone: '#b9a48a' },
    block: 'stone',
  },
};

const EDGE = '#1c1820';

function speckle(b, r, y0, colors, density = 0.12) {
  for (let y = y0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = r();
    if (v < density) b.set(x, y, colors.dark);
    else if (v < density * 1.6) b.set(x, y, colors.light);
  }
  // pár kamínků
  for (let i = 0; i < 2; i++) {
    const x = Math.floor(r() * 13) + 1, y = y0 + 2 + Math.floor(r() * (13 - y0));
    if (y < 15) { b.fillRect(x, y, 2, 1, colors.stone); b.set(x, y + 1, colors.dark); }
  }
}

function fillBase(b, theme, r, y0) {
  const f = THEMES[theme].fill;
  b.fillRect(0, y0, 16, 16 - y0, f.base);
  if (theme === 'factory') {
    // ocelové plechy s nýty
    b.hline(0, 15, y0, f.light);
    b.vline(15, y0, 15, f.dark);
    b.hline(0, 15, 15, f.dark);
    for (const [x, y] of [[2, y0 + 2], [13, y0 + 2], [2, 13], [13, 13]]) if (y < 15) b.set(x, y, f.stone);
  } else if (theme === 'highway') {
    speckle(b, r, y0, f, 0.18);
  } else {
    speckle(b, r, y0, f);
  }
}

/** Povrchová (horní) dlaždice: tráva / asfalt / dlažba / podlaha / zámková dlažba. */
function topSurface(b, theme, r, tx) {
  switch (theme) {
    case 'park': {
      const t = THEMES.park.top;
      b.fillRect(0, 0, 16, 5, t.a);
      b.hline(0, 15, 3, t.b);
      for (let x = 0; x < 16; x++) {
        if (r() < 0.35) b.set(x, 0, t.tip);
        const drip = r() < 0.3 ? 2 : r() < 0.6 ? 1 : 0;
        b.vline(x, 4, 4 + drip, t.c);
      }
      return 6;
    }
    case 'highway': {
      b.fillRect(0, 0, 16, 2, '#c9cdd3');
      b.hline(0, 15, 0, '#eef0f3');
      b.fillRect(0, 2, 16, 6, '#3b3e45');
      for (let i = 0; i < 10; i++) b.set(Math.floor(r() * 16), 2 + Math.floor(r() * 6), r() < 0.5 ? '#4d515a' : '#2d2f35');
      if (tx % 2 === 0) b.fillRect(2, 4, 12, 2, '#f4f4ee');
      b.hline(0, 15, 8, '#2a2c31');
      return 9;
    }
    case 'town': {
      // kočičí hlavy
      b.fillRect(0, 0, 16, 8, '#5a5048');
      const stones = ['#b0a290', '#c8baa6', '#a09482', '#bcae9a'];
      for (let row = 0; row < 2; row++) {
        const off = row % 2 ? 2 : 0;
        for (let x = -off; x < 16; x += 4) {
          const c = stones[Math.floor(r() * stones.length)];
          b.fillRect(x + 1, row * 4 + 1, 3, 3, c);
          b.set(x + 1, row * 4 + 1, '#e2d6c4');
        }
      }
      return 8;
    }
    case 'factory': {
      b.fillRect(0, 0, 16, 3, '#b4b9bf');
      b.hline(0, 15, 0, '#dfe3e7');
      for (let x = 0; x < 16; x++) {
        const stripe = Math.floor((x + tx * 16) / 4) % 2 === 0;
        b.vline(x, 3, 4, stripe ? '#ffcc1a' : '#22222a');
      }
      return 5;
    }
    case 'plaza': {
      b.fillRect(0, 0, 16, 6, '#8a3a2a');
      for (let row = 0; row < 2; row++) {
        const off = row % 2 ? 4 : 0;
        for (let x = -off; x < 16; x += 8) {
          b.fillRect(x + 1, row * 3, 7, 2, r() < 0.5 ? '#c86048' : '#b4503c');
          b.hline(x + 1, x + 7, row * 3, '#e08a6a');
        }
      }
      b.hline(0, 15, 6, '#5a2a1e');
      return 7;
    }
    default:
      return 0;
  }
}

/**
 * Dlaždice země. top = je nahoře volno, left/right = je vedle volno (kraj).
 * Výsledek se kreslí do předpřipravené vrstvy levelu.
 */
export function groundTile(theme, { top, left, right, tx, ty }) {
  const r = rng(tx * 7919 + ty * 104729 + 13);
  const b = new PixelBuffer(16, 16);
  let y0 = 0;
  if (top) y0 = topSurface(b, theme, r, tx);
  fillBase(b, theme, r, y0);
  if (left) {
    b.vline(0, top ? 1 : 0, 15, EDGE);
    b.vline(1, top ? 2 : 0, 15, THEMES[theme].fill.dark);
    if (top) b.clear(0, 0);
  }
  if (right) {
    b.vline(15, top ? 1 : 0, 15, EDGE);
    b.vline(14, top ? 2 : 0, 15, THEMES[theme].fill.dark);
    if (top) b.clear(15, 0);
  }
  return b;
}

/** Pevný blok (X) podle tématu. */
export function solidBlock(theme, tx = 0, ty = 0) {
  const kind = THEMES[theme].block;
  const b = new PixelBuffer(16, 16);
  const r = rng(tx * 31 + ty * 17 + 5);
  if (kind === 'brick') {
    b.fillRect(0, 0, 16, 16, '#6a2e22');
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 4 : 0;
      for (let x = -off; x < 16; x += 8) {
        b.fillRect(x + 1, row * 4 + 1, 7, 3, r() < 0.5 ? '#b8503a' : '#a8462f');
        b.hline(x + 1, x + 7, row * 4 + 1, '#d8785a');
      }
    }
  } else if (kind === 'steel') {
    b.fillRect(0, 0, 16, 16, '#4a5562');
    b.fillRect(1, 1, 14, 14, '#68778a');
    b.hline(1, 14, 1, '#93a3b6');
    for (let i = 0; i < 14; i += 4) { b.set(1 + i, 13 - i, '#ffcc1a'); b.set(2 + i, 13 - i, '#ffcc1a'); }
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) b.set(x, y, '#c8d4e0');
  } else if (kind === 'concrete') {
    b.fillRect(0, 0, 16, 16, '#a7a9ad');
    b.hline(0, 15, 0, '#d4d6da');
    b.hline(0, 15, 8, '#8c8e93');
    for (let i = 0; i < 8; i++) b.set(Math.floor(r() * 16), Math.floor(r() * 16), '#919397');
  } else {
    b.fillRect(0, 0, 16, 16, '#8f8a84');
    b.fillRect(1, 1, 14, 14, '#b2aca4');
    b.hline(1, 14, 1, '#d6d0c8');
    b.vline(1, 1, 14, '#c8c2ba');
    b.hline(2, 14, 14, '#7a756f');
    b.vline(14, 2, 14, '#7a756f');
    for (let i = 0; i < 5; i++) b.set(2 + Math.floor(r() * 12), 2 + Math.floor(r() * 12), '#9e9890');
  }
  b.hline(0, 15, 0, EDGE); b.hline(0, 15, 15, EDGE); b.vline(0, 0, 15, EDGE); b.vline(15, 0, 15, EDGE);
  return b;
}
