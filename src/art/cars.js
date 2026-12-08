// Cizí auta – parodie na konkurenci. Kreslí se podle parametrů (bokorys, čelem doprava).
// Nápis je na dveřích drobným písmem. Žádná skutečná loga.
import { PixelBuffer, mix } from '../engine/pixels.js';
import { drawText, textWidth, TINY } from '../engine/font.js';

/**
 * Tvar karoserie popisuje výška horní hrany v každém sloupci:
 *  len      – délka auta
 *  hood     – výška kapoty/kufru (řádek od shora)
 *  roof     – řádek střechy
 *  roofFrom/roofTo – kde je střecha (sloupce)
 *  rearSlope/frontSlope – sklon zadního a předního skla (px)
 */
export const CAR_TYPES = {
  kija: {
    label: 'KIJA', len: 36, roof: 2, hood: 8, roofFrom: 7, roofTo: 22, rearSlope: 3, frontSlope: 6,
    body: '#d8343a', text: '#ffffff', wheelX: [8, 27],
  },
  tjota: {
    label: 'TJOTA', len: 42, roof: 3, hood: 9, roofFrom: 11, roofTo: 27, rearSlope: 5, frontSlope: 6,
    body: '#e8ecf0', text: '#c8202c', wheelX: [9, 32], trunk: true,
  },
  opl: {
    label: 'OPL', len: 34, roof: 3, hood: 9, roofFrom: 6, roofTo: 20, rearSlope: 4, frontSlope: 6,
    body: '#f5c51e', text: '#1d2a44', wheelX: [8, 25], stripe: '#1d2a44',
  },
  bivajdi: {
    label: 'BI-VAJ-DI', len: 52, roof: 3, hood: 9, roofFrom: 12, roofTo: 31, rearSlope: 9, frontSlope: 11,
    body: '#2b6fe0', text: '#ffffff', wheelX: [10, 42], electric: true,
  },
};

const DARK_OUTLINE = '#15131c';
const H = 26; // výška obrázku auta
const WHEEL_Y = 20; // střed kol
const SILL = 19; // spodní hrana karoserie

function topAt(t, x) {
  // horní hrana karoserie ve sloupci x
  if (x >= t.roofFrom && x <= t.roofTo) return t.roof;
  if (x < t.roofFrom && x >= t.roofFrom - t.rearSlope) {
    const k = (t.roofFrom - x) / t.rearSlope;
    return Math.round(t.roof + (t.hood - t.roof) * k);
  }
  if (x > t.roofTo && x <= t.roofTo + t.frontSlope) {
    const k = (x - t.roofTo) / t.frontSlope;
    return Math.round(t.roof + (t.hood - t.roof) * k);
  }
  // kapota a kufr mírně zaoblené na koncích
  if (x <= 1 || x >= t.len - 2) return t.hood + 2;
  if (x <= 2 || x >= t.len - 3) return t.hood + 1;
  return t.hood + (t.trunk ? 0 : 0);
}

function wheel(b, cx, cy, frame) {
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const r = Math.hypot(x, y);
    if (r > 4.4) continue;
    b.set(cx + x, cy + y, r > 2.6 ? '#22222a' : r > 1.2 ? '#a9b2bc' : '#5c6470');
  }
  // paprsky ráfku se točí
  const a = frame * (Math.PI / 4);
  for (let i = 0; i < 2; i++) {
    const ang = a + (i * Math.PI) / 2;
    b.set(cx + Math.round(Math.cos(ang) * 2), cy + Math.round(Math.sin(ang) * 2), '#ffffff');
    b.set(cx - Math.round(Math.cos(ang) * 2), cy - Math.round(Math.sin(ang) * 2), '#ffffff');
  }
  b.set(cx - 2, cy - 3, '#4a4a56');
}

