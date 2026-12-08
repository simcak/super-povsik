// Hra samotná: svět levelu, entity, HUD a dotykové ovládání.
import { TILE, PHYS, MAX_HEARTS, COINS_PER_LEVEL } from '../config.js';
import { TileMap, overlaps } from '../engine/physics.js';
import { Particles } from '../engine/particles.js';
import { Camera } from '../engine/camera.js';
import { Menu } from '../engine/menu.js';
import { TOUCH_ZONES } from '../engine/input.js';
import { HILLS_FACTOR, FAR_FACTOR, NEAR_FACTOR, CLOUD_FACTOR, drawChimneyGlow } from '../art/backdrops.js';
import { TILE_CRATE, TILE_TIRES, TILE_CONVEYOR_R, TILE_CONVEYOR_L } from '../levels/legend.js';
import { Hero } from '../entities/hero.js';
import { Car } from '../entities/car.js';
import { Coin, CoinPop, Powerup } from '../entities/items.js';
import { Checkpoint, Lift, Gate } from '../entities/props.js';
import { Person, Helper, HELPER_COUNT } from '../entities/crowd.js';
import { FINALES } from './finale.js';
import { TEXTS } from '../texts.js';

export class PlayScene {
  constructor(game, level, opts = {}) {
    this.game = game;
    this.level = level;
    this.input = game.input;
    this.audio = game.audio;
    this.assets = game.assets;
    this.renderer = game.renderer;
    this.texts = TEXTS;
    const { parsed, gfx } = game.levelData(level);
    this.parsed = parsed;
    this.gfx = gfx;
    this.map = new TileMap(parsed);
    this.particles = new Particles();
    this.camera = new Camera();

    const start = parsed.start;
    this.hero = new Hero(start.x, start.y, level.hero);
    this.checkpoint = { x: start.x, y: start.y };
    this.cars = [];
    this.coins = [];
    this.pops = [];
    this.powerups = [];
    this.checkpoints = [];
    this.lifts = [];
    this.people = [];
    this.helpers = [];
    let personIndex = 0;
    for (const s of parsed.spawns) {
      if (s.type === 'coin') this.coins.push(new Coin(s.x, s.y));
      else if (s.type === 'car') this.cars.push(new Car(s.kind, s.x, s.y, this.assets.cars[s.kind]));
      else if (s.type === 'checkpoint') this.checkpoints.push(new Checkpoint(s.x, s.y));
      else if (s.type === 'lift') this.lifts.push(new Lift(s.x, s.y));
      else if (s.type === 'person') this.people.push(new Person(s.x, s.y, personIndex++));
    }
    this.gate = parsed.goal ? new Gate(parsed.goal.x, parsed.goal.y) : null;
    this.crates = new Map();
    for (const [idx, content] of parsed.crates) this.crates.set(idx, { content, used: false, bumpT: 0 });
    this.tireAnim = new Map();
    this.animated = []; // dlaždice kreslené každý snímek (bedny, pneumatiky, pásy)
    parsed.grid.forEach((t, idx) => {
      if (t === TILE_CRATE || t === TILE_TIRES || t === TILE_CONVEYOR_R || t === TILE_CONVEYOR_L) {
        this.animated.push({ idx, t, tx: idx % parsed.cols, ty: Math.floor(idx / parsed.cols) });
      }
    });

    this.coinsCollected = 0;
    this.comboT = 0;
    this.combo = 0;
    this.hudBump = 0;
    this.time = 0;
    this.t = 0;
    this.state = 'play'; // play | respawn | finale
    this.hitStopT = 0;
    this.respawnT = 0;
    this.fade = 1;
    this.paused = false;
    this.pauseMenu = new Menu([
      { id: 'resume', label: TEXTS.resume },
      { id: 'sound', label: TEXTS.sound },
      { id: 'quit', label: TEXTS.quit },
    ], { horizontal: false, w: 120 });
    this.finale = null;

    // ladění: ?x=120 = start na dlaždici 120
    if (opts.startTile) this.placeHeroAtTile(opts.startTile);
    this.camera.snap(this.hero.cx, this.renderer.viewW, this.map.width);
    this.input.controlsEnabled = true;
    this.audio.playSong(level.music);
  }

