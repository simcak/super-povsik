// Lidé, kteří čekají v cíli, a kolegové, kteří běží s Povšíkem (Solidarita).
import { TILE, POWERUPS } from '../config.js';
import { PERSON_W, PERSON_H } from '../art/people.js';

export class Person {
  constructor(x, y, variant) {
    this.x = x;
    this.y = y + TILE - PERSON_H;
    this.variant = variant;
    this.t = Math.random() * 3;
    this.mood = 'idle'; // idle | wave | cheer
    this.jumpT = 0;
    this.caught = 0;
  }

  get cx() { return this.x + PERSON_W / 2; }
  get headY() { return this.y + 4; }

  update(world, dt) {
    this.t += dt;
    if (this.jumpT > 0) this.jumpT -= dt;
    if (this.mood === 'idle' && Math.abs(world.hero.cx - this.cx) < 220) this.mood = 'wave';
  }

  catchCoin(world) {
    this.caught++;
    this.jumpT = 0.35;
    world.particles.add({
      x: this.cx, y: this.y - 2, vx: (Math.random() - 0.5) * 20, vy: -40, life: 0.8, img: world.assets.particles.heart,
    });
  }

  draw(r, alpha, assets) {
    const set = assets.people[this.variant % assets.people.length];
    let img;
    if (this.jumpT > 0) img = set.cheer2;
    else if (this.mood === 'cheer') img = Math.floor(this.t * 4) % 2 ? set.cheer : set.idle2;
    else if (this.mood === 'wave') img = Math.floor(this.t * 3) % 2 ? set.wave : set.idle;
    else img = Math.floor(this.t * 1.5) % 2 ? set.idle2 : set.idle;
    const lift = this.jumpT > 0 ? Math.sin((this.jumpT / 0.35) * Math.PI) * 6 : 0;
    r.rect(this.x + 2 - r.camX, this.y + PERSON_H - 1 - r.camY, PERSON_W - 4, 2, '#000000', 0.2);
    r.sprite(img, this.x, this.y - lift);
  }
}

/** Kolega během Solidarity (v modré bundě) – běží vedle Povšíka a pak odběhne. */
export class Helper {
  constructor(world, variant, offset) {
    this.variant = variant;
    this.offset = offset;
    const h = world.hero;
    this.x = h.x + offset * 40;
    this.y = h.bottom - PERSON_H;
    this.px = this.x;
    this.py = this.y;
    this.t = 0;
    this.gone = false;
    this.alpha = 0;
  }

  update(world, dt) {
    const h = world.hero;
    this.t += dt;
    const leaving = h.solidarity <= 0;
    const targetX = h.cx - PERSON_W / 2 + this.offset * 22 * -h.facing - h.facing * 6;
    this.x += (targetX - this.x) * Math.min(1, dt * 6);
    this.y += (h.bottom - PERSON_H - this.y) * Math.min(1, dt * 8);
    this.alpha = leaving ? Math.max(0, this.alpha - dt * 2) : Math.min(0.9, this.alpha + dt * 3);
    if (leaving && this.alpha <= 0) this.gone = true;
    this.moving = Math.abs(h.vx) > 10;
    this.facing = h.facing;
  }

  draw(r, alpha, assets) {
    const set = assets.helpers[this.variant % assets.helpers.length];
    const img = this.moving ? (Math.floor(this.t * 10) % 2 ? set.run0 : set.run1) : set.cheer;
    const x = this.px + (this.x - this.px) * alpha;
    const y = this.py + (this.y - this.py) * alpha;
    r.sprite(img, x, y, false, this.alpha);
  }
}

export const HELPER_COUNT = 2;
export { POWERUPS };
