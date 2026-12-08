// Povšík – herní postavička. Hlava a trup jsou ručně kreslené (text), ruce a nohy
// se kreslí podle úhlů (stupně, 0 = svisle dolů, + = dopředu ve směru pohledu).
// Postava se kreslí otočená doprava; doleva ji zrcadlí renderer.
import { PixelBuffer } from '../engine/pixels.js';
import { JACKET } from './palette.js';

export const HERO_W = 24;
export const HERO_H = 38;

// ── Éra 2026: zlaté vlnité vlasy, bílý vous, modrá bunda, černá košile ─────────
const PAL_2026 = {
  O: '#2a1a14', // obrys
  D: '#8a5422', d: '#b8762e', h: '#e2a845', H: '#f5d27e', L: '#fff1c2', // vlasy
  s: '#f3b58c', S: '#d68b62', t: '#a8613f', // pleť
  e: '#2a1a14', m: '#8e3b2f', n: '#ffffff', // oči, ústa, zuby
  w: '#f7f4ee', g: '#d2cabe', G: '#a69d90', // vous
  J: JACKET.light, j: JACKET.main, k: JACKET.shade, K: JACKET.deep, z: JACKET.zip, // modrá bunda
  b: '#1e1e26', B: '#3b3b4a', // košile
  p: '#2e3446', P: '#465069', q: '#1f2330', // kalhoty
  f: '#5b3824', F: '#7d5034', // boty
};

// Hlava 22×20, pohled mírně doprava. Ofina přes čelo, obočí (ř. 9), oči (ř. 10),
// nos (ř. 11–12), knír (ř. 13), úsměv se zuby (ř. 14–15), bílý vous, vlasy až k límci.
const HEAD_2026 = [
  '.......OOOOOOO........',
  '.....OOhHHLdHHhOO.....',
  '....OhHLLHHdHHHhhO....',
  '...OdhHHLHHHdhHHHhO...',
  '..OdhdhHhhhhdHLLHhhO..',
  '.OdhHhdhhHhhdHHhhdhhO.',
  'OdhhdhhHHhhhhdhhhhdhhO',
  'ODdhHhdhdsssshHHhhhdhO',
  'ODhHhdhdsssssshdshdhdO',
  'ODhHhdhdsDDsssDDssShdO',
  'ODHhdhHdSeessseessShdO',
  'ODHhdhHdSsssSsssssSdO.',
  'ODhdhHhdSssStSssssSO..',
  'ODhdhHhdSsgwgwwwgsO...',
  'ODHhdhHdgwmnnnnmwgO...',
  'ODHhdhHdggwmmmwgwgO...',
  '.ODhHhddgwgwwgwgwgO...',
  '.ODhdHhdOggwgwgwGO....',
  'OHdOhdO..OGggggGO.....',
  '.OO.OO....OOOOOO......',
];

const HEAD_VARIANTS_2026 = {
  blink: { 10: 'ODHhdhHdSttsssttssShdO' },
  happy: { 14: 'ODHhdhHdgmnnnnnnmgO...', 15: 'ODHhdhHdgwmmmmmwwgO...' },
  hurt: { 10: 'ODHhdhHdStDsssDtssShdO', 14: 'ODHhdhHdgwwmmmmwwgO...', 15: 'ODHhdhHdggwwwwwgwgO...' },
};

// Trup 14×11 (modrá bunda s límcem, pod ní černá košile, dole zip).
const TORSO_2026 = [
  '..OOOOOOOOOO..',
  '.OkjjjjjJbbJO.',
  'OkjjjjjjJbbbJO',
  'OkjjjjjjJbbbJO',
  'OkjjjjjjjJbbJO',
  'OkjjjjjjjJbBjO',
  'OkkjjjjjjjJbjO',
  'OkkjjjjjjjJbjO',
  'OKkjjjjjjjjzjO',
  'OKkkjjjjjjjzkO',
  'OOOOOOOOOOOOOO',
];

const ERAS = {
  2026: {
    palette: PAL_2026,
    head: HEAD_2026,
    headVariants: HEAD_VARIANTS_2026,
    torso: TORSO_2026,
    arm: { front: ['j', 'k'], back: ['k', 'K'], hand: ['s', 'S'] },
    leg: { front: ['p', 'P'], back: ['q', 'p'], shoe: ['f', 'F'] },
  },
};