  placeHeroAtTile(tx) {
    for (let ty = 2; ty < this.parsed.rows; ty++) {
      if (this.map.solid(tx, ty) && !this.map.solid(tx, ty - 1)) {
        this.hero.x = tx * TILE + 2;
        this.hero.y = ty * TILE - this.hero.h;
        this.checkpoint = { x: tx * TILE, y: (ty - 1) * TILE };
        return;
      }
    }
  }

  // ── API pro entity ────────────────────────────────────────────────────────
  /** Pohyblivé plošiny, na kterých se dá stát (zvedací plošiny). */
  get platforms() {
    return this.lifts;
  }

  collectCoin(x, y, fromCrate = false) {
    this.coinsCollected++;
    this.combo = this.comboT > 0 ? Math.min(this.combo + 1, 12) : 0;
    this.comboT = 0.6;
    this.hudBump = 0.25;
    this.audio.sfx('coin', { combo: this.combo });
    this.particles.sparkle(x, y, this.assets.particles.spark, fromCrate ? 5 : 6);
  }

  bumpTile(tx, ty) {
    const idx = ty * this.map.cols + tx;
    const crate = this.crates.get(idx);
    this.particles.dust(tx * TILE + 8, (ty + 1) * TILE + 2, 2);
    if (!crate) {
      this.audio.sfx('bump');
      return;
    }
    crate.bumpT = 0.16;
    if (crate.used) {
      this.audio.sfx('bump');
      return;
    }
    crate.used = true;
    this.audio.sfx('crate');
    if (crate.content === 'coin') this.pops.push(new CoinPop(tx * TILE + 1, ty * TILE - 14));
    else this.powerups.push(new Powerup(crate.content, tx, ty));
    // auto stojící na bedně odletí
    for (const c of this.cars) {
      if (!c.wrecked && Math.abs(c.y + c.h - ty * TILE) < 3 && c.x < (tx + 1) * TILE && c.x + c.w > tx * TILE) {
        c.smash(this, Math.sign(c.x + c.w / 2 - (tx * TILE + TILE / 2)) || 1);
      }
    }
  }

  bounceTires(tx, ty) {
    this.tireAnim.set(ty * this.map.cols + tx, 0.18);
    this.audio.sfx('tires');
    this.particles.dust(tx * TILE + 8, ty * TILE, 4);
  }

  setCheckpoint(x, y) {
    this.checkpoint = { x, y };
  }

  hitStop(t) {
    this.hitStopT = Math.max(this.hitStopT, t);
  }

  spawnHelpers() {
    this.helpers = this.helpers.filter((h) => !h.gone);
    if (this.helpers.length) return;
    for (let i = 0; i < HELPER_COUNT; i++) this.helpers.push(new Helper(this, (i * 3 + 1) % this.assets.people.length, i + 1));
  }

  respawn() {
    if (this.state !== 'play') return;
    this.state = 'respawn';
    this.respawnT = 0;
  }

  startFinale() {
    if (this.state === 'finale') return;
    const Finale = FINALES[this.level.finale] || FINALES['coins-crowd'];
    this.state = 'finale';
    this.finale = new Finale(this);
  }

