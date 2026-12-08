// Povšík – ovládání, fyzika, vylepšení a animace.
import { PHYS, POWERUPS, MAX_HEARTS, INVULNERABLE_TIME, TILE } from '../config.js';
import { moveAndCollide } from '../engine/physics.js';
import { TILE_TIRES, TILE_CONVEYOR_R, TILE_CONVEYOR_L } from '../levels/legend.js';
import { HERO_W, HERO_H } from '../art/hero.js';

const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
const CONVEYOR_SPEED = 55;

export class Hero {
  constructor(x, y, era = 2026) {
    this.w = 12;
    this.h = 30;
    this.x = x + (TILE - this.w) / 2;
    this.y = y + TILE - this.h;
    this.px = this.x;
    this.py = this.y;
    this.vx = 0;
    this.vy = 0;
    this.era = era;
    this.facing = 1;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.airJumps = PHYS.airJumps; // zbývající skoky ve vzduchu (dvojskok)
    this.doubleJumpT = 0; // jak dlouho ještě ukazovat pózu dvojskoku
    this.hearts = MAX_HEARTS;
    this.invuln = 0;
    this.hurtT = 0;
    this.landT = 0;
    this.battery = 0;
    this.contract = false;
    this.solidarity = 0;
    this.platform = null;
    this.control = true; // ve finále řídí hru skript
    this.autoDir = 0;
    this.anim = 'idle';
    this.animT = 0;
    this.pose = null; // vynucená animace (finále)
    this.runDust = 0;
  }

  get cx() { return this.x + this.w / 2; }
  get bottom() { return this.y + this.h; }

  update(world, dt) {
    const input = world.input;
    // ── vodorovný pohyb ──
    let dir = 0;
    if (this.control) dir = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    else dir = this.autoDir;
    if (this.hurtT > 0) dir = 0;
    const max = this.battery > 0 ? PHYS.boostSpeed : PHYS.runSpeed;
    let a;
    if (dir !== 0) {
      const turning = this.vx !== 0 && Math.sign(this.vx) !== dir;
      a = turning ? PHYS.turnAccel : this.onGround ? PHYS.accel : PHYS.airAccel;
      this.facing = dir;
    } else {
      a = this.onGround ? PHYS.decel : PHYS.airAccel * 0.4;
    }
    if (this.hurtT <= 0) this.vx = approach(this.vx, dir * max, a * dt);

    // ── skok (s rezervou: coyote time a jump buffer) ──
    const jumpPressed = this.control && input.pressed('jump');
    const jumpHeld = this.control ? input.down('jump') : this.autoJumpHeld;
    this.jumpBuffer = jumpPressed || this.autoJump ? PHYS.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.autoJump = false;
    this.coyote = this.onGround ? PHYS.coyoteTime : Math.max(0, this.coyote - dt);
    if (this.onGround) this.airJumps = PHYS.airJumps;
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -PHYS.jumpVel;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.jumping = true;
      this.onGround = false;
      this.platform = null;
      world.audio.sfx('jump');
      world.particles.dust(this.cx, this.bottom, 3);
    } else if (jumpPressed && this.airJumps > 0 && this.hurtT <= 0) {
      // dvojskok: ještě jednou se odrazit ve vzduchu
      this.airJumps--;
      this.vy = -PHYS.doubleJumpVel;
      this.jumpBuffer = 0;
      this.jumping = true;
      this.doubleJumpT = 0.28;
      world.audio.sfx('jump2');
      world.particles.puff(this.cx, this.bottom);
    }
    if (this.jumping && !jumpHeld && this.vy < 0) {
      this.vy *= PHYS.jumpCut;
      this.jumping = false;
    }

    // ── gravitace ──
    let g = PHYS.gravity;
    if (this.vy > 0) g *= PHYS.fallGravityMul;
    else if (Math.abs(this.vy) < PHYS.apexSpeed && jumpHeld) g *= PHYS.apexGravityMul;
    this.vy = Math.min(this.vy + g * dt, PHYS.maxFall);

    // ── nese mě plošina / pás ──
    if (this.platform && this.onGround) {
      this.x += this.platform.dx || 0;
      this.y = this.platform.y - this.h;
    }
    let carry = 0;
    if (this.onGround && this.groundTile === TILE_CONVEYOR_R) carry = CONVEYOR_SPEED;
    if (this.onGround && this.groundTile === TILE_CONVEYOR_L) carry = -CONVEYOR_SPEED;
    this.vx += carry;

    const vyBefore = this.vy;
    const info = moveAndCollide(this, world.map, dt, { platforms: world.platforms, cornerCorrection: PHYS.cornerCorrection });
    if (!info.left && !info.right) this.vx -= carry;
    else this.vx = 0;
    // nepustit ven z levelu
    if (this.x < 0) { this.x = 0; this.vx = 0; }
    if (this.x + this.w > world.map.width) { this.x = world.map.width - this.w; this.vx = 0; }

    // ── dopad ──
    const wasOnGround = this.onGround;
    this.onGround = info.down;
    this.platform = info.platform;
    this.groundTile = info.groundTile;
    if (info.down) {
      this.jumping = false;
      if (!wasOnGround && vyBefore > 180) {
        this.landT = 0.09;
        world.particles.dust(this.cx, this.bottom, 5);
        world.audio.sfx('land');
      }
      if (info.groundTile === TILE_TIRES && vyBefore > 60) {
        this.vy = -PHYS.trampolineVel;
        this.onGround = false;
        this.jumping = false;
        this.airJumps = PHYS.airJumps;
        world.bounceTires(info.groundTx, info.groundTy);
      }
    }
    for (const hit of info.headHits) world.bumpTile(hit.tx, hit.ty);

