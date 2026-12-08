// Finále levelu. Registr typů: nový typ finále přidej do FINALES (viz levely 2–4).
import { TILE, FINALE, COINS_PER_LEVEL } from '../config.js';
import { TILE_PALLET } from '../levels/legend.js';
import { Menu } from '../engine/menu.js';
import { storage } from '../engine/storage.js';
import { TEXTS } from '../texts.js';

/** Penízek letící po oblouku do davu. */
class FlyingCoin {
  constructor(x0, y0, person, time) {
    this.x0 = x0;
    this.y0 = y0;
    this.person = person;
    this.T = time;
    this.t = 0;
    this.done = false;
  }

  get pos() {
    const k = Math.min(1, this.t / this.T);
    const x1 = this.person.cx - 7, y1 = this.person.headY - 12;
    const arc = -70 - Math.abs(x1 - this.x0) * 0.25;
    return { x: this.x0 + (x1 - this.x0) * k, y: this.y0 + (y1 - this.y0) * k + arc * 4 * k * (1 - k) };
  }
}

/** Rozdávání penízků lidem v davu (level 1). */
class CoinsCrowdFinale {
  constructor(world) {
    this.w = world;
    this.state = 'walk';
    this.t = 0;
    this.flying = [];
    this.thrown = 0;
    this.toThrow = world.coinsCollected;
    this.nextThrow = 0;
    this.saved = false;
    this.chimneyBlue = 0; // komín v pozadí: 0 zelený … 1 modrý (rozsvítí se při rozhazování)
    this.menu = new Menu([
      { id: 'again', label: TEXTS.again },
      { id: 'next', label: TEXTS.next },
    ], { w: 84 });
    this.menu.sel = 1;
    // pódium = palety (S) v mapě
    const p = world.parsed;
    let minX = Infinity, maxX = -Infinity, top = Infinity;
    p.grid.forEach((t, idx) => {
      if (t !== TILE_PALLET) return;
      const tx = idx % p.cols, ty = Math.floor(idx / p.cols);
      minX = Math.min(minX, tx * TILE);
      maxX = Math.max(maxX, (tx + 1) * TILE);
      top = Math.min(top, ty * TILE);
    });
    this.stageX = Number.isFinite(minX) ? (minX + maxX) / 2 : world.hero.cx + 60;
    this.stageTop = Number.isFinite(top) ? top : world.hero.bottom;
    const people = world.people;
    this.crowdX = people.length ? people.reduce((s, q) => s + q.cx, 0) / people.length : this.stageX + 100;
    // pořadí, ve kterém lidé dostávají penízky (střídavě, ať to vypadá živě)
    this.order = people.map((_, i) => i).sort((a, b) => ((a * 7) % 5) - ((b * 7) % 5));
    const hero = world.hero;
    hero.control = false;
    hero.battery = 0;
    hero.solidarity = 0;
    world.input.controlsEnabled = false;
    for (const q of people) q.mood = 'cheer';
    world.audio.sfx('cheer');
  }

  cameraTarget() {
    return this.state === 'walk' ? Math.max(this.w.hero.cx, (this.stageX + this.crowdX) / 2 - 40) : (this.stageX + this.crowdX) / 2;
  }