  // ── Aktualizace ───────────────────────────────────────────────────────────
  update(dt) {
    const input = this.input;
    if (input.pressed('mute') || input.tapped('hud:sound')) this.game.toggleMute();
    if (this.paused) {
      this.pauseMenu.layout(input, this.renderer.viewW / 2, 110, 'pause');
      const choice = this.pauseMenu.update(input, this.audio, dt);
      if (input.pressed('pause') || choice === 'resume') this.setPaused(false);
      else if (choice === 'sound') this.game.toggleMute();
      else if (choice === 'quit') this.game.goTimeline();
      return;
    }
    input.uiZones = this.hudZones();
    if ((input.pressed('pause') || input.tapped('hud:pause')) && this.state === 'play') {
      this.setPaused(true);
      return;
    }
    this.t += dt;
    if (this.hitStopT > 0) {
      this.hitStopT -= dt;
      return;
    }
    if (this.fade > 0 && this.state !== 'respawn') this.fade = Math.max(0, this.fade - dt * 3);
    if (this.state === 'play') this.time += dt;
    if (this.comboT > 0) this.comboT -= dt;
    if (this.hudBump > 0) this.hudBump -= dt;

    const all = [this.hero, ...this.cars, ...this.coins, ...this.pops, ...this.powerups, ...this.lifts, ...this.helpers];
    for (const e of all) { e.px = e.x; e.py = e.y; }

    if (this.state === 'respawn') {
      this.updateRespawn(dt);
    } else {
      for (const l of this.lifts) l.update(this, dt);
      this.hero.update(this, dt);
      if (this.hero.y > this.map.height + 24 && this.state === 'play') this.respawn();
    }

    for (const c of this.cars) c.update(this, dt);
    this.carInteractions();
    this.cars = this.cars.filter((c) => !c.dead);
    for (const list of [this.coins, this.pops, this.powerups]) for (const e of list) e.update(this, dt);
    this.coins = this.coins.filter((c) => !c.taken);
    this.pops = this.pops.filter((c) => !c.taken);
    this.powerups = this.powerups.filter((p) => !p.taken);
    for (const c of this.checkpoints) c.update(this, dt);
    for (const p of this.people) p.update(this, dt);
    for (const h of this.helpers) h.update(this, dt);
    this.helpers = this.helpers.filter((h) => !h.gone);
    if (this.gate) this.gate.update(this, dt);
    for (const c of this.crates.values()) if (c.bumpT > 0) c.bumpT -= dt;
    for (const [k, v] of this.tireAnim) if (v - dt <= 0) this.tireAnim.delete(k); else this.tireAnim.set(k, v - dt);

    if (this.finale) this.finale.update(dt);
    const focus = this.finale ? this.finale.cameraTarget() : this.hero.cx;
    this.camera.update(dt, focus, this.finale ? 0 : this.hero.facing, this.renderer.viewW, this.map.width, this.finale ? 2.5 : undefined);
    this.particles.update(dt);
  }

  /** Skok shora nebo Baterka auto zničí, jinak Povšíka auto srazí. */
  carInteractions() {
    const hero = this.hero;
    if (this.state !== 'play') return;
    for (const car of this.cars) {
      if (!car.active || car.wrecked || !overlaps(hero, car)) continue;
      const away = Math.sign(car.x + car.w / 2 - hero.cx) || hero.facing;
      const prevBottom = hero.py + hero.h;
      if (hero.battery > 0) {
        car.smash(this, away);
      } else if (hero.vy > 0 && prevBottom <= car.y + 8) {
        car.smash(this, away);
        const held = this.input.down('jump');
        hero.vy = -(held ? PHYS.stompBounceHeld : PHYS.stompBounce);
        hero.jumping = held;
        hero.onGround = false;
        hero.airJumps = PHYS.airJumps; // po zničení auta jde znovu dvojskok
        hero.y = car.y - hero.h;
      } else {
        hero.hurt(this, car.x + car.w / 2);
      }
    }
  }

  updateRespawn(dt) {
    this.respawnT += dt;
    this.fade = Math.min(1, this.respawnT / 0.3);
    if (this.respawnT >= 0.35 && this.state === 'respawn') {
      const h = this.hero;
      h.x = this.checkpoint.x + (TILE - h.w) / 2;
      h.y = this.checkpoint.y + TILE - h.h;
      h.px = h.x;
      h.py = h.y;
      h.vx = 0;
      h.vy = 0;
      h.hearts = MAX_HEARTS;
      h.invuln = 1.5;
      h.hurtT = 0;
      h.platform = null;
      this.camera.snap(h.cx, this.renderer.viewW, this.map.width);
      this.audio.sfx('respawn');
      this.state = 'play';
      this.fade = 1;
    }
  }

  setPaused(p) {
    this.paused = p;
    this.audio.sfx('click');
    if (!p) this.input.uiZones = this.hudZones();
  }

