// Vyrenderuje grafiku hry do PNG ve složce preview/ (ke kontrole bez prohlížeče).
// Použití: node tools/sprite-preview.mjs [hero|all]
import { mkdirSync } from 'node:fs';
import { PixelBuffer } from '../src/engine/pixels.js';
import { writePng } from './png.mjs';
import { buildHero } from '../src/art/hero.js';

mkdirSync('preview', { recursive: true });

/** Poskládá buffery do řádků na pozadí a uloží. */
export function sheet(name, rowsOfBuffers, { scale = 6, bg = '#7ec8f0', gap = 4 } = {}) {
  const w = Math.max(...rowsOfBuffers.map((r) => r.reduce((s, b) => s + b.w + gap, gap)));
  const h = rowsOfBuffers.reduce((s, r) => s + Math.max(...r.map((b) => b.h)) + gap, gap);
  const out = new PixelBuffer(w, h);
  out.fillRect(0, 0, w, h, bg);
  let y = gap;
  for (const r of rowsOfBuffers) {
    let x = gap;
    for (const b of r) { out.blit(b, x, y); x += b.w + gap; }
    y += Math.max(...r.map((b) => b.h)) + gap;
  }
  writePng(`preview/${name}.png`, w, h, out.data, scale);
  console.log(`preview/${name}.png`);
}

const what = process.argv[2] || 'all';
if (what === 'hero' || what === 'all') {
  const hero = buildHero(2026);
  sheet('hero-2026', Object.values(hero));
}

if (what === 'items' || what === 'all') {
  const it = await import('../src/art/items.js');
  const pu = it.buildPowerups();
  const h = it.buildHearts();
  const ic = it.buildIcons();
  const tb = it.buildTouchButtons();
  sheet('items', [
    it.buildCoinFrames(),
    [...it.buildCrateFrames(), it.buildCrateUsed()],
    [pu.battery, pu.contract, pu.solidarity, h.full, h.empty, ic.pause, ic.soundOn, ic.soundOff],
    [tb.left, tb.right, tb.jump],
  ], { scale: 8, bg: '#5a8fc8' });
}

if (what === 'cars' || what === 'all') {
  const c = await import('../src/art/cars.js');
  sheet('cars', c.CAR_KEYS.map((k) => { const s = c.buildCar(k); return [s.right.drive[0], s.right.drive[1], s.right.wreck, s.left.drive[0], s.left.wreck]; }), { scale: 6, bg: '#7ec8f0' });
}

if (what === 'props' || what === 'all') {
  const pr = await import('../src/art/props.js');
  const pe = await import('../src/art/people.js');
  const cp = pr.buildCheckpoint();
  const bar = pr.buildBarrier();
  sheet('props', [
    [cp.off, cp.punch, cp.on, pr.buildGatehouse(), bar.post, bar.frames[0], bar.frames[4], bar.frames[7]],
    [...pr.buildTires(), ...pr.buildConveyor(), pr.buildLift(), pr.buildGirder(), pr.buildPallet(), pr.buildCone(), pr.buildRoadSign()],
    [pr.buildLamp(), pr.buildBush(), pr.buildFence(), pr.buildTree(), pr.buildStageBanner()],
    ...pe.buildPeople().map((p) => Object.values(p)),
    pe.buildHelpers().map((p) => p.run0), // kolegové ze Solidarity v modrých bundách
  ], { scale: 5, bg: '#7ec8f0' });
}

if (what === 'backdrop' || what === 'all') {
  const bd = await import('../src/art/backdrops.js');
  const sections = [
    { x0: 0, x1: 800, backdrop: 'praha' }, { x0: 800, x1: 1760, backdrop: 'd10' },
    { x0: 1760, x1: 2720, backdrop: 'mb' }, { x0: 2720, x1: 3520, backdrop: 'skoda' }, { x0: 3520, x1: 4000, backdrop: 'kovo' },
  ];
  const B = bd.buildBackdrop(sections, 4000);
  const shots = [];
  for (const cam of [0, 1100, 2000, 2900, 3520]) {
    const W = 480, out = new PixelBuffer(W, 270);
    out.blit(cam > 3000 ? B.skyGolden : B.skyDay, 0, 0);
    const blitPar = (src, f, tile = false) => {
      const off = Math.round(cam * f);
      for (let x = 0; x < W; x++) {
        const sx = tile ? (x + off) % src.w : x + off;
        if (sx < 0 || sx >= src.w) continue;
        for (let y = 0; y < 270; y++) {
          const i = (y * src.w + sx) * 4;
          if (src.data[i + 3]) out.set(x, y, [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3]]);
        }
      }
    };
    out.blit(B.clouds[0], 40, 30); out.blit(B.clouds[2], 260, 60); out.blit(B.clouds[1], 400, 20);
    blitPar(B.hills, bd.HILLS_FACTOR, true);
    blitPar(B.far, bd.FAR_FACTOR);
    blitPar(B.near, bd.NEAR_FACTOR);
    out.fillRect(0, 224, W, 46, '#6a4a30');
    shots.push([out]);
  }
  sheet('backdrop', shots, { scale: 2, bg: '#000' });
}

if (what === 'logo' || what === 'all') {
  const { buildLogo } = await import('../src/art/logo.js');
  const l = buildLogo();
  sheet('logo', [[l.super], [l.povsik]], { scale: 3, bg: '#3a86dc' });
}
