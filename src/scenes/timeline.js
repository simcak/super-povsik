// Cesta časem: výběr levelu. Nahoře tachometr, který se protočí na rok vybrané éry.
import { storage } from '../engine/storage.js';
import { COINS_PER_LEVEL } from '../config.js';
import { TEXTS } from '../texts.js';

/** Počítadlo kilometrů (tachometr) s rolujícími číslicemi. */
export class Odometer {
  constructor(value) {
    this.digits = String(value).padStart(4, ' ').split('');
    this.pos = this.digits.map((d) => this.code(d));
    this.target = [...this.pos];
  }

  code(d) {
    return d === 'X' ? 10 : d === ' ' ? 11 : Number(d);
  }

  set(value) {
    this.digits = String(value).padStart(4, ' ').split('');
    this.target = this.digits.map((d) => this.code(d));
  }

  update(dt) {
    this.pos = this.pos.map((p, i) => p + (this.target[i] - p) * Math.min(1, dt * 7));
  }

  draw(r, cx, y) {
    const cw = 14, ch = 20;
    const x0 = Math.round(cx - (cw + 2) * 2);
    r.rect(x0 - 4, y - 4, (cw + 2) * 4 + 6, ch + 8, '#c8ced6');
    r.rect(x0 - 2, y - 2, (cw + 2) * 4 + 2, ch + 4, '#14101c');
    const glyph = (n) => (n === 10 ? 'X' : n === 11 ? ' ' : String(n));
    this.pos.forEach((p, i) => {
      const x = x0 + i * (cw + 2);
      r.rect(x, y, cw, ch, i % 2 ? '#2a2238' : '#241d30');
      const base = Math.floor(p), frac = p - base;
      const { ctx } = r;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.snap(x), r.snap(y), cw, ch);
      ctx.clip();
      r.text(glyph(((base % 12) + 12) % 12), x + cw / 2, y + 1 - frac * ch, '#ffffff', { align: 'center', outline: null });
      r.text(glyph((((base + 1) % 12) + 12) % 12), x + cw / 2, y + 1 + (1 - frac) * ch, '#ffffff', { align: 'center', outline: null });
      ctx.restore();
    });
    r.rect(x0 - 2, y + ch / 2, (cw + 2) * 4 + 2, 1, '#00000055');
  }
}

export class TimelineScene {
  constructor(game, selected = 0) {
    this.game = game;
    this.levels = game.levels;
    this.sel = selected;
    this.t = 0;
    this.odo = new Odometer(this.levels[this.sel].year);
    this.shake = 0;
    game.input.controlsEnabled = false;
    game.audio.playSong('title');
  }

  cardRects() {
    const r = this.game.renderer;
    const n = this.levels.length, gap = 8;
    const w = Math.min(104, Math.floor((r.viewW - 24 - gap * (n - 1)) / n)), h = 130;
    const x0 = Math.round(r.viewW / 2 - (n * w + (n - 1) * gap) / 2);
    return this.levels.map((lvl, i) => ({ id: `lvl:${i}`, x: x0 + i * (w + gap), y: 78, w, h }));
  }

  update(dt) {
    this.t += dt;
    const input = this.game.input;
    const rects = this.cardRects();
    input.uiZones = rects.map(({ id, x, y, w, h }) => ({ id, x, y, w, h }));
    if (input.pressed('mute')) this.game.toggleMute();
    let choose = false;
    const prev = this.sel;
    if (input.pressed('left')) this.sel = Math.max(0, this.sel - 1);
    if (input.pressed('right')) this.sel = Math.min(this.levels.length - 1, this.sel + 1);
    rects.forEach((rc, i) => {
      if (input.tapped(rc.id)) {
        if (this.sel === i) choose = true;
        this.sel = i;
      }
    });
    if (prev !== this.sel) {
      this.game.audio.sfx('tick');
      this.odo.set(this.levels[this.sel].year);
    }
    if (input.pressedNow.action) choose = true;
    if (input.pressed('back')) this.game.goTitle();
    if (choose) {
      const lvl = this.levels[this.sel];
      if (lvl.ready) {
        this.game.audio.sfx('click');
        this.game.startLevel(lvl);
      } else {
        this.game.audio.sfx('bump');
        this.shake = 0.3;
      }
    }
    if (this.shake > 0) this.shake -= dt;
    this.odo.update(dt);
  }

  render() {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    const a = this.game.assets;
    // pozadí: večerní obloha → pruhy silnice
    r.rect(0, 0, W, H, '#1c1630');
    for (let i = 0; i < 12; i++) r.rect(0, i * 12, W, 12, i % 2 ? '#211a38' : '#1e1834');
    r.rect(0, 222, W, 48, '#2a2a30');
    for (let x = -((this.t * 60) % 40); x < W; x += 40) r.rect(x, 244, 22, 3, '#f4f4ee');
    r.text(TEXTS.timelineTitle, W / 2, 10, '#ffd547', { align: 'center', scale: 2 });
    this.odo.draw(r, W / 2, 42);

    this.cardRects().forEach((rc, i) => {
      const lvl = this.levels[i];
      const active = i === this.sel;
      const jitter = active && this.shake > 0 ? Math.round(Math.sin(this.shake * 60) * 2) : 0;
      const lift = active ? -4 : 0;
      const x = rc.x + jitter, y = rc.y + lift;
      r.rect(x + 2, y + 3, rc.w, rc.h, '#000000', 0.4);
      r.rect(x, y, rc.w, rc.h, active ? '#ffd547' : '#4b3f62');
      r.rect(x + 2, y + 2, rc.w - 4, rc.h - 4, lvl.ready ? '#2f5fb0' : '#2a2238');
      r.text(lvl.year, x + rc.w / 2, y + 6, '#ffffff', { align: 'center', scale: 2 });
      // postavička / silueta
      const hero = a.hero[2026].idle[Math.floor(this.t * 2.2) % 4];
      const hx = x + rc.w / 2 - hero.width / 2, hy = y + 36;
      if (lvl.ready) r.image(hero, hx, hy);
      else {
        r.image(hero, hx, hy, { alpha: 0.18 });
        r.text('?', x + rc.w / 2, hy + 10, '#ffffff', { align: 'center', scale: 2 });
      }
      const place = lvl.place.toUpperCase();
      const words = place.length > 15 ? place.replace(' ', '\n') : place;
      r.text(words, x + rc.w / 2, y + 80, '#ffffff', { align: 'center' });
      const res = storage.levelResult(lvl.id);
      if (!lvl.ready) r.text(TEXTS.comingSoon, x + rc.w / 2, y + rc.h - 18, '#ff9a8a', { align: 'center', font: undefined });
      else if (res) r.text(`${res.bestCoins}/${COINS_PER_LEVEL}`, x + rc.w / 2, y + rc.h - 18, '#7dff9a', { align: 'center' });
      else r.text(TEXTS.play, x + rc.w / 2, y + rc.h - 18, '#ffd547', { align: 'center' });
    });
    // šipka „zpátečka“: cesta vede do minulosti
    r.text('2026 → MINULOST', W / 2, 228, '#cfc6b6', { align: 'center' });
    const hint = this.game.input.touchMode ? TEXTS.timelineHintTouch : TEXTS.timelineHint;
    r.text(hint, W / 2, H - 16, '#ffffff', { align: 'center', alpha: 0.8 });
  }
}