// ── Kreslení končetin ────────────────────────────────────────────────────────
const rad = (deg) => (deg * Math.PI) / 180;

/**
 * Tlustá čára ze segmentů (rameno→loket→ruka nebo kyčel→koleno→chodidlo).
 * Vrací koncový bod. Strana „zpět“ (za pohybem) je stínovaná.
 */
function drawSegments(buf, x0, y0, segs, width, light, dark) {
  let x = x0, y = y0, ang = 0;
  for (const s of segs) {
    ang += s.ang;
    const dx = Math.sin(rad(ang)), dy = Math.cos(rad(ang));
    for (let t = 0; t <= s.len; t += 0.25) {
      const cx = x + dx * t, cy = y + dy * t;
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
        const px = Math.round(cx + ox), py = Math.round(cy + oy);
        // vzdálenost bodu od osy čáry
        const rx = px - cx, ry = py - cy;
        const perp = rx * dy - ry * dx; // kladná = vzadu
        if (Math.hypot(rx, ry) > width / 2 + 0.1) continue;
        buf.set(px, py, perp > 0.4 ? dark : light);
      }
    }
    x += dx * s.len;
    y += dy * s.len;
  }
  return { x, y, ang };
}

function drawArm(frame, pal, colors, shoulder, angle, elbow) {
  const b = new PixelBuffer(HERO_W, HERO_H);
  const end = drawSegments(b, shoulder.x, shoulder.y, [
    { len: 4, ang: angle },
    { len: 3, ang: elbow },
  ], 3, pal[colors[0]], pal[colors[1]]);
  // ruka
  const hx = Math.round(end.x), hy = Math.round(end.y);
  b.fillRect(hx - 1, hy - 1 + 1, 2, 2, pal.s);
  b.set(hx, hy + 1, pal.S);
  b.outline(pal.O);
  frame.blit(b);
}

function drawLeg(frame, pal, colors, shoeColors, hip, thigh, knee) {
  const b = new PixelBuffer(HERO_W, HERO_H);
  const end = drawSegments(b, hip.x, hip.y, [
    { len: 4, ang: thigh },
    { len: 4, ang: -knee },
  ], 4, pal[colors[0]], pal[colors[1]]);
  // bota směřuje vždy dopředu
  const fx = Math.round(end.x), fy = Math.round(end.y);
  b.fillRect(fx - 2, fy, 5, 2, pal[shoeColors[0]]);
  b.hline(fx - 2, fx + 2, fy, pal[shoeColors[1]]);
  b.outline(pal.O);
  frame.blit(b);
  return fy + 2; // spodní okraj boty (vč. obrysu)
}

// ── Pózy: každá animace je seznam snímků s parametry ───────────────────────
// bob = posun těla dolů; armF/armB = [rameno, loket]; legF/legB = [stehno, ohyb kolene]
function runPoses() {
  const frames = [];
  for (let i = 0; i < 8; i++) {
    const p = (i / 8) * Math.PI * 2;
    const leg = (ph) => {
      const swing = Math.sin(ph); // + = noha jde dopředu
      const thigh = 38 * swing;
      const knee = 18 + 52 * Math.max(0, Math.cos(ph - 0.4)); // přednášení nohy = víc pokrčené koleno
      return [thigh, knee];
    };
    frames.push({
      bob: Math.round(Math.abs(Math.sin(p)) * 1.4) === 1 ? 0 : 1,
      legF: leg(p),
      legB: leg(p + Math.PI),
      armF: [-48 * Math.sin(p), 55],
      armB: [48 * Math.sin(p), 55],
      grounded: true,
    });
  }
  return frames;
}