  hudZones() {
    const W = this.renderer.viewW;
    return [
      { id: 'hud:pause', x: W - 26, y: 0, w: 26, h: 26 },
      { id: 'hud:sound', x: W - 50, y: 0, w: 24, h: 26 },
    ];
  }

  // ── Vykreslení ────────────────────────────────────────────────────────────
  render(alpha) {
    const r = this.renderer;
    const a = this.hitStopT > 0 ? 1 : alpha;
    const cam = this.camera.view(a, this.map.height, r.viewH);
    r.camX = cam.x;
    r.camY = cam.y;
    this.drawBackground(r, cam.x);
    r.layer(this.gfx.tiles, cam.x, -cam.y);
    const assets = this.assets;
    if (this.gate) this.gate.drawBack(r, a, assets);
    this.drawAnimatedTiles(r);
    for (const c of this.checkpoints) c.draw(r, a, assets);
    for (const l of this.lifts) l.draw(r, a, assets);
    for (const p of this.powerups) p.draw(r, a, assets);
    for (const c of this.coins) if (this.visible(c.x, 16)) c.draw(r, a, assets);
    for (const p of this.people) p.draw(r, a, assets);
    for (const c of this.cars) if (this.visible(c.x, 60)) c.draw(r, a, assets);
    for (const h of this.helpers) h.draw(r, a, assets);
    this.hero.draw(r, a, assets);
    for (const p of this.pops) p.draw(r, a, assets);
    if (this.gate) this.gate.drawFront(r, a, assets);
    this.particles.draw(r, a);
    if (this.finale) this.finale.drawWorld(r, a);
    if (this.game.debug) this.drawDebug(r);
    this.drawHud(r);
    if (this.finale) this.finale.drawUi(r, a);
    else this.drawTouchControls(r);
    if (this.paused) this.drawPause(r);
    if (this.fade > 0) r.rect(0, 0, r.viewW, r.viewH, '#0d0b10', this.fade);
  }

  visible(x, w) {
    return x + w > this.renderer.camX - 8 && x < this.renderer.camX + this.renderer.viewW + 8;
  }

  drawBackground(r, camX) {
    const b = this.gfx.backdrop;
    const maxCam = Math.max(1, this.map.width - r.viewW);
    const golden = Math.max(0, Math.min(1, (camX / maxCam - 0.6) / 0.35));
    r.image(b.skyDay, 0, 0);
    if (golden > 0) r.image(b.skyGolden, 0, 0, { alpha: golden });
    // mraky
    const span = r.viewW + 200;
    for (let i = 0; i < 7; i++) {
      const c = b.clouds[i % b.clouds.length];
      const base = i * 173 + this.t * (4 + (i % 3) * 2) - camX * CLOUD_FACTOR * (1 + (i % 2) * 0.5);
      const x = (((base % span) + span) % span) - 100;
      r.image(c, x, 14 + ((i * 37) % 80), { alpha: 0.95 });
    }
    r.tiled(b.hills, camX * HILLS_FACTOR, 0);
    r.layer(b.far, camX * FAR_FACTOR, 0);
    r.layer(b.near, camX * NEAR_FACTOR, 0);
    if (golden > 0) {
      const { ctx } = r;
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = golden * 0.45;
      ctx.fillStyle = '#ff9a40';
      ctx.fillRect(0, 0, r.viewW, r.viewH);
      ctx.restore();
    }
    // komín svítí vlastním světlem → až po tónování západu slunce
    drawChimneyGlow(r, b, camX, this.finale ? this.finale.chimneyBlue : 0, this.t);
  }