/** Jeden snímek auta. lights: 'normal' | 'hazard-on' | 'hazard-off'; squash = propad při zaparkování */
function drawCar(t, frame, lights = 'normal', squash = 0, flip = false) {
  const b = new PixelBuffer(t.len + 2, H);
  const ox = 1;
  const light = mix(t.body, '#ffffff', 0.45);
  const dark = mix(t.body, '#000000', 0.35);
  const darker = mix(t.body, '#000000', 0.55);
  const beltY = t.hood + 1 + squash;

  for (let x = 0; x < t.len; x++) {
    const top = topAt(t, x) + squash;
    for (let y = top; y <= SILL; y++) {
      let c = t.body;
      if (y === top) c = light;
      else if (y >= SILL - 2) c = dark;
      else if (y === beltY + 1 && x > 2 && x < t.len - 3) c = mix(t.body, '#ffffff', 0.2);
      b.set(ox + x, y, c);
    }
  }
  // okna
  for (let x = t.roofFrom - t.rearSlope + 2; x <= t.roofTo + t.frontSlope - 2; x++) {
    const top = topAt(t, x) + squash + 1;
    for (let y = top; y <= beltY; y++) {
      const glare = (x + y) % 7 === 0 || (x + y) % 7 === 1;
      b.set(ox + x, y, glare ? '#e8f8ff' : y === top ? '#5b8fb4' : '#8fd0f0');
    }
  }
  // sloupek mezi okny + dveře
  const mid = Math.round((t.roofFrom + t.roofTo) / 2);
  b.vline(ox + mid, t.roof + squash + 1, SILL - 3, darker);
  // pruh (OPL)
  if (t.stripe) b.hline(ox + 2, ox + t.len - 3, SILL - 3, t.stripe);
  // nárazníky a světla
  const bumperY = SILL - 2;
  b.fillRect(ox - 1, bumperY, 3, 2, '#3a3a44');
  b.fillRect(ox + t.len - 2, bumperY, 3, 2, '#3a3a44');
  const front = lights === 'hazard-on' ? '#ffa020' : lights === 'hazard-off' ? '#7a6a40' : '#fff6c0';
  const rear = lights === 'hazard-on' ? '#ffa020' : lights === 'hazard-off' ? '#6a2a2a' : '#ff3a3a';
  b.fillRect(ox + t.len - 2, t.hood + 3 + squash, 2, 2, front);
  b.fillRect(ox, t.hood + 3 + squash, 2, 2, rear);
  // podběhy kol
  for (const wx of t.wheelX) {
    for (let y = -5; y <= 0; y++) for (let x = -5; x <= 5; x++) {
      if (Math.hypot(x, y) <= 5.4) b.set(ox + wx + x, WHEEL_Y + y, '#1a1a22');
    }
  }
  for (const wx of t.wheelX) wheel(b, ox + wx, WHEEL_Y, frame);
  // auto jedoucí doleva = zrcadlo, ale nápis musí zůstat čitelný
  let out = b;
  if (flip) {
    out = new PixelBuffer(b.w, b.h);
    out.blit(b, 0, 0, true);
  }
  // nápis na dveřích (mezi koly)
  const tw = textWidth(t.label, TINY);
  const wheelMid = (t.wheelX[0] + t.wheelX[1]) / 2;
  const tx = flip ? Math.round(b.w - 1 - ox - wheelMid - tw / 2) : ox + Math.round(wheelMid - tw / 2);
  drawText(out, t.label, tx, beltY + 1, t.text, TINY);
  out.outline(DARK_OUTLINE);
  return out;
}

/** Snímky pro jedno auto: jízda (4), zaparkované se blikači (2) – zvlášť doprava a doleva. */
export function buildCar(key) {
  const t = CAR_TYPES[key];
  const set = (flip) => ({
    drive: [0, 1, 2, 3].map((f) => drawCar(t, f, 'normal', 0, flip)),
    parked: [drawCar(t, 0, 'hazard-on', 1, flip), drawCar(t, 0, 'hazard-off', 1, flip)],
  });
  return { right: set(false), left: set(true), w: t.len + 2, h: H };
}

export const CAR_KEYS = Object.keys(CAR_TYPES);
