// Lidé v davu, kteří čekají na Povšíka (a kolegové, kteří s ním běží při Solidaritě).
// Kreslí se zepředu podle parametrů, takže se dají snadno přidat další.
import { PixelBuffer, mix } from '../engine/pixels.js';
import { drawText, TINY } from '../engine/font.js';
import { JACKET } from './palette.js';

export const PERSON_W = 16;
export const PERSON_H = 28;

// Typy lidí z fabriky i z kanceláří
export const PEOPLE = [
  { skin: '#f1c09a', hair: '#4a3020', hairStyle: 'cap', cap: '#2f5fb0', top: '#2f5fb0', pants: '#2f5fb0', overalls: true },
  { skin: '#e8b48c', hair: '#d8a040', hairStyle: 'ponytail', top: '#ff8a1a', vest: true, pants: '#30323a' },
  { skin: '#c88a62', hair: '#1e1a18', hairStyle: 'short', top: '#d8343a', print: 'KOVO', pants: '#3a3f55' },
  { skin: '#f3c6a2', hair: '#9a9a9a', hairStyle: 'bald', top: '#f4f4f4', tie: '#2b4fa8', pants: '#3a3f55' },
  { skin: '#f0c4a0', hair: '#7a3a1a', hairStyle: 'long', top: '#6a4fb0', pants: '#2c2c38' },
  { skin: '#e0aa80', hair: '#2a2018', hairStyle: 'helmet', helmet: '#ffd23a', top: '#2e8a4a', pants: '#2e8a4a', overalls: true },
  { skin: '#f5cfb0', hair: '#c8b070', hairStyle: 'bob', top: '#2aa3a8', pants: '#3b3048' },
  { skin: '#d9a078', hair: '#3a2a20', hairStyle: 'short', top: '#ff8a1a', vest: true, pants: '#2f5fb0' },
];

const OUT = '#1d1418';

/**
 * pose: 'idle' | 'idle2' | 'cheer' | 'cheer2' | 'wave' | 'run0' | 'run1'
 */