    // ── časovače ──
    if (this.invuln > 0) this.invuln -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.landT > 0) this.landT -= dt;
    if (this.doubleJumpT > 0) this.doubleJumpT -= dt;
    if (this.battery > 0) {
      this.battery -= dt;
      if (Math.random() < 0.35) world.particles.add({
        x: this.x + Math.random() * this.w, y: this.y + Math.random() * this.h,
        vx: (Math.random() - 0.5) * 40, vy: -30, life: 0.25, img: world.assets.particles.bolt,
      });
    }
    if (this.solidarity > 0) this.solidarity -= dt;

    // prach při běhu
    if (this.onGround && Math.abs(this.vx) > 100) {
      this.runDust -= dt;
      if (this.runDust <= 0) {
        this.runDust = 0.12;
        world.particles.dust(this.cx - this.facing * 4, this.bottom, 1, -this.facing);
      }
    }

    this.updateAnim(dt);
  }

  updateAnim(dt) {
    let next;
    if (this.pose) next = this.pose;
    else if (this.hurtT > 0) next = 'hurt';
    else if (!this.onGround && this.doubleJumpT > 0) next = 'spin';
    else if (!this.onGround) next = this.vy < 0 ? 'jump' : 'fall';
    else if (this.landT > 0) next = 'land';
    else if (Math.abs(this.vx) > 8) next = 'run';
    else next = 'idle';
    if (next !== this.anim) {
      this.anim = next;
      this.animT = 0;
    }
    // běh: rychlost animace podle rychlosti pohybu
    const speed = next === 'run' ? Math.abs(this.vx) / 9 : next === 'idle' ? 2.2 : next === 'cheer' ? 5 : 8;
    this.animT += dt * speed;
  }

  frame(assets) {
    const frames = assets.hero[this.era][this.anim];
    if (this.anim === 'throw') return frames[Math.min(frames.length - 1, Math.floor(this.animT))];
    return frames[Math.floor(this.animT) % frames.length];
  }

  /** Zásah od auta. fromX = kde je auto (odhodí na druhou stranu). */
  hurt(world, fromX) {
    if (this.invuln > 0 || this.battery > 0 || !this.control) return;
    const away = this.cx < fromX ? -1 : 1;
    if (this.contract) {
      this.contract = false;
      this.invuln = 1.0;
      world.audio.sfx('shield');
      world.particles.text(world.texts.contractUsed, this.cx, this.y - 6, '#9fd0ff', 1.2);
      this.vx = away * PHYS.knockbackX * 0.6;
      this.vy = -PHYS.knockbackY * 0.6;
      return;
    }
    this.hearts -= 1;
    this.invuln = INVULNERABLE_TIME;
    this.hurtT = 0.3;
    this.vx = away * PHYS.knockbackX;
    this.vy = -PHYS.knockbackY;
    this.onGround = false;
    world.audio.sfx('hurt');
    world.camera.shake(3, 0.2);
    if (this.hearts <= 0) world.respawn();
  }

  givePowerup(world, kind) {
    if (kind === 'battery') {
      this.battery = POWERUPS.battery.duration;
      world.audio.sfx('battery');
      world.particles.text(world.texts.battery, this.cx, this.y - 8, '#aef4ff', 1.3);
    } else if (kind === 'contract') {
      this.contract = true;
      world.audio.sfx('powerup');
      world.particles.text(world.texts.contract, this.cx, this.y - 8, '#ffd547', 1.5);
    } else if (kind === 'solidarity') {
      this.solidarity = POWERUPS.solidarity.duration;
      world.audio.sfx('powerup');
      world.particles.text(world.texts.solidarity, this.cx, this.y - 8, '#ffb070', 1.3);
      world.spawnHelpers();
    }
  }

  draw(r, alpha, assets) {
    const x = this.px + (this.x - this.px) * alpha;
    const y = this.py + (this.y - this.py) * alpha;
    // blikání po zásahu
    if (this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0 && this.control) return;
    const img = this.frame(assets);
    const dx = x - (HERO_W - this.w) / 2;
    const dy = y + this.h - HERO_H;
    // stín
    r.rect(x - 2 - r.camX, y + this.h - r.camY - 1, this.w + 4, 2, '#000000', 0.18);
    // štít kolektivní smlouvy
    if (this.contract) {
      const pulse = 0.35 + Math.sin(performance.now() / 160) * 0.15;
      r.ctx.save();
      r.ctx.globalAlpha = pulse;
      r.ctx.strokeStyle = '#ffd547';
      r.ctx.lineWidth = 1.5;
      r.ctx.beginPath();
      r.ctx.ellipse(r.snap(x + this.w / 2 - r.camX), r.snap(y + this.h / 2 - 3 - r.camY), 15, 21, 0, 0, Math.PI * 2);
      r.ctx.stroke();
      r.ctx.restore();
    }
    // baterka: modrozelený nádech
    r.sprite(img, dx, dy, this.facing < 0);
    if (this.battery > 0 && Math.floor(this.battery * 10) % 2 === 0) {
      r.ctx.save();
      r.ctx.globalCompositeOperation = 'lighter';
      r.sprite(img, dx, dy, this.facing < 0, 0.35);
      r.ctx.restore();
    }
  }
}