export const POSES = {
  idle: [
    { bob: 0, legF: [8, 4], legB: [-6, 2], armF: [6, 10], armB: [-8, 10], grounded: true },
    { bob: 0, legF: [8, 4], legB: [-6, 2], armF: [6, 12], armB: [-8, 12], grounded: true },
    { bob: 1, legF: [8, 8], legB: [-6, 6], armF: [8, 14], armB: [-10, 14], grounded: true },
    { bob: 1, legF: [8, 8], legB: [-6, 6], armF: [8, 14], armB: [-10, 14], grounded: true, head: 'blink' },
  ],
  run: runPoses(),
  jump: [
    { bob: 0, legF: [55, 85], legB: [-15, 20], armF: [110, 45], armB: [-95, -30], head: 'happy' },
  ],
  fall: [
    { bob: 0, legF: [25, 35], legB: [-20, 30], armF: [120, 25], armB: [-115, -25] },
  ],
  // dvojskok: kolena přitažená, ruce do stran
  spin: [
    { bob: 0, legF: [80, 110], legB: [55, 100], armF: [95, 20], armB: [-100, -20], head: 'happy' },
  ],
  land: [
    { bob: 3, legF: [30, 70], legB: [-25, 60], armF: [50, 30], armB: [-50, -20], grounded: true },
  ],
  hurt: [
    { bob: 0, legF: [30, 30], legB: [-30, 30], armF: [125, 35], armB: [-125, -35], head: 'hurt' },
  ],
  throw: [
    { bob: 0, legF: [12, 6], legB: [-12, 4], armF: [-55, 15], armB: [-20, 10], grounded: true },
    { bob: 0, legF: [14, 8], legB: [-12, 4], armF: [35, 25], armB: [-30, 10], grounded: true },
    { bob: 1, legF: [16, 12], legB: [-12, 6], armF: [95, 25], armB: [-35, 10], grounded: true, head: 'happy' },
    { bob: 0, legF: [12, 6], legB: [-12, 4], armF: [70, 15], armB: [-20, 10], grounded: true, head: 'happy' },
  ],
  cheer: [
    { bob: 0, legF: [10, 6], legB: [-10, 6], armF: [125, 45], armB: [-125, -45], grounded: true, head: 'happy' },
    { bob: 2, legF: [16, 30], legB: [-16, 30], armF: [105, 60], armB: [-105, -60], grounded: true, head: 'happy' },
  ],
};

function headRows(era, variant) {
  const rows = [...era.head];
  const v = variant && era.headVariants[variant];
  if (v) for (const [i, r] of Object.entries(v)) rows[i] = r;
  return rows;
}

/** Sestaví jeden snímek postavy z parametrů pózy. */
export function buildHeroFrame(eraKey, pose) {
  const era = ERAS[eraKey];
  const pal = era.palette;
  const f = new PixelBuffer(HERO_W, HERO_H);
  const bob = pose.bob || 0;
  const torsoX = 5, torsoY = 18 + bob;
  const hipY = torsoY + 9;

  // Kyčle: pro snímky na zemi dorovnáme výšku tak, aby nižší bota stála na spodním řádku.
  let legShift = 0;
  if (pose.grounded) {
    const probe = new PixelBuffer(HERO_W, HERO_H + 12);
    const a = drawLeg(probe, pal, era.leg.front, era.leg.shoe, { x: 12, y: hipY }, ...pose.legF);
    const b = drawLeg(probe, pal, era.leg.back, era.leg.shoe, { x: 10, y: hipY }, ...pose.legB);
    legShift = HERO_H - 1 - Math.max(a, b);
  }
  const shift = (y) => y + legShift;

  // vzadu: zadní ruka a zadní noha
  drawArm(f, pal, era.arm.back, { x: 7, y: shift(torsoY + 3) }, ...pose.armB);
  drawLeg(f, pal, era.leg.back, era.leg.shoe, { x: 10, y: shift(hipY) }, ...pose.legB);
  drawLeg(f, pal, era.leg.front, era.leg.shoe, { x: 13, y: shift(hipY) }, ...pose.legF);
  // trup a hlava (hlava o pixel „dozadu“ za pohybem těla – vlasy působí živěji)
  f.drawRows(era.torso, pal, torsoX, shift(torsoY));
  f.drawRows(headRows(era, pose.head), pal, 1, shift(bob > 1 ? bob - 1 : 0));
  // přední ruka přes trup
  drawArm(f, pal, era.arm.front, { x: 15, y: shift(torsoY + 3) }, ...pose.armF);
  return f;
}

/** Všechny animace pro danou éru: { idle: [PixelBuffer…], run: […], … } */
export function buildHero(eraKey = 2026) {
  const out = {};
  for (const [name, poses] of Object.entries(POSES)) out[name] = poses.map((p) => buildHeroFrame(eraKey, p));
  return out;
}

export const HERO_ERAS = Object.keys(ERAS);
