// Převod veškeré grafiky (PixelBuffer) na canvasy. Volá se jednou při startu,
// grafika levelu (dlaždice, pozadí) při spuštění levelu.
import { toCanvas } from './engine/renderer.js';
import { PixelBuffer, fromRows } from './engine/pixels.js';
import { buildHero } from './art/hero.js';
import { PORTRAIT } from './art/portrait.js';
import {
  buildCoinFrames, buildCrateFrames, buildCrateUsed, buildPowerups, buildHearts,
  buildIcons, buildTouchButtons, buildParticles,
} from './art/items.js';
import { buildCar, CAR_KEYS } from './art/cars.js';
import { buildPeople, buildHelpers } from './art/people.js';
import {
  buildCheckpoint, buildGatehouse, buildBarrier, buildTires, buildConveyor, buildLift,
  buildGirder, buildPallet, buildCone, buildRoadSign, buildLamp, buildBush, buildFence, buildTree,
  buildStageBanner,
} from './art/props.js';
import { groundTile, solidBlock } from './art/tiles.js';
import { buildBackdrop } from './art/backdrops.js';
import { buildLogo } from './art/logo.js';
import {
  TILE_GROUND, TILE_BLOCK, TILE_PLATFORM, TILE_PALLET, SOLID,
} from './levels/legend.js';
import { TILE } from './config.js';
import { drawText } from './engine/font.js';

const C = toCanvas;
const mapC = (arr) => arr.map(C);
const mapObj = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)]));

/** Jednotlivé kroky načítání (kvůli ukazateli „nabíjení baterky“). */
export function assetTasks(assets) {
  return [
    () => { assets.hero = { 2026: mapObj(buildHero(2026), mapC) }; },
    () => { assets.portrait = C(fromRows(PORTRAIT.rows, PORTRAIT.palette)); },
    () => {
      assets.coin = mapC(buildCoinFrames());
      assets.crate = mapC(buildCrateFrames());
      assets.crateUsed = C(buildCrateUsed());
      assets.powerups = mapObj(buildPowerups(), C);
      assets.hearts = mapObj(buildHearts(), C);
      assets.icons = mapObj(buildIcons(), C);
      assets.touch = mapObj(buildTouchButtons(), C);
      assets.particles = mapObj(buildParticles(), C);
    },
    () => {
      assets.cars = Object.fromEntries(CAR_KEYS.map((k) => {
        const c = buildCar(k);
        const conv = (d) => ({ drive: mapC(d.drive), wreck: C(d.wreck) });
        return [k, { right: conv(c.right), left: conv(c.left), w: c.w, h: c.h }];
      }));
    },
    () => {
      assets.people = buildPeople().map((p) => mapObj(p, C));
      assets.helpers = buildHelpers().map((p) => mapObj(p, C)); // kolegové ze Solidarity v modrých bundách
    },
    () => {
      const cp = buildCheckpoint();
      const bar = buildBarrier();
      assets.checkpoint = mapObj(cp, C);
      assets.gatehouse = C(buildGatehouse());
      assets.barrier = { frames: mapC(bar.frames), post: C(bar.post), pivotY: bar.pivotY };
      assets.tires = mapC(buildTires());
      assets.conveyor = mapC(buildConveyor());
      assets.lift = C(buildLift());
      assets.stageBanner = C(buildStageBanner());
    },
    () => {
      const logo = buildLogo();
      assets.logo = mapObj(logo, C);
      // bílá silueta loga pro odlesk
      const shine = logo.povsik.clone();
      for (let i = 0; i < shine.data.length; i += 4) if (shine.data[i + 3]) shine.data.set([255, 255, 255], i);
      assets.logoShine = C(shine);
    },
  ];
}

// ── Grafika konkrétního levelu ───────────────────────────────────────────────
/** Nápis vyrytý do hlíny: tmavá rýha a světlá písmena (velkými, písmo nemá malá). */
function engrave(layer, { text, col, row }) {
  const x = col * TILE + 2, y = row * TILE - 1;
  drawText(layer, text, x + 1, y + 1, '#3e2614');
  drawText(layer, text, x, y, '#f2dcae');
}

const DECOR_BUILDERS = {
  cone: buildCone, roadSign: buildRoadSign, lamp: buildLamp, bush: () => buildBush(3), fence: buildFence, tree: () => buildTree(7),
};

/** Předkreslí dlaždice + ozdoby do jednoho obrázku a postaví pozadí. */
export function buildLevelGraphics(parsed) {
  const { cols, rows, grid, themeOf } = parsed;
  const layer = new PixelBuffer(cols * TILE, rows * TILE);
  const decorCache = {};
  // ozdoby za terénem (stojí spodní hranou na zemi)
  for (const d of parsed.decor) {
    const img = decorCache[d.kind] || (decorCache[d.kind] = DECOR_BUILDERS[d.kind]());
    layer.blit(img, d.x + Math.round((TILE - img.w) / 2) + (d.kind === 'roadSign' ? img.w / 2 - 8 : 0), d.y + TILE - img.h);
  }
  const girder = buildGirder();
  const pallet = buildPallet();
  const at = (tx, ty) => (tx < 0 || tx >= cols || ty < 0 || ty >= rows ? -1 : grid[ty * cols + tx]);
  const solidAt = (tx, ty) => { const t = at(tx, ty); return t === -1 ? true : SOLID.has(t); };
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    const t = at(tx, ty);
    const x = tx * TILE, y = ty * TILE;
    if (t === TILE_GROUND) {
      layer.blit(groundTile(themeOf[tx], {
        top: !solidAt(tx, ty - 1) && ty > 0, left: !solidAt(tx - 1, ty), right: !solidAt(tx + 1, ty), tx, ty,
      }), x, y);
    } else if (t === TILE_BLOCK) {
      layer.blit(solidBlock(themeOf[tx], tx, ty), x, y);
    } else if (t === TILE_PLATFORM) {
      layer.blit(girder, x, y);
    } else if (t === TILE_PALLET) {
      layer.blit(pallet, x, y);
    }
  }
  if (parsed.groundText) engrave(layer, parsed.groundText);
  const { chimney, ...layers } = buildBackdrop(parsed.sections, parsed.width);
  return {
    tiles: C(layer),
    backdrop: {
      ...mapObj(layers, (v) => (Array.isArray(v) ? mapC(v) : C(v))),
      chimney: chimney && { x: chimney.x, y: chimney.y, green: C(chimney.green), blue: C(chimney.blue) },
    },
  };
}