  update(dt) {
    const w = this.w, hero = w.hero;
    this.t += dt;
    if (this.state === 'throw' || this.state === 'celebrate') this.chimneyBlue = Math.min(1, this.chimneyBlue + dt * 2.5);
    if (this.state === 'walk') {
      const dx = this.stageX - hero.cx;
      const onStage = hero.onGround && hero.bottom <= this.stageTop + 1;
      if (Math.abs(dx) < 3 && onStage) {
        hero.autoDir = 0;
        hero.vx = 0;
        hero.facing = 1;
        this.go('speech');
      } else {
        hero.autoDir = Math.sign(dx) || 1;
        // před pódiem vyskočit
        const blocked = hero.onGround && !onStage && Math.abs(dx) < 34;
        if (blocked) { hero.autoJump = true; hero.autoJumpHeld = true; }
        if (this.t > 7) { hero.x = this.stageX - hero.w / 2; hero.y = this.stageTop - hero.h; }
      }
    } else if (this.state === 'speech') {
      hero.pose = 'idle';
      if (this.t > 2.2 || (this.t > 0.6 && w.input.confirmed())) this.go(this.toThrow > 0 ? 'throw' : 'celebrate');
    } else if (this.state === 'throw') {
      hero.pose = 'throw';
      this.nextThrow -= dt;
      if (this.thrown < this.toThrow && this.nextThrow <= 0 && w.people.length) {
        const k = this.thrown / Math.max(1, this.toThrow - 1);
        this.nextThrow = FINALE.firstInterval + (FINALE.lastInterval - FINALE.firstInterval) * Math.min(1, k * 1.4);
        const person = w.people[this.order[this.thrown % this.order.length]];
        this.flying.push(new FlyingCoin(hero.x + 16, hero.y + 6, person, FINALE.flightTime));
        this.thrown++;
        w.coinsCollected--;
        hero.animT = 0;
        w.audio.sfx('throw');
      }
      for (const f of this.flying) {
        f.t += dt;
        if (!f.done && f.t >= f.T) {
          f.done = true;
          f.person.catchCoin(w);
          w.audio.sfx('catch');
        }
      }
      this.flying = this.flying.filter((f) => !f.done);
      if (this.thrown >= this.toThrow && !this.flying.length) this.go('celebrate');
    } else if (this.state === 'celebrate') {
      hero.pose = 'cheer';
      if (!this.saved) {
        this.saved = true;
        storage.saveLevelResult(w.level.id, this.toThrow, w.time);
        w.audio.playSong('fanfare', true);
        w.particles.confetti(this.cameraTarget(), w.camera.y + 10, 70, w.renderer.viewW);
        w.audio.sfx('cheer');
      }
      if (this.t > 0.6 && this.t < 3 && Math.random() < 0.08) {
        w.particles.confetti(this.cameraTarget() + (Math.random() - 0.5) * 200, w.camera.y, 12, 60);
      }
      if (this.t > 1.4) {
        this.menu.layout(w.input, w.renderer.viewW / 2, 94, 'fin');
        const choice = this.menu.update(w.input, w.audio, dt);
        if (choice === 'again') w.game.restartLevel(w.level);
        else if (choice === 'next') w.game.goTimeline();
      }
    }
  }

  go(state) {
    this.state = state;
    this.t = 0;
  }

  drawWorld(r) {
    const coin = this.w.assets.coin;
    for (const f of this.flying) {
      const p = f.pos;
      r.sprite(coin[Math.floor(f.t * 20) % coin.length], p.x, p.y);
    }
    // transparent nad pódiem
    const banner = this.w.assets.stageBanner;
    r.sprite(banner, this.stageX - banner.width / 2, this.stageTop - 70);
  }

  drawUi(r) {
    const W = r.viewW;
    if (this.state === 'speech') this.drawSpeech(r);
    if (this.state === 'celebrate') {
      const k = Math.min(1, this.t / 0.5);
      const y = Math.round(-40 + k * 70);
      r.rect(0, y - 8, W, 96, '#0e0a14', 0.55 * k);
      r.text(TEXTS.thanks, W / 2, y, '#ffd547', { align: 'center', scale: 2 });
      const all = this.toThrow >= COINS_PER_LEVEL;
      if (this.t > 0.7) {
        const m = Math.floor(this.w.time / 60), s = String(Math.floor(this.w.time % 60)).padStart(2, '0');
        r.text(`${this.toThrow}/${COINS_PER_LEVEL} · ${all ? TEXTS.allCoins : TEXTS.notAllCoins}`, W / 2, y + 26, all ? '#7dff9a' : '#ffffff', { align: 'center' });
        r.text(`ČAS ${m}:${s}`, W / 2, y + 42, '#cfc6b6', { align: 'center' });
      }
      if (this.t > 1.4) this.menu.draw(r);
    }
  }

  drawSpeech(r) {
    const a = this.w.assets;
    const k = Math.min(1, this.t / 0.25);
    const W = r.viewW;
    const boxW = Math.min(W - 20, 300), boxH = 84;
    const x = Math.round((W - boxW) / 2), y = Math.round(30 - (1 - k) * 30);
    r.rect(x + 2, y + 3, boxW, boxH, '#000000', 0.4 * k);
    r.rect(x, y, boxW, boxH, '#ffd547', k);
    r.rect(x + 2, y + 2, boxW - 4, boxH - 4, '#1c1630', k);
    r.image(a.portrait, x + 6, y + 5, { alpha: k });
    const txt = this.w.level.speech || '';
    const shown = txt.slice(0, Math.floor(this.t * 28));
    r.text('JAROSLAV POVŠÍK', x + 78, y + 14, '#ffd547', { alpha: k });
    r.text(shown.toUpperCase(), x + 78, y + 36, '#ffffff', { alpha: k });
  }
}

/** Připravené typy finále pro další levely (zatím jen jednoduchá náhrada). */
class PlaceholderFinale extends CoinsCrowdFinale {}

export const FINALES = {
  'coins-crowd': CoinsCrowdFinale,
  'microwave-queue': PlaceholderFinale, // TODO level 2: fronta na mikrovlnky
  certificate: PlaceholderFinale, // TODO level 4: osvědčení vedoucího + titulky
};
