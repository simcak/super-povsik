// Auta čínské konkurence. Skok shora (nebo dotyk s Baterkou) je zničí:
// převrátí se, odletí a spadnou dolů z obrazovky.
import { TILE } from '../config.js';
import { moveAndCollide, groundBelow } from '../engine/physics.js';

// Chování aut (rychlosti v px/s). Nové auto: přidej typ sem a vzhled do src/art/cars.js.
export const CAR_BEHAVIOR = {
  ev: { speed: 28, edgeTurn: true },
  export: { speed: 42, edgeTurn: true },
  cheap: { speed: 34, edgeTurn: true, hop: { every: 1.5, vel: 250 } },
  charger: { speed: 22, edgeTurn: true, charge: { sight: 170, speed: 110, revUp: 0.8 } },
};

const GRAVITY = 1200;
// Vrak: jak vysoko vyskočí, jak rychle odletí do strany a jak se točí.
const WRECK = { popVel: 300, pushVel: 70, tilt: 2.2, maxTilt: 0.7 };

export class Car {
  constructor(kind, x, y, art) {
    this.kind = kind;
    this.b = CAR_BEHAVIOR[kind];
    this.art = art;
    // hitbox je o kousek menší než obrázek (férovější)
    this.w = art.w - 8;
    this.h = art.h - 5;
    this.x = x + TILE / 2 - this.w / 2;
    this.y = y + TILE - this.h;
    this.px = this.x;
    this.py = this.y;
    this.vx = -this.b.speed;
    this.vy = 0;
    this.dir = -1;
    this.active = false;
    this.wrecked = false;
    this.wreckT = 0;
    this.hopT = this.b.hop ? Math.random() * this.b.hop.every : 0;
    this.wheelT = 0;
    this.charging = false;
    this.onGround = false;
  }

  update(world, dt) {
    if (!this.active) {
      // auta se rozjedou až kousek před kamerou
      if (this.x < world.camera.x + world.renderer.viewW + 48) this.active = true;
      else return;
    }
    if (this.wrecked) {
      this.updateWreck(world, dt);
      return;
    }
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
    this.vy = Math.min(this.vy + GRAVITY * dt, 500);
    const info = moveAndCollide(this, world.map, dt);
    this.onGround = info.down;
    if (info.left || info.right) this.turn();
    else if (this.b.edgeTurn && this.onGround) {
      // na hraně se otočí (aby nespadlo do díry)
      const probe = { x: this.x + (this.dir > 0 ? this.w : -2), y: this.y, w: 2, h: this.h };
      if (!groundBelow(probe, world.map)) this.turn();
    }
    this.wheelT += dt * Math.abs(this.vx) / 6;
    if (this.y > world.map.height + 64) this.dead = true;
  }

  /** Vrak letí bez kolizí a padá, dokud nezmizí pod spodním okrajem obrazovky. */
  updateWreck(world, dt) {
    this.wreckT += dt;
    this.vy = Math.min(this.vy + GRAVITY * dt, 600);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (Math.random() < 0.35) world.particles.add({
      x: this.x + this.w / 2 + (Math.random() - 0.5) * 10, y: this.y + this.h / 2,
      vx: (Math.random() - 0.5) * 20, vy: -25, life: 0.45, color: '#6c6672', size: 3, drag: 2,
    });
    if (this.y > world.map.height + 8) this.dead = true;
  }

  turn() {
    this.dir *= -1;
    this.charging = false;
    this.revT = 0;
  }

  /** Zničení: dir = kam auto odletí (-1 doleva, 1 doprava). */
  smash(world, dir) {
    if (this.wrecked) return;
    this.wrecked = true;
    this.wreckT = 0;
    this.charging = false;
    this.revT = 0;
    this.vx = (dir || -this.dir) * WRECK.pushVel;
    this.vy = -WRECK.popVel;
    world.audio.sfx('smash');
    world.camera.shake(3, 0.15);
    world.hitStop(0.06);
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    world.particles.text(world.texts.smashed, cx, this.y - 12, '#ffd547', 1.0);
    world.particles.sparkle(cx, this.y + 4, world.assets.particles.spark, 8);
    world.particles.debris(cx, cy, world.assets.particles.bolt);
  }

  draw(r, alpha, assets) {
    const x = this.px + (this.x - this.px) * alpha;
    const y = this.py + (this.y - this.py) * alpha;
    const set = this.dir < 0 ? this.art.left : this.art.right;
    if (this.wrecked) {
      const img = set.wreck;
      const tilt = Math.min(WRECK.maxTilt, this.wreckT * WRECK.tilt) * Math.sign(this.vx || 1);
      r.image(img, x + this.w / 2 - img.width / 2 - r.camX, y + this.h / 2 - img.height / 2 - r.camY, { rotate: tilt });
      return;
    }
    const img = set.drive[Math.floor(this.wheelT) % 4];
    const dx = x + this.w / 2 - img.width / 2;
    const dy = y + this.h - img.height + 1;
    r.rect(dx + 3 - r.camX, y + this.h - r.camY, img.width - 6, 2, '#000000', 0.22);
    r.sprite(img, dx, dy);
  }
}
