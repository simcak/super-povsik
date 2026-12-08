// Logo SUPER POVŠÍK (bez prohlížeče – dá se vyrenderovat i v Node náhledu).
import { PixelBuffer } from '../engine/pixels.js';
import { drawText, textWidth } from '../engine/font.js';
import { drawGear } from './items.js';
import { KOVO_BLUE } from './palette.js';

/** Logo SUPER POVŠÍK: kovová písmena, „O“ je modré ozubené kolo (znak KOVO). */
export function buildLogo() {
  const metal = (rows, top, bottom) => (y, h) => {
    const t = y / (h - 1);
    for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) return rows[i - 1][1];
    return bottom;
  };
  const big = (text, scale, colorAt, outline) => {
    const w = textWidth(text) + 1, h = 11;
    const mask = new PixelBuffer(w, h);
    drawText(mask, text, 0, 0, '#ffffff');
    const out = new PixelBuffer(w * scale + 6, h * scale + 6);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!mask.alpha(x, y)) continue;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
        const py = y * scale + sy;
        out.set(x * scale + sx + 3, py + 3, colorAt(py, h * scale));
      }
    }
    // stín a obrys
    const shadow = out.clone();
    const res = new PixelBuffer(out.w, out.h);
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) if (shadow.alpha(x, y)) res.set(x + 2, y + 2, '#2a1a10');
    res.blit(out);
    res.outline(outline);
    return res;
  };
  const gold = metal([[0, '#fff6c0'], [0.3, '#ffd84a'], [0.55, '#f0a020'], [0.8, '#c06a10'], [1, '#8a4a10']], '#fff6c0', '#8a4a10');
  const chrome = metal([[0, '#ffffff'], [0.35, '#dfe8f2'], [0.5, '#8ea4bc'], [0.75, '#c8d6e4'], [1, '#6a7e96']], '#fff', '#6a7e96');
  const superTxt = big('SUPER', 3, chrome, '#1a1220');
  const povsik = big('POVŠÍK', 6, gold, '#1a1220');
  // ozubené kolo místo „O“: písmeno O je druhé (P=0, O=1) → x = (6 px na znak) * 1 * 6
  const ox = 3 + 6 * 6, oy = 3 + 3 * 6;
  const gw = 5 * 6, gh = 7 * 6;
  for (let y = oy - 2; y < oy + gh + 2; y++) for (let x = ox - 2; x < ox + gw + 2; x++) povsik.clear(x, y);
  // vyčištěné místo znovu obtáhnout: nakreslit kolo
  const cx = ox + gw / 2 - 0.5, cy = oy + gh / 2 - 0.5;
  drawGear(povsik, cx, cy, {
    teeth: 10, rOuter: 21, rRoot: 17.5, rHole: 0,
    colors: { light: KOVO_BLUE.light, mid: KOVO_BLUE.mid, dark: KOVO_BLUE.main, outline: '#1a1220' },
  });
  // tmavý střed s „42“
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
    const d = Math.hypot(x, y);
    if (d <= 13.4) povsik.set(Math.round(cx + x), Math.round(cy + y), d > 12.2 ? KOVO_BLUE.dark : '#0c1040');
  }
  const tiny = new PixelBuffer(12, 10);
  drawText(tiny, '42', 0, 0, '#ffffff');
  for (let y = 3; y < 10; y++) for (let x = 0; x < 12; x++) {
    if (tiny.alpha(x, y)) povsik.fillRect(Math.round(cx - 11 + x * 2), Math.round(cy - 7 + (y - 3) * 2), 2, 2, y < 6 ? '#ffffff' : '#ffe9a8');
  }
  return { super: superTxt, povsik };
}

