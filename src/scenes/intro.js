// Karta levelu: rok na tachometru, místo a jedna věta. Mezitím se připraví grafika levelu.
import { Odometer } from './timeline.js';
import { TEXTS } from '../texts.js';
import { textWidth } from '../engine/font.js';

/** Dlouhou větu zalomí na dva řádky (u čárky, jinak u mezery nejblíž středu). */
function wrap(text, maxW) {
  if (textWidth(text) <= maxW) return text;
  const comma = text.indexOf(', ');
  if (comma > 0) return `${text.slice(0, comma + 1)}\n${text.slice(comma + 2)}`;
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

export class IntroScene {
  constructor(game, level, fromYear = '2026') {
    this.game = game;
    this.level = level;
    this.t = 0;
    this.odo = new Odometer(fromYear);
    this.odo.set(level.year);
    this.ready = false;
    game.input.controlsEnabled = false;
    game.input.uiZones = [];
  }

  update(dt) {
    this.t += dt;
    if (!this.ready && this.t > 0.05) {
      this.game.levelData(this.level); // postaví grafiku (jen poprvé)
      this.ready = true;
    }
    this.odo.update(dt);
    const skip = this.t > 0.5 && this.game.input.confirmed();
    if (this.ready && (this.t > 2.4 || skip || this.game.params.fast)) this.game.playLevel(this.level);
  }

  render() {
    const r = this.game.renderer;
    const W = r.viewW, H = r.viewH;
    r.rect(0, 0, W, H, '#0d0b10');
    const k = Math.min(1, this.t / 0.4);
    this.odo.draw(r, W / 2, 70);
    r.text(this.level.place.toUpperCase(), W / 2, 112, '#ffd547', { align: 'center', scale: 2, alpha: k });
    r.text(wrap(this.level.tagline.toUpperCase(), W - 40), W / 2, 146, '#ffffff', { align: 'center', alpha: k });
    if (!this.game.input.touchMode) r.text(TEXTS.controlsDesktop, W / 2, H - 40, '#9a90b0', { align: 'center', alpha: k });
  }
}
