// Penízky a vylepšení.
import { TILE, POWERUPS } from '../config.js';
import { overlaps } from '../engine/physics.js';

export class Coin {
  constructor(x, y) {
    this.x = x + 2;
    this.y = y + 2;
    this.w = 12;
    this.h = 12;
    this.px = this.x;
    this.py = this.y;
    this.phase = Math.random() * 10;
    this.taken = false;
  }

  update(world, dt) {
    this.phase += dt * 9;
    const hero = world.hero;
    // Solidarita: kolegové přitahují penízky
    if (hero.solidarity > 0) {
      const dx = hero.cx - (this.x + 6), dy = hero.y + 12 - (this.y + 6);
      const d = Math.hypot(dx, dy);
      if (d < POWERUPS.solidarity.magnetRadius) {
        const sp = 260 * dt;
        this.x += (dx / d) * Math.min(sp, d);
        this.y += (dy / d) * Math.min(sp, d);
      }
    }
    if (overlaps(this, hero)) {
      this.taken = true;
      world.collectCoin(this.x + 6, this.y + 6);
    }
  }

  draw(r, alpha, assets) {
    const frames = assets.coin;
    const x = this.px + (this.x - this.px) * alpha;
    const y = this.py + (this.y - this.py) * alpha;
    const bob = Math.sin(this.phase * 0.35) * 1;
    r.sprite(frames[Math.floor(this.phase) % frames.length], x - 1, y - 1 + bob);
  }
}

/** Penízek vyskočí z bedny a sám se připíše. */
export class CoinPop {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.vy = -300;
    this.t = 0;
    this.taken = false;
  }

  update(world, dt) {
    this.t += dt;
    this.vy += 1100 * dt;
    this.y += this.vy * dt;
    if (this.t > 0.42) {
      this.taken = true;
      world.collectCoin(this.x + 7, this.y + 7, true);
    }
  }

  draw(r, alpha, assets) {
    const y = this.py + (this.y - this.py) * alpha;
    r.sprite(assets.coin[Math.floor(this.t * 24) % assets.coin.length], this.x, y);
  }
}

/** Vylepšení: vysune se z bedny a pak se vznáší, dokud ho Povšík nesebere. */
export class Powerup {
  constructor(kind, tx, ty) {
    this.kind = kind;
    this.w = 14;
    this.h = 14;
    this.x = tx * TILE + 1;
    this.baseY = ty * TILE - this.h - 2;
    this.y = ty * TILE + 1;
    this.px = this.x;
    this.py = this.y;
    this.t = 0;
    this.taken = false;
  }

  update(world, dt) {
    this.t += dt;
    if (this.t < 0.45) {
      this.y = this.baseY + (1 - this.t / 0.45) * (this.h + 3);
      return;
    }
    this.y = this.baseY + Math.sin((this.t - 0.45) * 3) * 2;
    if (overlaps(this, world.hero)) {
      this.taken = true;
      world.hero.givePowerup(world, this.kind);
      world.particles.sparkle(this.x + 7, this.y + 7, world.assets.particles.spark, 10);
    }
  }

  draw(r, alpha, assets) {
    const y = this.py + (this.y - this.py) * alpha;
    const img = assets.powerups[this.kind];
    // jemná záře
    const glow = 0.25 + Math.sin(this.t * 5) * 0.1;
    r.rect(this.x - 2 - r.camX, y - 2 - r.camY, img.width + 4, img.height + 4, '#ffffff', this.t > 0.45 ? glow * 0.4 : 0);
    r.sprite(img, this.x, y);
  }
}
