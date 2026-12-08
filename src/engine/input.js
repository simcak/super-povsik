// Ovládání: klávesnice + dotyk. Hra se ptá jen na akce (left, right, jump, …),
// takže je jedno, odkud přišly.
//
// Dotyk ve hře: levá část obrazovky = šipky (← a →), pravá polovina = skok.
// Mimo hru (menu) je každé ťuknutí „potvrdit“.

// Klávesa → akce (jedna klávesa může spustit víc akcí: mezerník = skok i potvrzení v menu)
const KEYMAP = {
  ArrowLeft: ['left'], KeyA: ['left'],
  ArrowRight: ['right'], KeyD: ['right'],
  ArrowUp: ['jump', 'up'], KeyW: ['jump', 'up'], KeyZ: ['jump'], KeyK: ['jump'],
  Space: ['jump', 'action'],
  ArrowDown: ['down'], KeyS: ['down'],
  Enter: ['confirm', 'action'], NumpadEnter: ['confirm', 'action'],
  Escape: ['pause', 'back'], KeyP: ['pause'],
  KeyM: ['mute'],
};
const ACTIONS = ['left', 'right', 'jump', 'up', 'down', 'action', 'confirm', 'pause', 'back', 'mute'];

// Rozložení dotykových zón (podíl šířky obrazovky)
export const TOUCH_ZONES = { leftEnd: 0.19, rightEnd: 0.4, jumpStart: 0.5 };

export class Input {
  constructor(renderer, onFirstInteraction) {
    this.r = renderer;
    this.onFirstInteraction = onFirstInteraction;
    this.interacted = false;
    this.held = {};
    this.queued = {};
    this.pressedNow = {};
    this.touchHeld = {};
    this.touchPrev = {};
    this.touchPressed = {};
    this.pointers = new Map();
    this.tapQueue = [];
    this.taps = [];
    this.touchMode = false;
    this.controlsEnabled = false; // zapíná scéna hry
    this.uiZones = []; // [{ id, x, y, w, h }] – tlačítka v HUD a menu
    this.touchJumpHold = 0;

    window.addEventListener('keydown', (e) => {
      const acts = KEYMAP[e.code];
      this.first();
      if (!acts) return;
      e.preventDefault();
      for (const a of acts) {
        if (!e.repeat) this.queued[a] = true;
        this.held[a] = true;
      }
    });
    window.addEventListener('keyup', (e) => {
      for (const a of KEYMAP[e.code] || []) this.held[a] = false;
    });
    window.addEventListener('blur', () => {
      this.held = {};
      this.pointers.clear();
    });

    const el = renderer.canvas;
    el.addEventListener('pointerdown', (e) => this.onDown(e), { passive: false });
    el.addEventListener('pointermove', (e) => this.onMove(e), { passive: false });
    el.addEventListener('pointerup', (e) => this.onUp(e));
    el.addEventListener('pointercancel', (e) => this.onUp(e));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS: zabránit posouvání a zoomu
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  first() {
    if (this.interacted) return;
    this.interacted = true;
    this.onFirstInteraction?.();
  }

  onDown(e) {
    e.preventDefault();
    this.first();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') this.touchMode = true;
    try { this.r.canvas.setPointerCapture(e.pointerId); } catch { /* starší prohlížeče */ }
    const p = this.r.toGame(e.clientX, e.clientY);
    const zone = this.uiZones.find((z) => p.x >= z.x && p.y >= z.y && p.x <= z.x + z.w && p.y <= z.y + z.h);
    if (zone) {
      this.tapQueue.push({ id: zone.id, x: p.x, y: p.y });
      this.pointers.set(e.pointerId, { kind: 'ui', ...p });
      return;
    }
    this.tapQueue.push({ id: null, x: p.x, y: p.y });
    const isTouch = e.pointerType !== 'mouse';
    this.pointers.set(e.pointerId, { kind: isTouch ? 'pad' : 'mouse', ...p });
    // i velmi krátké ťuknutí na skok musí vyskočit (prst může zmizet dřív než další krok)
    if (isTouch && this.controlsEnabled && p.x / this.r.viewW >= TOUCH_ZONES.jumpStart) {
      this.queued.jump = true;
      this.touchJumpHold = 0.2; // krátké ťuknutí = skoro plný skok
    }
  }

  onMove(e) {
    const ptr = this.pointers.get(e.pointerId);
    if (!ptr) return;
    const p = this.r.toGame(e.clientX, e.clientY);
    ptr.x = p.x;
    ptr.y = p.y;
  }

  onUp(e) {
    this.pointers.delete(e.pointerId);
  }

  /** Volá se na začátku každého kroku fyziky. */
  step() {
    for (const a of ACTIONS) {
      this.pressedNow[a] = !!this.queued[a];
      this.queued[a] = false;
    }
    const W = this.r.viewW;
    const t = { left: false, right: false, jump: false };
    if (this.controlsEnabled) {
      for (const ptr of this.pointers.values()) {
        if (ptr.kind !== 'pad') continue;
        const fx = ptr.x / W;
        if (fx < TOUCH_ZONES.leftEnd) t.left = true;
        else if (fx < TOUCH_ZONES.rightEnd) t.right = true;
        else if (fx >= TOUCH_ZONES.jumpStart) t.jump = true;
      }
    }
    if (this.touchJumpHold > 0) {
      this.touchJumpHold -= 1 / 60;
      t.jump = true;
    }
    for (const a of Object.keys(t)) {
      this.touchPressed[a] = t[a] && !this.touchPrev[a];
      this.touchPrev[a] = t[a];
    }
    this.touchHeld = t;
    this.taps = this.tapQueue;
    this.tapQueue = [];
  }

  down(a) {
    return !!(this.held[a] || this.touchHeld[a]);
  }

  pressed(a) {
    return !!(this.pressedNow[a] || this.touchPressed[a]);
  }

  /** Ťuknutí na konkrétní tlačítko (id z uiZones). */
  tapped(id) {
    return this.taps.some((t) => t.id === id);
  }

  /** Jakékoli potvrzení: Enter, mezerník nebo ťuknutí mimo tlačítka. */
  confirmed() {
    return !!this.pressedNow.action || this.taps.some((t) => t.id === null);
  }
}
