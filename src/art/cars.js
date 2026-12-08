// Auta čínské konkurence. Kreslí se podle parametrů (bokorys, čelem doprava).
// Na dveřích mají čitelné čínské znaky (písmo HANZI v src/engine/font.js). Žádná skutečná loga.
import { PixelBuffer, mix } from '../engine/pixels.js';
import { drawText, textWidth, HANZI } from '../engine/font.js';

/**
 * Tvar karoserie popisuje výška horní hrany v každém sloupci:
 *  label    – nápis čínskými znaky (+ překlad v komentáři)
 *  len      – délka auta
 *  hood     – výška kapoty/kufru (řádek od shora)
 *  roof     – řádek střechy
 *  roofFrom/roofTo – kde je střecha (sloupce)
 *  rearSlope/frontSlope – sklon zadního a předního skla (px)
 */
export const CAR_TYPES = {
  ev: {
    label: '电车', // elektroauto
    len: 40, roof: 3, hood: 10, roofFrom: 7, roofTo: 25, rearSlope: 3, frontSlope: 7,
    body: '#d8343a', text: '#ffe24a', wheelX: [8, 31],
  },
  export: {
    label: '出口', // export
    len: 46, roof: 3, hood: 11, roofFrom: 11, roofTo: 30, rearSlope: 5, frontSlope: 7,
    body: '#e8ecf0', text: '#c8202c', wheelX: [9, 36],
  },
  cheap: {
    label: '一万元', // za deset tisíc jüanů
    len: 42, roof: 3, hood: 10, roofFrom: 7, roofTo: 25, rearSlope: 4, frontSlope: 7,
    body: '#f5c51e', text: '#c8202c', wheelX: [8, 33],
  },
  charger: {
    label: '快充', // rychlonabíjení
    len: 56, roof: 3, hood: 11, roofFrom: 13, roofTo: 35, rearSlope: 9, frontSlope: 12,
    body: '#1f9e86', text: '#ffffff', wheelX: [11, 45],
  },
};

const DARK_OUTLINE = '#15131c';
const H = 32; // výška obrázku auta
const WHEEL_Y = 26; // střed kol
const SILL = 25; // spodní hrana karoserie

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
  return t.hood;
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

/** Svislé převrácení (vrak letí koly vzhůru). */
function flipVertical(src) {
  const out = new PixelBuffer(src.w, src.h);
  for (let y = 0; y < src.h; y++) out.data.set(src.data.subarray(y * src.w * 4, (y + 1) * src.w * 4), (src.h - 1 - y) * src.w * 4);
  return out;
}

/** Jeden snímek auta. wreck = rozbité (prasklá skla, promáčkliny, zhasnutá světla). */
function drawCar(t, frame, { wreck = false, flip = false } = {}) {
  const b = new PixelBuffer(t.len + 2, H);
  const ox = 1;
  const body = wreck ? mix(t.body, '#3a3236', 0.25) : t.body;
  const light = mix(body, '#ffffff', 0.45);
  const dark = mix(body, '#000000', 0.35);
  const darker = mix(body, '#000000', 0.55);
  const beltY = t.hood + 1;

  for (let x = 0; x < t.len; x++) {
    const top = topAt(t, x);
    for (let y = top; y <= SILL; y++) {
      let c = body;
      if (y === top) c = light;
      else if (y >= SILL - 2) c = dark;
      else if (y === beltY + 1 && x > 2 && x < t.len - 3) c = mix(body, '#ffffff', 0.2);
      b.set(ox + x, y, c);
    }
  }
  // okna (u vraku tmavá a prasklá)
  for (let x = t.roofFrom - t.rearSlope + 2; x <= t.roofTo + t.frontSlope - 2; x++) {
    const top = topAt(t, x) + 1;
    for (let y = top; y <= beltY; y++) {
      if (wreck) {
        const crack = (x * 3 + y * 5) % 11 === 0 || (x - y * 2) % 9 === 0;
        b.set(ox + x, y, crack ? '#dff4ff' : '#45576a');
      } else {
        const glare = (x + y) % 7 === 0 || (x + y) % 7 === 1;
        b.set(ox + x, y, glare ? '#e8f8ff' : y === top ? '#5b8fb4' : '#8fd0f0');
      }
    }
  }
  // sloupek mezi okny + dveře
  const mid = Math.round((t.roofFrom + t.roofTo) / 2);
  b.vline(ox + mid, t.roof + 1, beltY, darker);
  b.vline(ox + mid, SILL - 2, SILL, darker);
  // nárazníky a světla
  const bumperY = SILL - 2;
  b.fillRect(ox - 1, bumperY, 3, 2, '#3a3a44');
  b.fillRect(ox + t.len - 2, bumperY, 3, 2, '#3a3a44');
  b.fillRect(ox + t.len - 2, t.hood + 3, 2, 2, wreck ? '#6a6450' : '#fff6c0');
  b.fillRect(ox, t.hood + 3, 2, 2, wreck ? '#5a2a2a' : '#ff3a3a');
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
  const tw = textWidth(t.label, HANZI);
  const wheelMid = (t.wheelX[0] + t.wheelX[1]) / 2;
  const tx = flip ? Math.round(b.w - 1 - ox - wheelMid - tw / 2) : ox + Math.round(wheelMid - tw / 2);
  drawText(out, t.label, tx, beltY + 1, t.text, HANZI);
  // promáčkliny vraku
  if (wreck) {
    for (const [dx, dy] of [[0.2, 2], [0.55, 6], [0.8, 3]]) {
      const x = Math.round(t.len * dx), y = beltY + dy;
      out.set(ox + x, y, darker);
      out.set(ox + x + 1, y + 1, darker);
      out.set(ox + x - 1, y + 1, light);
    }
  }
  out.outline(DARK_OUTLINE);
  return wreck ? flipVertical(out) : out;
}

/** Snímky pro jedno auto: jízda (4) a vrak (převrácený) – zvlášť doprava a doleva. */
export function buildCar(key) {
  const t = CAR_TYPES[key];
  const set = (flip) => ({
    drive: [0, 1, 2, 3].map((f) => drawCar(t, f, { flip })),
    wreck: drawCar(t, 0, { wreck: true, flip }),
  });
  return { right: set(false), left: set(true), w: t.len + 2, h: H };
}

export const CAR_KEYS = Object.keys(CAR_TYPES);
