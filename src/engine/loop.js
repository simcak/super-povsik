// Herní smyčka s pevným krokem fyziky (60×/s) a interpolací vykreslení.
// Na 120Hz displejích se kreslí mezi kroky, takže pohyb je stále plynulý.
import { STEP } from '../config.js';

export function startLoop(update, render) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 8) {
      update(STEP);
      acc -= STEP;
      steps++;
    }
    if (steps === 8) acc = 0; // po dlouhé pauze (záložka na pozadí) nedohánět
    render(acc / STEP);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/** Interpolovaná pozice entity mezi předchozím a aktuálním krokem. */
export function lerpPos(e, alpha) {
  return {
    x: e.px === undefined ? e.x : e.px + (e.x - e.px) * alpha,
    y: e.py === undefined ? e.y : e.py + (e.y - e.py) * alpha,
  };
}
