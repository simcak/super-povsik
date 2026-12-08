// Super Povšík – start hry a přepínání obrazovek.
//
// Ladicí parametry v adrese:
//   ?level=soucasnost   rovnou do levelu
//   &x=120              start na dlaždici 120 (např. 236 = těsně před cílem)
//   &debug=1            hitboxy a číslo dlaždice
//   &fast=1             bez čekání na úvodních obrazovkách
import { Renderer } from './engine/renderer.js';
import { Input } from './engine/input.js';
import { AudioEngine } from './engine/audio.js';
import { startLoop } from './engine/loop.js';
import { storage } from './engine/storage.js';
import { parseLevel } from './levels/parse.js';
import { LEVELS, levelById } from './levels/index.js';
import { buildLevelGraphics } from './assets.js';
import { BootScene } from './scenes/boot.js';
import { TitleScene } from './scenes/title.js';
import { TimelineScene } from './scenes/timeline.js';
import { IntroScene } from './scenes/intro.js';
import { PlayScene } from './scenes/play.js';
import { TEXTS } from './texts.js';

const q = new URLSearchParams(location.search);
const params = {
  level: q.get('level'),
  x: q.get('x') ? Number(q.get('x')) : null,
  debug: q.get('debug') === '1',
  fast: q.get('fast') === '1',
};

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const audio = new AudioEngine(storage.muted);
const input = new Input(renderer, () => audio.unlock());

const levelCache = new Map();

const game = {
  renderer,
  input,
  audio,
  params,
  debug: params.debug,
  levels: LEVELS,
  assets: {},
  scene: null,

  setScene(scene) {
    this.scene = scene;
    input.uiZones = [];
  },

  /** Rozparsovaný level + jeho grafika (postaví se jednou a pak se pamatuje). */
  levelData(level) {
    let d = levelCache.get(level.id);
    if (!d) {
      const parsed = parseLevel(level);
      d = { parsed, gfx: buildLevelGraphics(parsed) };
      levelCache.set(level.id, d);
    }
    return d;
  },

  extraBootTasks() {
    return [() => this.levelData(LEVELS[0])];
  },

  toggleMute() {
    audio.setMuted(!audio.muted);
    storage.muted = audio.muted;
    if (!audio.muted) audio.unlock();
  },

  goTitle() {
    this.setScene(new TitleScene(this));
  },

  goTimeline(selected) {
    const idx = selected ?? Math.max(0, LEVELS.indexOf(this.scene?.level));
    this.setScene(new TimelineScene(this, idx));
  },

  startLevel(level) {
    this.setScene(new IntroScene(this, level, this.scene?.odo?.digits?.join('').trim() || '2026'));
  },

  playLevel(level, opts = {}) {
    this.setScene(new PlayScene(this, level, opts));
  },

  restartLevel(level) {
    this.setScene(new IntroScene(this, level, level.year));
  },
};

function afterBoot() {
  const lvl = params.level && levelById(params.level);
  if (lvl) {
    if (lvl.ready) game.playLevel(lvl, { startTile: params.x });
    else game.goTimeline(LEVELS.indexOf(lvl));
  } else {
    game.goTitle();
  }
}

game.setScene(new BootScene(game, afterBoot));

function drawRotateHint() {
  const { ctx, canvas } = renderer;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0b10';
  ctx.globalAlpha = 0.92;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1;
  const s = canvas.width / 170; // 170 herních pixelů na šířku telefonu
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const cx = 85, cy = canvas.height / s / 2 - 20;
  const tilt = Math.sin(performance.now() / 500) > 0;
  const w = tilt ? 44 : 24, h = tilt ? 24 : 44;
  ctx.fillStyle = '#ffd547';
  ctx.fillRect(Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  ctx.fillStyle = '#1c1630';
  ctx.fillRect(Math.round(cx - w / 2 + 2), Math.round(cy - h / 2 + 2), w - 4, h - 4);
  const txt = renderer.textCanvas(TEXTS.rotatePhone, '#ffffff');
  ctx.drawImage(txt, Math.round(cx - txt.width / 2), Math.round(cy + 34));
}

startLoop(
  (dt) => {
    input.step();
    const blocked = renderer.portrait && input.touchMode && !(game.scene instanceof BootScene);
    if (!blocked) game.scene.update(dt);
  },
  (alpha) => {
    renderer.begin();
    game.scene.render(alpha);
    renderer.end();
    if (renderer.portrait && input.touchMode) drawRotateHint();
  },
);

// Pro testy v prohlížeči (Playwright)
window.__game = game;
