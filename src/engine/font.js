// Vlastní pixelové písmo s českou diakritikou (velká písmena; malá se převedou).
// FONT = 5×7 (+3 řádky nahoře pro háčky a čárky), TINY = 3×5 pro nápisy na autech.

const G = (s) => s.trim().split(/\s+/);

const BIG = {
  A: G('.###. #...# #...# ##### #...# #...# #...#'),
  B: G('####. #...# #...# ####. #...# #...# ####.'),
  C: G('.###. #...# #.... #.... #.... #...# .###.'),
  D: G('####. #...# #...# #...# #...# #...# ####.'),
  E: G('##### #.... #.... ####. #.... #.... #####'),
  F: G('##### #.... #.... ####. #.... #.... #....'),
  G: G('.###. #...# #.... #.### #...# #...# .####'),
  H: G('#...# #...# #...# ##### #...# #...# #...#'),
  I: G('### .#. .#. .#. .#. .#. ###'),
  J: G('..### ...#. ...#. ...#. #..#. #..#. .##..'),
  K: G('#...# #..#. #.#.. ##... #.#.. #..#. #...#'),
  L: G('#.... #.... #.... #.... #.... #.... #####'),
  M: G('#...# ##.## #.#.# #.#.# #...# #...# #...#'),
  N: G('#...# ##..# #.#.# #..## #...# #...# #...#'),
  O: G('.###. #...# #...# #...# #...# #...# .###.'),
  P: G('####. #...# #...# ####. #.... #.... #....'),
  Q: G('.###. #...# #...# #...# #.#.# #..#. .##.#'),
  R: G('####. #...# #...# ####. #.#.. #..#. #...#'),
  S: G('.#### #.... #.... .###. ....# ....# ####.'),
  T: G('##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..'),
  U: G('#...# #...# #...# #...# #...# #...# .###.'),
  V: G('#...# #...# #...# #...# #...# .#.#. ..#..'),
  W: G('#...# #...# #...# #.#.# #.#.# #.#.# .#.#.'),
  X: G('#...# #...# .#.#. ..#.. .#.#. #...# #...#'),
  Y: G('#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..'),
  Z: G('##### ....# ...#. ..#.. .#... #.... #####'),
  0: G('.###. #...# #..## #.#.# ##..# #...# .###.'),
  1: G('..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.'),
  2: G('.###. #...# ....# ...#. ..#.. .#... #####'),
  3: G('####. ....# ....# .###. ....# ....# ####.'),
  4: G('...#. ..##. .#.#. #..#. ##### ...#. ...#.'),
  5: G('##### #.... ####. ....# ....# #...# .###.'),
  6: G('.###. #.... #.... ####. #...# #...# .###.'),
  7: G('##### ....# ...#. ..#.. .#... .#... .#...'),
  8: G('.###. #...# #...# .###. #...# #...# .###.'),
  9: G('.###. #...# #...# .#### ....# ....# .###.'),
  '.': G('. . . . . . #'),
  ',': G('.. .. .. .. .. .# #.'),
  '!': G('# # # # # . #'),
  '?': G('.###. #...# ....# ...#. ..#.. ..... ..#..'),
  ':': G('. . # . . # .'),
  ';': G('.. .. .# .. .. .# #.'),
  '-': G('... ... ... ### ... ... ...'),
  '+': G('..... ..#.. ..#.. ##### ..#.. ..#.. .....'),
  '/': G('....# ...#. ...#. ..#.. .#... .#... #....'),
  '%': G('##..# ##.#. ...#. ..#.. .#... .#.## #..##'),
  '·': G('. . . # . . .'),
  '×': G('..... #...# .#.#. ..#.. .#.#. #...# .....'),
  '(': G('.# #. #. #. #. #. .#'),
  ')': G('#. .# .# .# .# .# #.'),
  "'": G('# # . . . . .'),
  '"': G('#.# #.# ... ... ... ... ...'),
  '„': G('... ... ... ... ... #.# #.#'),
  '“': G('#.# #.# ... ... ... ... ...'),
  '>': G('#.... .#... ..#.. ...#. ..#.. .#... #....'),
  '<': G('....# ...#. ..#.. .#... ..#.. ...#. ....#'),
  '_': G('..... ..... ..... ..... ..... ..... #####'),
  '…': G('..... ..... ..... ..... ..... ..... #.#.#'),
  '→': G('..... ..#.. ...#. ##### ...#. ..#.. .....'),
  '←': G('..... ..#.. .#... ##### .#... ..#.. .....'),
};

