// Načítání: grafika se generuje po kouscích a baterka se mezitím „nabíjí“.
// (V roce 1977 Povšík ve Škodovce začínal nabíjením baterií.)
import { assetTasks } from '../assets.js';
import { TEXTS } from '../texts.js';

export class BootScene {
  constructor(game, next) {
    this.game = game;
    this.next = next;
    this.tasks = assetTasks(game.assets);
    this.tasks.push(...game.extraBootTasks());
    this.total = this.tasks.length;
    this.done = 0;
    this.t = 0;
    this.shown = 0;
  }

  update(dt) {
    this.t += dt;
    // pár úloh za snímek, ať se ukazatel stihne vykreslit
    const start = performance.now();
    while (this.tasks.length && performance.now() - start < 12) {
      this.tasks.shift()();
      this.done++;
    }
    const target = this.done / this.total;
    this.shown += (target - this.shown) * Math.min(1, dt * 8);
    const minTime = this.game.params.fast ? 0 : 0.9;
    if (!this.tasks.length && this.t > minTime && this.shown > 0.97) this.next();
  }

  render() {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    r.rect(0, 0, W, H, '#14101c');
    // baterka
    const bw = 120, bh = 48, x = Math.round(W / 2 - bw / 2), y = Math.round(H / 2 - bh / 2);
    r.rect(x - 3, y - 3, bw + 6, bh + 6, '#e8e2d6');
    r.rect(x, y, bw, bh, '#14101c');
    r.rect(x + bw + 3, y + bh / 2 - 9, 7, 18, '#e8e2d6');
    const cells = 6, gap = 4;
    const cw = (bw - gap * (cells + 1)) / cells;
    const lit = this.shown * cells;
    for (let i = 0; i < cells; i++) {
      const k = Math.max(0, Math.min(1, lit - i));
      if (k <= 0) continue;
      const blink = i === Math.floor(lit) && Math.floor(this.t * 6) % 2 === 0 ? 0.5 : 1;
      r.rect(x + gap + i * (cw + gap), y + gap, Math.round(cw), bh - gap * 2, i < 2 ? '#ffd547' : '#7dff9a', k * blink);
    }
    // blesk
    r.text(TEXTS.loading, W / 2, y + bh + 14, '#e8e2d6', { align: 'center' });
  }
}