function drawPerson(p, pose) {
  const b = new PixelBuffer(PERSON_W, PERSON_H);
  const jump = pose === 'cheer2' ? -2 : 0;
  const bob = pose === 'idle2' ? 1 : 0;
  const y0 = 4 + jump + bob;
  const skinD = mix(p.skin, '#000', 0.2);
  const topD = mix(p.top, '#000', 0.28);
  const pantsD = mix(p.pants, '#000', 0.3);

  // nohy
  const legY = y0 + 16;
  const legLen = 5 - bob;
  const run = pose === 'run0' ? 1 : pose === 'run1' ? -1 : 0;
  b.fillRect(5, legY, 3, legLen + (run > 0 ? -1 : 0), p.pants);
  b.fillRect(8, legY, 3, legLen + (run < 0 ? -1 : 0), pantsD);
  b.fillRect(4, legY + legLen + (run > 0 ? -1 : 0), 4, 2, '#3a2a22');
  b.fillRect(8, legY + legLen + (run < 0 ? -1 : 0), 4, 2, '#2a1e18');

  // trup
  b.fillRect(3, y0 + 8, 10, 9, p.top);
  b.vline(12, y0 + 9, y0 + 16, topD);
  b.hline(3, 12, y0 + 16, topD);
  if (p.overalls) {
    b.fillRect(5, y0 + 11, 6, 6, mix(p.top, '#fff', 0.12));
    b.set(5, y0 + 9, '#ffd24a'); b.set(10, y0 + 9, '#ffd24a');
  }
  if (p.vest) {
    b.vline(5, y0 + 8, y0 + 15, '#e8ff60');
    b.vline(10, y0 + 8, y0 + 15, '#e8ff60');
    b.hline(3, 12, y0 + 13, '#e8ff60');
  }
  if (p.tie) {
    b.vline(7, y0 + 9, y0 + 14, p.tie); b.vline(8, y0 + 9, y0 + 14, p.tie);
    b.set(7, y0 + 8, '#ffffff');
  }
  if (p.print) drawText(b, 'K', 6, y0 + 10, '#ffffff', TINY);
  if (p.jacket) {
    // zip a límec modré bundy
    b.vline(8, y0 + 9, y0 + 15, JACKET.zip);
    b.hline(5, 10, y0 + 8, JACKET.light);
  }

  // ruce
  const up = pose === 'cheer' || pose === 'cheer2';
  const leftUp = up, rightUp = up || pose === 'wave';
  const arm = (x, raised, swing) => {
    if (raised) {
      b.fillRect(x, y0 + 2, 2, 7, p.top);
      b.fillRect(x, y0, 2, 2, p.skin);
    } else {
      b.fillRect(x, y0 + 9 + swing, 2, 6, p.top);
      b.fillRect(x, y0 + 15 + swing, 2, 2, p.skin);
    }
  };
  arm(1, leftUp, run);
  arm(13, rightUp, -run);

  // hlava
  const hx = 4, hy = y0;
  b.fillRect(hx, hy + 1, 8, 7, p.skin);
  b.fillRect(hx + 1, hy, 6, 1, p.skin);
  b.vline(hx + 7, hy + 2, hy + 7, skinD);
  b.set(hx + 2, hy + 4, '#2a1a14');
  b.set(hx + 5, hy + 4, '#2a1a14');
  if (up || pose === 'wave') {
    b.hline(hx + 2, hx + 5, hy + 6, '#8e3b2f');
  } else {
    b.hline(hx + 3, hx + 4, hy + 6, '#8e3b2f');
  }
  b.set(hx + 1, hy + 5, mix(p.skin, '#ff6060', 0.25));
  b.set(hx + 6, hy + 5, mix(p.skin, '#ff6060', 0.25));

  // vlasy / pokrývka hlavy
  const H = p.hair;
  switch (p.hairStyle) {
    case 'cap':
      b.fillRect(hx, hy - 1, 8, 3, p.cap);
      b.hline(hx - 1, hx + 8, hy + 2, mix(p.cap, '#000', 0.3));
      break;
    case 'helmet':
      b.fillRect(hx, hy - 2, 8, 4, p.helmet);
      b.hline(hx - 1, hx + 8, hy + 2, mix(p.helmet, '#000', 0.25));
      b.set(hx + 2, hy - 1, '#fff6b0');
      break;
    case 'ponytail':
      b.fillRect(hx, hy - 1, 8, 3, H);
      b.fillRect(hx + 8, hy + 1, 2, 5, H);
      break;
    case 'long':
      b.fillRect(hx, hy - 1, 8, 3, H);
      b.fillRect(hx - 1, hy + 1, 2, 9, H);
      b.fillRect(hx + 7, hy + 1, 2, 9, H);
      break;
    case 'bob':
      b.fillRect(hx - 1, hy - 1, 10, 3, H);
      b.fillRect(hx - 1, hy + 2, 2, 5, H);
      b.fillRect(hx + 7, hy + 2, 2, 5, H);
      break;
    case 'bald':
      b.set(hx, hy + 2, H); b.set(hx, hy + 3, H); b.set(hx + 7, hy + 2, H); b.set(hx + 7, hy + 3, H);
      break;
    default:
      b.fillRect(hx, hy - 1, 8, 3, H);
      b.set(hx + 7, hy + 2, H);
  }
  return b.outline(OUT);
}

export function buildPerson(p) {
  const poses = ['idle', 'idle2', 'cheer', 'cheer2', 'wave', 'run0', 'run1'];
  return Object.fromEntries(poses.map((pose) => [pose, drawPerson(p, pose)]));
}

export function buildPeople() {
  return PEOPLE.map(buildPerson);
}

/** Kolegové ze Solidarity: stejní lidé, ale v modré bundě jako Povšík. */
export function buildHelpers() {
  return PEOPLE.map((p) => buildPerson({
    ...p, top: JACKET.main, jacket: true, vest: false, overalls: false, tie: null, print: null,
  }));
}
