// Pixelový buffer nezávislý na prohlížeči. Kreslí se do něj veškerá grafika hry
// (sprity z textu i procedurální kresba). Ve hře se pak převede na canvas,
// v Node nástrojích na PNG.

const colorCache = new Map();

/** '#rgb' | '#rrggbb' | '#rrggbbaa' → [r, g, b, a] */
export function parseColor(c) {
  if (Array.isArray(c)) return c;
  let v = colorCache.get(c);
  if (v) return v;
  let h = c.slice(1);
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  v = [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255,
  ];
  colorCache.set(c, v);
  return v;
}

/** Smíchá dvě barvy (t = 0 → a, t = 1 → b). */
export function mix(a, b, t) {
  const A = parseColor(a), B = parseColor(b);
  return [0, 1, 2, 3].map((i) => Math.round(A[i] + (B[i] - A[i]) * t));
}

export class PixelBuffer {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x, y, color) {
    x |= 0; y |= 0;
    if (!this.inside(x, y)) return;
    const c = parseColor(color);
    const i = (y * this.w + x) * 4;
    if (c[3] === 255) {
      this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = 255;
    } else if (c[3] > 0) {
      const a = c[3] / 255;
      this.data[i] = this.data[i] * (1 - a) + c[0] * a;
      this.data[i + 1] = this.data[i + 1] * (1 - a) + c[1] * a;
      this.data[i + 2] = this.data[i + 2] * (1 - a) + c[2] * a;
      this.data[i + 3] = Math.max(this.data[i + 3], c[3]);
    }
  }

  /** Vrátí alfa kanál pixelu (0 mimo buffer). */
  alpha(x, y) {
    if (!this.inside(x, y)) return 0;
    return this.data[(y * this.w + x) * 4 + 3];
  }

  get(x, y) {
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  clear(x, y) {
    if (!this.inside(x, y)) return;
    this.data.fill(0, (y * this.w + x) * 4, (y * this.w + x) * 4 + 4);
  }

  fillRect(x, y, w, h, color) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
  }

  hline(x0, x1, y, color) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, color);
  }

  vline(x, y0, y1, color) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, color);
  }

  /** Plný kruh (střed cx, cy; poloměr r). */
  circle(cx, cy, r, color) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, color);
    }
  }

  /** Nakreslí sprite zapsaný textem: rows = ['..ab..'], palette = { a: '#fff' }. */
  drawRows(rows, palette, dx = 0, dy = 0, flipX = false) {
    const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) throw new Error(`Neznámý znak '${ch}' v paletě spritu`);
        this.set(dx + (flipX ? w - 1 - x : x), dy + y, col);
      }
    });
    return this;
  }

  /** Vloží jiný buffer (průhledné pixely přeskočí). */
  blit(src, dx = 0, dy = 0, flipX = false) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const i = (y * src.w + x) * 4;
      if (src.data[i + 3] === 0) continue;
      this.set(dx + (flipX ? src.w - 1 - x : x), dy + y, [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3]]);
    }
    return this;
  }

  /** Obrys kolem neprůhledných pixelů (4-okolí) – typický 16bit vzhled. */
  outline(color, diagonal = false) {
    const src = new Uint8Array(this.w * this.h);
    for (let i = 0; i < src.length; i++) src[i] = this.data[i * 4 + 3] > 0 ? 1 : 0;
    const at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? src[y * this.w + x] : 0);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (at(x, y)) continue;
      let n = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
      if (!n && diagonal) n = at(x + 1, y + 1) || at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1);
      if (n) this.set(x, y, color);
    }
    return this;
  }

  /** Přebarví všechny pixely jedné barvy na jinou. */
  recolor(from, to) {
    const F = parseColor(from), T = parseColor(to);
    for (let i = 0; i < this.data.length; i += 4) {
      if (this.data[i] === F[0] && this.data[i + 1] === F[1] && this.data[i + 2] === F[2] && this.data[i + 3] > 0) {
        this.data[i] = T[0]; this.data[i + 1] = T[1]; this.data[i + 2] = T[2];
      }
    }
    return this;
  }

  clone() {
    const b = new PixelBuffer(this.w, this.h);
    b.data.set(this.data);
    return b;
  }
}

/** Vytvoří buffer přímo z textového spritu. */
export function fromRows(rows, palette) {
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return new PixelBuffer(w, rows.length).drawRows(rows, palette);
}

/** Deterministický pseudonáhodný generátor (stejná grafika při každém spuštění). */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
