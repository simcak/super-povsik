// Jednoduché menu z tlačítek: ovládání šipkami + Enter/mezerník, nebo ťuknutím.

export class Menu {
  constructor(items, { horizontal = true, w = 96, h = 22, gap = 8 } = {}) {
    this.items = items; // [{ id, label }]
    this.horizontal = horizontal;
    this.w = w;
    this.h = h;
    this.gap = gap;
    this.sel = 0;
    this.rects = [];
    this.t = 0;
  }

  /** Spočítá polohy tlačítek (střed cx, horní okraj y) a zaregistruje je pro dotyk. */
  layout(input, cx, y, prefix = 'menu') {
    const n = this.items.length;
    this.rects = this.items.map((it, i) => {
      if (this.horizontal) {
        const total = n * this.w + (n - 1) * this.gap;
        return { id: `${prefix}:${it.id}`, item: it, x: Math.round(cx - total / 2 + i * (this.w + this.gap)), y, w: this.w, h: this.h };
      }
      return { id: `${prefix}:${it.id}`, item: it, x: Math.round(cx - this.w / 2), y: y + i * (this.h + this.gap), w: this.w, h: this.h };
    });
    input.uiZones = this.rects.map(({ id, x, y: ry, w, h }) => ({ id, x, y: ry, w, h }));
  }

  /** Vrací id zvoleného tlačítka (nebo null). */
  update(input, audio, dt = 1 / 60) {
    this.t += dt;
    const prev = this.horizontal ? 'left' : 'up';
    const next = this.horizontal ? 'right' : 'down';
    if (input.pressed(prev)) { this.sel = (this.sel - 1 + this.items.length) % this.items.length; audio?.sfx('tick'); }
    if (input.pressed(next)) { this.sel = (this.sel + 1) % this.items.length; audio?.sfx('tick'); }
    for (const r of this.rects) {
      if (input.tapped(r.id)) {
        audio?.sfx('click');
        return r.item.id;
      }
    }
    if (input.pressedNow.action) {
      audio?.sfx('click');
      return this.items[this.sel].id;
    }
    return null;
  }

  draw(r) {
    this.rects.forEach((b, i) => {
      const active = i === this.sel;
      const lift = active ? Math.round(Math.sin(this.t * 6)) : 0;
      r.rect(b.x, b.y + 2, b.w, b.h, '#0e0a14', 0.6);
      r.rect(b.x, b.y - lift, b.w, b.h, active ? '#ffd547' : '#ffffff', 1);
      r.rect(b.x + 1, b.y + 1 - lift, b.w - 2, b.h - 2, active ? '#c8202c' : '#2a2238', 1);
      r.text(b.item.label, b.x + b.w / 2, b.y + Math.round(b.h / 2 - 8.5) - lift, '#ffffff', { align: 'center' });
    });
  }
}
