// Vykreslování na canvas. Kreslí se v herních pixelech, škáluje se na displej
// bez vyhlazování a pozice se zaokrouhlují na fyzické pixely, takže pohyb je plynulý
// a pixely zůstávají ostré.
import { VIEW_H, VIEW_W_MIN, VIEW_W_MAX, DPR_MAX } from '../config.js';
import { PixelBuffer } from './pixels.js';
import { drawText, textWidth, textHeight, FONT } from './font.js';

/** PixelBuffer → canvas (jednou při startu). */
export function toCanvas(buf) {
  const c = document.createElement('canvas');
  c.width = buf.w;
  c.height = buf.h;
  c.getContext('2d').putImageData(new ImageData(buf.data, buf.w, buf.h), 0, 0);
  return c;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.camX = 0;
    this.camY = 0;
    this.textCache = new Map();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
    const cw = Math.round(window.innerWidth * dpr);
    const ch = Math.round(window.innerHeight * dpr);
    this.canvas.width = cw;
    this.canvas.height = ch;
    let scale = ch / VIEW_H;
    let viewW = cw / scale;
    if (viewW > VIEW_W_MAX) viewW = VIEW_W_MAX;
    if (viewW < VIEW_W_MIN) {
      scale = cw / VIEW_W_MIN;
      viewW = VIEW_W_MIN;
    }
    this.dpr = dpr;
    this.scale = scale;
    this.viewW = Math.floor(viewW);
    this.viewH = VIEW_H;
    this.offX = Math.round((cw - this.viewW * scale) / 2);
    this.offY = Math.round((ch - VIEW_H * scale) / 2);
    this.portrait = window.innerHeight > window.innerWidth * 1.05;
  }

  /** Souřadnice z události (CSS px) → herní pixely. */
  toGame(clientX, clientY) {
    return {
      x: (clientX * this.dpr - this.offX) / this.scale,
      y: (clientY * this.dpr - this.offY) / this.scale,
    };
  }

  begin() {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0b10';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.offX, this.offY);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.viewW, this.viewH);
    ctx.clip();
  }

  end() {
    this.ctx.restore();
  }

  snap(v) {
    return Math.round(v * this.scale) / this.scale;
  }

  // ── Kreslení ve světě (posunuté o kameru) ────────────────────────────────
  sprite(img, x, y, flip = false, alpha = 1) {
    this.image(img, x - this.camX, y - this.camY, { flip, alpha });
  }

  // ── Kreslení na obrazovku ────────────────────────────────────────────────
  image(img, x, y, { flip = false, alpha = 1, scale = 1, rotate = 0 } = {}) {
    const w = img.width * scale, h = img.height * scale;
    const sx = this.snap(x), sy = this.snap(y);
    if (sx > this.viewW || sy > this.viewH || sx + w < 0 || sy + h < 0) return;
    const { ctx } = this;
    if (alpha !== 1) ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (flip || rotate) {
      ctx.save();
      ctx.translate(sx + w / 2, sy + h / 2);
      if (rotate) ctx.rotate(rotate);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, sx, sy, w, h);
    }
    if (alpha !== 1) ctx.globalAlpha = 1;
  }

  /** Velká vrstva (pozadí, dlaždice) posunutá o ox – kreslí se jen viditelná část. */
  layer(img, ox, y = 0) {
    const { ctx } = this;
    if (ox < 0) {
      ctx.drawImage(img, this.snap(-ox), this.snap(y));
      return;
    }
    const sx = Math.floor(ox);
    const sw = Math.min(img.width - sx, this.viewW + 2);
    if (sw <= 0) return;
    ctx.drawImage(img, sx, 0, sw, img.height, this.snap(sx - ox), this.snap(y), sw, img.height);
  }

  /**
   * Obrázek jen tam, kde je vrstva `cover` průhledná – tedy „za“ ní, i když se kreslí až po ní.
   * (coverX, coverY) = kde na obrazovce leží levý horní roh vrstvy. Používá se pro světla v pozadí,
   * která nemá zabarvit západ slunce.
   */
  imageBehind(img, x, y, cover, coverX, coverY, alpha = 1) {
    const sx = Math.round(x), sy = Math.round(y);
    if (alpha <= 0 || sx > this.viewW || sy > this.viewH || sx + img.width < 0 || sy + img.height < 0) return;
    if (!this.scratch) this.scratch = document.createElement('canvas');
    const c = this.scratch;
    if (c.width < img.width || c.height < img.height) {
      c.width = Math.max(c.width, img.width);
      c.height = Math.max(c.height, img.height);
    }
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(cover, Math.round(coverX) - sx, Math.round(coverY) - sy);
    g.globalCompositeOperation = 'source-over';
    const { ctx } = this;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(c, 0, 0, img.width, img.height, this.snap(x), this.snap(y), img.width, img.height);
    ctx.globalAlpha = 1;
  }

  /** Opakující se vrstva (kopce). */
  tiled(img, ox, y = 0) {
    const w = img.width;
    let x = -(((ox % w) + w) % w);
    while (x < this.viewW) {
      this.ctx.drawImage(img, this.snap(x), this.snap(y));
      x += w;
    }
  }

  rect(x, y, w, h, color, alpha = 1) {
    const { ctx } = this;
    if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(this.snap(x), this.snap(y), w, h);
    if (alpha !== 1) ctx.globalAlpha = 1;
  }

  /** Text (vlastní pixelové písmo) – výsledky se ukládají do mezipaměti. */
  textCanvas(str, color = '#fff', { outline = '#1a1220', shadow = true, font = FONT } = {}) {
    const key = `${str}|${color}|${outline}|${shadow}|${font.height}`;
    let c = this.textCache.get(key);
    if (c) return c;
    const pad = outline ? 2 : 0;
    const buf = new PixelBuffer(textWidth(str, font) + pad * 2 + 1, textHeight(str, font) + pad * 2 + 1);
    if (shadow && outline) drawText(buf, str, pad + 1, pad + 1, outline, font, 'center');
    drawText(buf, str, pad, pad, color, font, 'center');
    if (outline) buf.outline(outline);
    c = toCanvas(buf);
    if (this.textCache.size > 400) this.textCache.clear();
    this.textCache.set(key, c);
    return c;
  }

  text(str, x, y, color = '#fff', opts = {}) {
    const c = this.textCanvas(str, color, opts);
    const scale = opts.scale || 1;
    let dx = x;
    if (opts.align === 'center') dx = x - (c.width * scale) / 2;
    else if (opts.align === 'right') dx = x - c.width * scale;
    this.image(c, Math.round(dx), Math.round(y), { scale, alpha: opts.alpha ?? 1 });
    return c.width * scale;
  }
}
