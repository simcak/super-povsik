// Cizí auta. Povšík je nezničí – skokem shora je „zaparkuje“ a pak slouží jako plošina.
import { TILE } from '../config.js';
import { moveAndCollide, groundBelow } from '../engine/physics.js';

// Chování aut (rychlosti v px/s). Nové auto: přidej typ sem a vzhled do src/art/cars.js.
export const CAR_BEHAVIOR = {
  kija: { speed: 28, edgeTurn: true },
  tjota: { speed: 42, edgeTurn: true },
  opl: { speed: 34, edgeTurn: true, hop: { every: 1.5, vel: 250 } },
  bivajdi: { speed: 22, edgeTurn: true, charge: { sight: 170, speed: 110, revUp: 0.8 } },
};

const GRAVITY = 1200;

export class Car {
  constructor(kind, x, y, art) {
    this.kind = kind;
    this.b = CAR_BEHAVIOR[kind];
    this.art = art;
    // hitbox je o kousek menší než obrázek (férovější)
    this.w = art.w - 8;
    this.h = 21;
    this.x = x + TILE / 2 - this.w / 2;
    this.y = y + TILE - this.h;
    this.px = this.x;
    this.py = this.y;
    this.vx = -this.b.speed;
    this.vy = 0;
    this.dir = -1;
    this.active = false;
    this.parked = false;
    this.parkT = 0;
    this.hopT = this.b.hop ? Math.random() * this.b.hop.every : 0;
    this.wheelT = 0;
    this.charging = false;
    this.onGround = false;
  }

  /** Plošina pro hráče, když je zaparkované. */
  get platform() {
    return this.parked ? { x: this.x - 2, y: this.y, w: this.w + 4, h: this.h, dx: 0 } : null;
  }

  update(world, dt) {
    if (!this.active) {
      // auta se rozjedou až kousek před kamerou
      if (this.x < world.camera.x + world.renderer.viewW + 48) this.active = true;
      else return;
    }
    if (this.parked) {
      this.parkT += dt;
      this.vx = 0;
    } else {
      const hero = world.hero;
      let speed = this.b.speed;
      if (this.b.charge) {
        const dx = hero.cx - (this.x + this.w / 2);
        const sameLevel = Math.abs(hero.bottom - (this.y + this.h)) < 40;
        if (!this.charging && !this.revT && sameLevel && Math.abs(dx) < this.b.charge.sight && Math.sign(dx) === this.dir) {
          // nejdřív „vytočí motor“ (varování), pak vyrazí
          this.revT = this.b.charge.revUp;
          world.particles.text('BZZZ', this.x + this.w / 2, this.y - 10, '#aef4ff', 0.9);
        }
        if (this.revT > 0) {
          this.revT -= dt;
          speed = 0;
          this.wheelT += dt * 30;
          if (Math.random() < 0.5) world.particles.add({
            x: this.x + Math.random() * this.w, y: this.y + this.h - 2,
            vx: -this.dir * 40, vy: -20 - Math.random() * 20, life: 0.25, img: world.assets.particles.bolt,
          });
          if (this.revT <= 0) { this.revT = 0; this.charging = true; }
        }
        if (this.charging) {
          speed = this.b.charge.speed;
          if (Math.random() < 0.4) world.particles.add({
            x: this.x + (this.dir < 0 ? this.w : 0), y: this.y + 6 + Math.random() * 8,
            vx: -this.dir * 30, vy: (Math.random() - 0.5) * 30, life: 0.3, img: world.assets.particles.bolt,
          });
        }
      }
      if (this.b.hop && this.onGround) {
        this.hopT -= dt;
        if (this.hopT <= 0) {
          this.hopT = this.b.hop.every;
          this.vy = -this.b.hop.vel;
        }
      }
      this.vx = this.dir * speed;
    }
    this.vy = Math.min(this.vy + GRAVITY * dt, 500);
    const info = moveAndCollide(this, world.map, dt, { platforms: world.carPlatforms(this) });
    this.onGround = info.down;
    if (!this.parked) {
      if (info.left || info.right) this.turn();
      else if (this.b.edgeTurn && this.onGround) {
        // na hraně se otočí (aby nespadlo do díry)
        const probe = { x: this.x + (this.dir > 0 ? this.w : -2), y: this.y, w: 2, h: this.h };
        if (!groundBelow(probe, world.map) && !world.platformBelow(probe)) this.turn();
      }
    }
    this.wheelT += dt * Math.abs(this.vx) / 6;
    if (this.y > world.map.height + 64) this.dead = true;
  }

  turn() {
    this.dir *= -1;
    this.charging = false;
    this.revT = 0;
  }

  park(world) {
    if (this.parked) return;
    this.parked = true;
    this.parkT = 0;
    this.vx = 0;
    world.audio.sfx('stomp');
    world.camera.shake(2, 0.12);
    world.hitStop(0.05);
    world.particles.text(world.texts.parked, this.x + this.w / 2, this.y - 12, '#ffffff', 1.1);
    world.particles.sparkle(this.x + this.w / 2, this.y + 4, world.assets.particles.spark, 8);
  }

  draw(r, alpha, assets) {
    const x = this.px + (this.x - this.px) * alpha;
    const y = this.py + (this.y - this.py) * alpha;
    const set = this.dir < 0 ? this.art.left : this.art.right;
    const img = this.parked
      ? set.parked[Math.floor(this.parkT * 3) % 2]
      : set.drive[Math.floor(this.wheelT) % 4];
    const dx = x + this.w / 2 - img.width / 2;
    const dy = y + this.h - img.height + 1;
    r.rect(dx + 3 - r.camX, y + this.h - r.camY, img.width - 6, 2, '#000000', 0.22);
    r.sprite(img, dx, dy);
    if (this.parked) {
      const sign = assets.parking;
      const bob = Math.sin(this.parkT * 4) * 1.5;
      const rise = Math.min(1, this.parkT * 5);
      r.sprite(sign, x + this.w / 2 - sign.width / 2, dy - 10 - rise * 4 + bob, false, rise);
    }
  }
}
