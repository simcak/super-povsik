// Částice (prach, jiskry, konfety, srdíčka) a vyskakující texty.

export class Particles {
  constructor() {
    this.list = [];
    this.texts = [];
  }

  /** p: { x, y, vx, vy, life, img?, color?, size?, gravity?, drag?, spin? } */
  add(p) {
    this.list.push({ gravity: 0, drag: 0, size: 2, ...p, max: p.life, px: p.x, py: p.y });
  }

  dust(x, y, n = 4, dir = 0) {
    for (let i = 0; i < n; i++) {
      this.add({
        x: x + (Math.random() - 0.5) * 8, y: y - Math.random() * 2,
        vx: (Math.random() - 0.5) * 40 + dir * 30, vy: -Math.random() * 30 - 5,
        life: 0.3 + Math.random() * 0.2, color: '#e8e2d6', size: 2 + Math.round(Math.random()), drag: 3,
      });
    }
  }

  sparkle(x, y, img, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.add({ x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 0.35, img, drag: 5 });
    }
  }

  confetti(x, y, n = 40, spread = 200) {
    const colors = ['#ff4f6a', '#ffd547', '#4fc8ff', '#7dff9a', '#ffffff', '#c8202c', '#ff8a1a'];
    for (let i = 0; i < n; i++) {
      this.add({
        x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 220 - 60,
        life: 2 + Math.random() * 1.5, color: colors[i % colors.length], size: 2, gravity: 260, drag: 1.2,
      });
    }
  }

  text(str, x, y, color = '#ffffff', life = 1) {
    this.texts.push({ str, x, y, color, life, max: life });
  }

  update(dt) {
    for (const p of this.list) {
      p.px = p.x; p.py = p.y;
      p.vy += p.gravity * dt;
      p.vx *= 1 - Math.min(1, p.drag * dt);
      p.vy *= 1 - Math.min(1, p.drag * dt * 0.5);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.y -= 22 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(r, alpha) {
    for (const p of this.list) {
      const x = p.px + (p.x - p.px) * alpha - r.camX;
      const y = p.py + (p.y - p.py) * alpha - r.camY;
      const fade = Math.min(1, p.life / (p.max * 0.4));
      if (p.img) r.image(p.img, x - p.img.width / 2, y - p.img.height / 2, { alpha: fade });
      else r.rect(x - p.size / 2, y - p.size / 2, p.size, p.size, p.color, fade);
    }
    for (const t of this.texts) {
      const a = Math.min(1, t.life / (t.max * 0.35));
      r.text(t.str, t.x - r.camX, t.y - r.camY, t.color, { align: 'center', alpha: a });
    }
  }
}