  drawAnimatedTiles(r) {
    const a = this.assets;
    const x0 = r.camX - TILE, x1 = r.camX + r.viewW + TILE;
    for (const t of this.animated) {
      const x = t.tx * TILE, y = t.ty * TILE;
      if (x < x0 || x > x1) continue;
      if (t.t === TILE_CRATE) {
        const c = this.crates.get(t.idx);
        const lift = c.bumpT > 0 ? Math.sin((c.bumpT / 0.16) * Math.PI) * 5 : 0;
        const img = c.used ? a.crateUsed : a.crate[Math.floor(this.t * 6) % a.crate.length];
        r.sprite(img, x, y - lift);
      } else if (t.t === TILE_TIRES) {
        r.sprite(a.tires[this.tireAnim.has(t.idx) ? 1 : 0], x, y);
      } else {
        const f = Math.floor(this.t * 12) % a.conveyor.length;
        r.sprite(a.conveyor[t.t === TILE_CONVEYOR_R ? f : a.conveyor.length - 1 - f], x, y);
      }
    }
  }

  drawHud(r) {
    const a = this.assets;
    // penízky
    const bump = this.hudBump > 0 ? Math.sin((this.hudBump / 0.25) * Math.PI) * 2 : 0;
    r.image(a.coin[0], 7, 7 - bump);
    const all = this.coinsCollected >= COINS_PER_LEVEL;
    r.text(`${this.coinsCollected}/${COINS_PER_LEVEL}`, 25, 5 - bump, all ? '#7dff9a' : '#ffd547');
    // srdíčka
    for (let i = 0; i < MAX_HEARTS; i++) r.image(i < this.hero.hearts ? a.hearts.full : a.hearts.empty, 80 + i * 11, 10);
    // aktivní vylepšení
    let px = 118;
    const h = this.hero;
    const show = (img, frac) => {
      r.image(img, px + 1, 7);
      if (frac !== undefined) {
        r.rect(px, 22, 16, 3, '#0e0a14');
        r.rect(px + 1, 23, Math.round(14 * Math.max(0, frac)), 1, '#7dff9a');
      }
      px += 21;
    };
    if (h.battery > 0) show(a.powerups.battery, h.battery / 8);
    if (h.contract) show(a.powerups.contract);
    if (h.solidarity > 0) show(a.powerups.solidarity, h.solidarity / 10);
    // tlačítka
    const W = r.viewW;
    r.image(a.icons.pause, W - 22, 5);
    r.image(this.game.audio.muted ? a.icons.soundOff : a.icons.soundOn, W - 44, 5);
    // název levelu na začátku
    if (this.t < 4 && !this.finale) {
      const fadeA = Math.min(1, (4 - this.t) / 0.8);
      r.text(`${this.level.year} · ${this.level.place}`.toUpperCase(), W / 2, 8, '#ffffff', { align: 'center', alpha: fadeA });
    }
  }

  drawTouchControls(r) {
    if (!this.input.touchMode || this.paused) return;
    const a = this.assets.touch;
    const H = r.viewH, W = r.viewW;
    const held = this.input.touchHeld;
    const lx = Math.round(W * TOUCH_ZONES.leftEnd / 2) - a.left.width / 2;
    const rx = Math.round(W * (TOUCH_ZONES.leftEnd + TOUCH_ZONES.rightEnd) / 2) - a.right.width / 2;
    r.image(a.left, lx, H - a.left.height - 10, { alpha: held.left ? 0.95 : 0.55 });
    r.image(a.right, rx, H - a.right.height - 10, { alpha: held.right ? 0.95 : 0.55 });
    r.image(a.jump, W - a.jump.width - 18, H - a.jump.height - 14, { alpha: held.jump ? 0.95 : 0.55 });
  }

  drawPause(r) {
    r.rect(0, 0, r.viewW, r.viewH, '#0d0b10', 0.65);
    r.text(TEXTS.paused, r.viewW / 2, 70, '#ffd547', { align: 'center', scale: 2 });
    this.pauseMenu.items[1].label = `${TEXTS.sound}: ${this.game.audio.muted ? 'VYP' : 'ZAP'}`;
    this.pauseMenu.draw(r);
  }

  drawDebug(r) {
    const box = (e, c) => r.rect(e.x - r.camX, e.y - r.camY, e.w, e.h, c, 0.35);
    box(this.hero, '#00ff00');
    for (const c of this.cars) box(c, '#ff0000');
    for (const c of this.coins) box(c, '#ffff00');
    r.text(`${Math.round(this.hero.x / TILE)}`, 4, 30, '#ffffff');
  }
}
