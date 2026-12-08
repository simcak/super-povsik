// Kamera: plynule sleduje cíl s předstihem ve směru pohybu, umí zatřást obrazem.
import { CAMERA } from '../config.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.px = 0;
    this.look = 0;
    this.shakeT = 0;
    this.shakeAmp = 0;
  }

  snap(targetX, viewW, levelW) {
    this.x = this.px = Math.max(0, Math.min(levelW - viewW, targetX - viewW / 2));
  }

  /** targetX = střed toho, co sledujeme; facing = směr (pro předstih). */
  update(dt, targetX, facing, viewW, levelW, speed = CAMERA.smoothing) {
    this.px = this.x;
    this.look += (facing * CAMERA.lookAhead - this.look) * Math.min(1, dt * 2.5);
    const goal = Math.max(0, Math.min(levelW - viewW, targetX + this.look - viewW / 2));
    this.x += (goal - this.x) * (1 - Math.exp(-dt * speed));
    if (this.shakeT > 0) this.shakeT -= dt;
  }

  shake(amp = 2, time = 0.15) {
    this.shakeAmp = amp;
    this.shakeT = time;
  }

  /** Interpolovaná pozice + otřes. */
  view(alpha, levelH, viewH) {
    let x = this.px + (this.x - this.px) * alpha;
    let y = Math.max(0, levelH - viewH);
    if (this.shakeT > 0) {
      x += (Math.random() - 0.5) * this.shakeAmp * 2;
      y += (Math.random() - 0.5) * this.shakeAmp * 2;
    }
    return { x, y };
  }
}
