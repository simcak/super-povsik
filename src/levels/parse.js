// Převod textové mapy levelu na data pro hru. Nezávislé na prohlížeči (testuje se v Node).
import { LEGEND, TILE_CRATE } from './legend.js';
import { TILE } from '../config.js';

export const LEVEL_ROWS = 17;

/** Chyba v mapě levelu se srozumitelnou zprávou (kde a co je špatně). */
export class LevelError extends Error {}

/**
 * Spojí úseky levelu vedle sebe a vytáhne z nich dlaždice, objekty a ozdoby.
 * Vrací { cols, rows, width, height, grid, crates, spawns, decor, sections, start, goal, coinTotal, groundText }.
 */
export function parseLevel(level) {
  if (!level.sections?.length) throw new LevelError(`Level „${level.id}“ nemá žádné úseky.`);
  const rows = LEVEL_ROWS;
  const sections = [];
  let cols = 0;
  for (const [si, s] of level.sections.entries()) {
    const name = s.name || `úsek ${si + 1}`;
    if (s.rows.length !== rows) throw new LevelError(`Level „${level.id}“, ${name}: má ${s.rows.length} řádků, musí mít ${rows}.`);
    const w = s.rows[0].length;
    s.rows.forEach((r, ri) => {
      if (r.length !== w) throw new LevelError(`Level „${level.id}“, ${name}, řádek ${ri}: délka ${r.length}, čekáno ${w}.`);
    });
    sections.push({ name, theme: s.theme, backdrop: s.backdrop, col0: cols, cols: w, x0: cols * TILE, x1: (cols + w) * TILE });
    cols += w;
  }

  const grid = new Uint8Array(cols * rows);
  const themeOf = new Array(cols);
  const crates = new Map(); // index dlaždice → obsah
  const spawns = [];
  const decor = [];
  let start = null, goal = null, coinTotal = 0;

  for (const sec of sections) {
    const src = level.sections[sections.indexOf(sec)];
    for (let c = 0; c < sec.cols; c++) themeOf[sec.col0 + c] = sec.theme;
    src.rows.forEach((row, ty) => {
      [...row].forEach((ch, c) => {
        const tx = sec.col0 + c;
        if (!(ch in LEGEND)) throw new LevelError(`Level „${level.id}“, ${sec.name}, řádek ${ty}, sloupec ${c}: neznámý znak „${ch}“.`);
        const def = LEGEND[ch];
        if (!def) return;
        const x = tx * TILE, y = ty * TILE;
        if (def.tile) {
          grid[ty * cols + tx] = def.tile;
          if (def.tile === TILE_CRATE) {
            crates.set(ty * cols + tx, def.content);
            if (def.content === 'coin') coinTotal++;
          }
        }
        if (def.decor) decor.push({ kind: def.decor, x, y, tx, ty });
        if (def.spawn === 'start') start = { x, y };
        else if (def.spawn === 'goal') goal = { x, y };
        else if (def.spawn) {
          spawns.push({ type: def.spawn, kind: def.kind, x, y, tx, ty, section: sec.name });
          if (def.spawn === 'coin') coinTotal++;
        }
      });
    });
  }

  return {
    id: level.id,
    cols,
    rows,
    width: cols * TILE,
    height: rows * TILE,
    grid,
    themeOf,
    crates,
    spawns,
    decor,
    sections,
    start,
    goal,
    coinTotal,
    groundText: level.groundText || null, // { text, col, row } – nápis vyrytý do hlíny
  };
}

/** Kontrola hratelného levelu – vrací seznam problémů (prázdný = v pořádku). */
export function checkLevel(level, coinsRequired) {
  const problems = [];
  let p;
  try {
    p = parseLevel(level);
  } catch (e) {
    return [e.message];
  }
  if (!p.start) problems.push(`Level „${level.id}“ nemá start (@).`);
  if (!p.goal) problems.push(`Level „${level.id}“ nemá cíl (G).`);
  if (p.coinTotal !== coinsRequired) problems.push(`Level „${level.id}“ má ${p.coinTotal} penízků, musí mít přesně ${coinsRequired}.`);
  if (p.start && p.goal && p.goal.x <= p.start.x) problems.push(`Level „${level.id}“: cíl musí být vpravo od startu.`);
  if (level.finale === 'coins-crowd' && !p.spawns.some((s) => s.type === 'person')) problems.push(`Level „${level.id}“: finále potřebuje dav (w).`);
  return problems;
}
