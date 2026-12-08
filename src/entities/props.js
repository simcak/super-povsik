// Píchačky (checkpoint), zvedací plošina a 8. brána se závorou (cíl).
import { TILE } from '../config.js';
import { overlaps } from '../engine/physics.js';

export class Checkpoint {
  constructor(x, y) {
    this.x = x;
    this.y = y + TILE - 32;
    this.w = 16;
    this.h = 32;
    this.state = 'off';
    this.t = 0;
  }

  update(world, dt) {
    this.t += dt;
    if (this.state === 'punch' && this.t > 0.35) this.state = 'on';
    if (this.state === 'off' && overlaps(this, world.hero)) {
      this.state = 'punch';
      this.t = 0;
      world.setCheckpoint(this.x, this.y + this.h - TILE);
      world.audio.sfx('checkpoint');
      world.particles.text(world.texts.checkpoint, this.x + 8, this.y - 8, '#7dff9a', 1.2);
    }
  }

  draw(r, alpha, assets) {
    r.sprite(assets.checkpoint[this.state], this.x, this.y);
  }
}

/** Zvedací plošina: jezdí nahoru a dolů, chvíli počká nahoře i dole. */
export class Lift {
  constructor(x, y, range = 128, period = 5) {
    this.x = x;
    this.bottomY = y + TILE; // horní hrana plošiny v dolní poloze = úroveň země
    this.y = this.bottomY;
    this.w = 32;
    this.h = 8;
    this.range = range;
    this.period = period;
    this.t = 0;
    this.dx = 0;
    this.dy = 0;
    this.px = this.x;
    this.py = this.y;
  }

  update(world, dt) {
    this.t += dt;
    const phase = (this.t % this.period) / this.period; // 0..1
    // 0–0.15 čeká dole, 0.15–0.5 jede nahoru, 0.5–0.65 čeká nahoře, 0.65–1 jede dolů
    let k;
    if (phase < 0.15) k = 0;
    else if (phase < 0.5) k = ease((phase - 0.15) / 0.35);
    else if (phase < 0.65) k = 1;
    else k = 1 - ease((phase - 0.65) / 0.35);
    const ny = this.bottomY - k * this.range;
    this.dy = ny - this.y;
    this.y = ny;
  }

  get platform() {
    return this;
  }

  draw(r, alpha, assets) {
    const y = this.py + (this.y - this.py) * alpha;
    // nůžkový mechanismus
    const ctx = r.ctx;
    const bottom = this.bottomY + 2;
    const h = bottom - (y + 8);
    if (h > 2) {
      ctx.save();
      ctx.strokeStyle = '#3a3f48';
      ctx.lineWidth = 2;
      const segs = Math.max(1, Math.round(h / 16));
      const x0 = r.snap(this.x + 4 - r.camX), x1 = r.snap(this.x + 28 - r.camX);
      ctx.beginPath();
      for (let i = 0; i < segs; i++) {
        const ya = r.snap(y + 8 + (h * i) / segs - r.camY), yb = r.snap(y + 8 + (h * (i + 1)) / segs - r.camY);
        ctx.moveTo(x0, ya); ctx.lineTo(x1, yb);
        ctx.moveTo(x1, ya); ctx.lineTo(x0, yb);
      }
      ctx.stroke();
      ctx.restore();
    }
    r.sprite(assets.lift, this.x, y - 1);
  }
}

const ease = (t) => t * t * (3 - 2 * t);

/** 8. brána (vrátnice se závorou). Když Povšík projde pod závorou, začne finále. */
export class Gate {
  constructor(x, y) {
    this.x = x;
    this.groundY = y + TILE;
    this.open = 0; // 0 zavřeno … 1 otevřeno
    this.passed = false;
    this.soundPlayed = false;
  }

  /** Sloupek závory; rameno míří doleva proti příchozímu. */
  get postX() {
    return this.x + 6;
  }

  update(world, dt) {
    const hero = world.hero;
    const near = hero.cx > this.postX - 140;
    if (near && !this.soundPlayed) {
      this.soundPlayed = true;
      world.audio.sfx('gate');
    }
    this.open = Math.max(0, Math.min(1, this.open + (near ? dt * 1.6 : -dt)));
    if (!this.passed && hero.x > this.postX + 10) {
      this.passed = true;
      world.startFinale();
    }
  }

  drawBack(r, alpha, assets) {
    const house = assets.gatehouse;
    r.sprite(house, this.postX + 8, this.groundY - house.height);
  }

  drawFront(r, alpha, assets) {
    const post = assets.barrier.post;
    const frames = assets.barrier.frames;
    const f = frames[Math.round(this.open * (frames.length - 1))];
    const pivotY = this.groundY - 21;
    // obrázek je otočený kolem levého konce → zrcadlíme, aby se otáčel kolem pravého
    r.sprite(f, this.postX + 3 - f.width, pivotY - assets.barrier.pivotY, true);
    r.sprite(post, this.postX - post.width / 2, this.groundY - post.height);
  }
}
