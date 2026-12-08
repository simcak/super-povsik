// Fyzika: obdélníky (AABB) proti mřížce dlaždic a proti pohyblivým plošinám.
// Nezávislé na prohlížeči – testuje se v Node (tests/physics.test.mjs).
import { TILE } from '../config.js';
import { SOLID, TILE_PLATFORM } from '../levels/legend.js';

const EPS = 0.001;

export class TileMap {
  constructor(parsed) {
    this.cols = parsed.cols;
    this.rows = parsed.rows;
    this.grid = parsed.grid;
    this.width = parsed.width;
    this.height = parsed.height;
  }

  /** Kód dlaždice; mimo mapu vlevo/vpravo je zeď, nahoře a dole prázdno. */
  at(tx, ty) {
    if (tx < 0 || tx >= this.cols) return -1;
    if (ty < 0 || ty >= this.rows) return 0;
    return this.grid[ty * this.cols + tx];
  }

  solid(tx, ty) {
    const t = this.at(tx, ty);
    return t === -1 || SOLID.has(t);
  }

  oneWay(tx, ty) {
    return this.at(tx, ty) === TILE_PLATFORM;
  }
}

export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * Posune těleso o rychlost × dt a vyřeší kolize. Těleso: { x, y, w, h, vx, vy }.
 * platforms: [{ x, y, w, h }] – shora pevné plošiny (zaparkovaná auta, zvedací plošina).
 * cornerCorrection: o kolik px se smí hlava „svézt“ z hrany bloku.
 * Vrací { left, right, up, down, groundTile, groundTx, groundTy, platform, headHits: [{tx, ty}] }.
 */
export function moveAndCollide(body, map, dt, { platforms = [], cornerCorrection = 0 } = {}) {
  const info = { left: false, right: false, up: false, down: false, groundTile: 0, groundTx: 0, groundTy: 0, platform: null, headHits: [] };

  // ── osa X ──
  body.x += body.vx * dt;
  const top = Math.floor((body.y + EPS) / TILE);
  const bottom = Math.floor((body.y + body.h - EPS) / TILE);
  if (body.vx > 0) {
    const tx = Math.floor((body.x + body.w - EPS) / TILE);
    for (let ty = top; ty <= bottom; ty++) {
      if (map.solid(tx, ty)) {
        body.x = tx * TILE - body.w;
        body.vx = 0;
        info.right = true;
        break;
      }
    }
  } else if (body.vx < 0) {
    const tx = Math.floor((body.x + EPS) / TILE);
    for (let ty = top; ty <= bottom; ty++) {
      if (map.solid(tx, ty)) {
        body.x = (tx + 1) * TILE;
        body.vx = 0;
        info.left = true;
        break;
      }
    }
  }

  // ── osa Y ──
  const prevBottom = body.y + body.h;
  body.y += body.vy * dt;
  const left = Math.floor((body.x + EPS) / TILE);
  const right = Math.floor((body.x + body.w - EPS) / TILE);

  if (body.vy >= 0) {
    // Pohyblivá plošina má přednost před zemí ve stejné výšce (nebo níž): zvedací plošina
    // stojí dole v úrovni země a musí postavu vzít s sebou, až se rozjede.
    let platform = null;
    for (const p of platforms) {
      if (body.x + body.w > p.x + 1 && body.x < p.x + p.w - 1 && prevBottom <= p.y + 0.5 + Math.abs(p.dy || 0) && body.y + body.h >= p.y) {
        if (!platform || p.y < platform.y) platform = p;
      }
    }
    const ty = Math.floor((body.y + body.h - EPS) / TILE);
    const tileTop = ty * TILE;
    for (let tx = left; tx <= right && !(platform && platform.y <= tileTop + 0.5); tx++) {
      const hitSolid = map.solid(tx, ty) && map.at(tx, ty) !== -1;
      const hitOneWay = map.oneWay(tx, ty) && prevBottom <= tileTop + 0.5;
      if (hitSolid || hitOneWay) {
        body.y = tileTop - body.h;
        body.vy = 0;
        info.down = true;
        info.groundTile = map.at(tx, ty);
        info.groundTx = tx;
        info.groundTy = ty;
        // preferuj dlaždici pod středem (pro trampolínu a pás)
        const mid = Math.floor((body.x + body.w / 2) / TILE);
        if (mid !== tx && (map.solid(mid, ty) || map.oneWay(mid, ty))) {
          info.groundTile = map.at(mid, ty);
          info.groundTx = mid;
        }
        break;
      }
    }
    if (!info.down && platform) {
      body.y = platform.y - body.h;
      body.vy = 0;
      info.down = true;
      info.platform = platform;
    }
  } else {
    const ty = Math.floor((body.y + EPS) / TILE);
    const hits = [];
    for (let tx = left; tx <= right; tx++) if (map.solid(tx, ty) && map.at(tx, ty) !== -1) hits.push(tx);
    if (hits.length) {
      // korekce rohu: hlava zavadí jen o kraj bloku → posunout do strany místo nárazu
      let corrected = false;
      if (cornerCorrection > 0 && hits.length === 1) {
        const tx = hits[0];
        const overlapRight = body.x + body.w - tx * TILE; // tělo zasahuje zleva do bloku
        const overlapLeft = (tx + 1) * TILE - body.x; // tělo zasahuje zprava
        if (tx === left && overlapLeft <= cornerCorrection && !map.solid(tx + 1, ty)) {
          body.x = (tx + 1) * TILE;
          corrected = true;
        } else if (tx === right && overlapRight <= cornerCorrection && !map.solid(tx - 1, ty)) {
          body.x = tx * TILE - body.w;
          corrected = true;
        }
      }
      if (!corrected) {
        body.y = (ty + 1) * TILE;
        body.vy = 0;
        info.up = true;
        // naráží hlavou hlavně do bloku pod středem
        const mid = Math.floor((body.x + body.w / 2) / TILE);
        const main = hits.includes(mid) ? mid : hits[0];
        info.headHits.push({ tx: main, ty });
      }
    }
  }
  return info;
}

/** Je pod tělesem (o pixel níž) pevná zem? */
export function groundBelow(body, map) {
  const ty = Math.floor((body.y + body.h + 1) / TILE);
  const l = Math.floor((body.x + EPS) / TILE), r = Math.floor((body.x + body.w - EPS) / TILE);
  for (let tx = l; tx <= r; tx++) if (map.solid(tx, ty) || map.oneWay(tx, ty)) return true;
  return false;
}