const TINY_GLYPHS = {
  A: G('.#. #.# ### #.# #.#'), B: G('##. #.# ##. #.# ##.'), C: G('.## #.. #.. #.. .##'),
  D: G('##. #.# #.# #.# ##.'), E: G('### #.. ##. #.. ###'), F: G('### #.. ##. #.. #..'),
  G: G('.## #.. #.# #.# .##'), H: G('#.# #.# ### #.# #.#'), I: G('### .#. .#. .#. ###'),
  J: G('..# ..# ..# #.# .#.'), K: G('#.# #.# ##. #.# #.#'), L: G('#.. #.. #.. #.. ###'),
  M: G('#.# ### ### #.# #.#'), N: G('##. #.# #.# #.# #.#'), O: G('.#. #.# #.# #.# .#.'),
  P: G('##. #.# ##. #.. #..'), Q: G('.#. #.# #.# ##. .##'), R: G('##. #.# ##. #.# #.#'),
  S: G('.## #.. .#. ..# ##.'), T: G('### .#. .#. .#. .#.'), U: G('#.# #.# #.# #.# ###'),
  V: G('#.# #.# #.# #.# .#.'), W: G('#.# #.# ### ### #.#'), X: G('#.# #.# .#. #.# #.#'),
  Y: G('#.# #.# .#. .#. .#.'), Z: G('### ..# .#. #.. ###'),
  0: G('### #.# #.# #.# ###'), 1: G('.#. ##. .#. .#. ###'), 2: G('##. ..# .#. #.. ###'),
  3: G('##. ..# .#. ..# ##.'), 4: G('#.# #.# ### ..# ..#'), 5: G('### #.. ##. ..# ##.'),
  6: G('.## #.. ### #.# ###'), 7: G('### ..# .#. .#. .#.'), 8: G('### #.# ### #.# ###'),
  9: G('### #.# ### ..# ##.'), '-': G('... ... ### ... ...'), '.': G('. . . . #'),
  '%': G('#.# ..# .#. #.. #.#'), '/': G('..# ..# .#. #.. #..'), ':': G('. # . # .'),
  '+': G('... .#. ### .#. ...'),
};

// Diakritika: písmeno + značka nad ním
const ACCENTS = {
  Á: ['A', 'acute'], Č: ['C', 'caron'], Ď: ['D', 'caron'], É: ['E', 'acute'], Ě: ['E', 'caron'],
  Í: ['I', 'acute'], Ň: ['N', 'caron'], Ó: ['O', 'acute'], Ř: ['R', 'caron'], Š: ['S', 'caron'],
  Ť: ['T', 'caron'], Ú: ['U', 'acute'], Ů: ['U', 'ring'], Ý: ['Y', 'acute'], Ž: ['Z', 'caron'],
};

const MARKS = {
  acute: (c) => [[c + 1, -3], [c, -2]],
  caron: (c) => [[c - 1, -3], [c + 1, -3], [c, -2]],
  ring: (c) => [[c, -3], [c - 1, -2], [c + 1, -2], [c, -1]],
};

export const FONT = { glyphs: BIG, height: 7, top: 3, spacing: 1, space: 3, accents: true };
export const TINY = { glyphs: TINY_GLYPHS, height: 5, top: 0, spacing: 1, space: 2, accents: false };

/** Celková výška řádku (včetně místa na háčky). */
export const lineHeight = (font = FONT) => font.top + font.height + 2;

function resolve(ch, font) {
  const up = ch.toUpperCase();
  if (font.glyphs[up]) return { rows: font.glyphs[up], marks: [] };
  const acc = ACCENTS[up];
  if (acc && font.glyphs[acc[0]]) {
    const rows = font.glyphs[acc[0]];
    const c = Math.floor(rows[0].length / 2);
    return { rows, marks: font.accents ? MARKS[acc[1]](c) : [] };
  }
  return null;
}

/** Umí písmo daný znak? (mezery a konce řádků jsou v pořádku) */
export function hasGlyph(ch, font = FONT) {
  return ch === ' ' || ch === '\n' || !!resolve(ch, font);
}

export function textWidth(text, font = FONT) {
  let max = 0;
  for (const line of String(text).split('\n')) {
    let w = 0;
    for (const ch of line) {
      const g = resolve(ch, font);
      w += (g ? g.rows[0].length : font.space) + font.spacing;
    }
    max = Math.max(max, w - font.spacing);
  }
  return Math.max(0, max);
}

export function textHeight(text, font = FONT) {
  return String(text).split('\n').length * lineHeight(font) - 2;
}

/**
 * Nakreslí text do PixelBufferu. (x, y) = levý horní roh včetně prostoru pro diakritiku.
 * align: 'left' | 'center' (zarovnání víceřádkového textu).
 */
export function drawText(buf, text, x, y, color, font = FONT, align = 'left') {
  const lines = String(text).split('\n');
  const total = textWidth(text, font);
  lines.forEach((line, li) => {
    let cx = x + (align === 'center' ? Math.floor((total - textWidth(line, font)) / 2) : 0);
    const cy = y + li * lineHeight(font) + font.top;
    for (const ch of line) {
      const g = resolve(ch, font);
      if (!g) { cx += font.space + font.spacing; continue; }
      g.rows.forEach((r, ry) => {
        for (let rx = 0; rx < r.length; rx++) if (r[rx] === '#') buf.set(cx + rx, cy + ry, color);
      });
      for (const [mx, my] of g.marks) buf.set(cx + mx, cy + my, color);
      cx += g.rows[0].length + font.spacing;
    }
  });
}
