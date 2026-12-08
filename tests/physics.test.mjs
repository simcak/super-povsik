// Testy fyziky: dopad na zem, jednosměrné plošiny, zdi, náraz hlavou.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TileMap, moveAndCollide } from '../src/engine/physics.js';
import { parseLevel, LEVEL_ROWS } from '../src/levels/parse.js';

function map(rowsTop) {
  const rows = Array.from({ length: LEVEL_ROWS }, () => '........');
  rowsTop.forEach(([i, r]) => { rows[i] = r; });
  const p = parseLevel({ id: 't', sections: [{ name: 't', theme: 'park', backdrop: 'praha', rows }] });
  return new TileMap(p);
}

const body = (x, y, vx = 0, vy = 0) => ({ x, y, w: 12, h: 30, vx, vy });

test('padající těleso dopadne na zem', () => {
  const m = map([[14, '########']]);
  const b = body(20, 180, 0, 400);
  let landed = false;
  for (let i = 0; i < 30; i++) {
    const info = moveAndCollide(b, m, 1 / 60);
    if (info.down) { landed = true; break; }
    b.vy = 400;
  }
  assert.ok(landed);
  assert.equal(b.y + b.h, 14 * 16);
});

test('plošina (=) drží shora, ale zespodu se dá proskočit', () => {
  const m = map([[10, '..====..']]);
  const fromAbove = body(40, 160 - 30 - 2, 0, 300);
  const info = moveAndCollide(fromAbove, m, 1 / 60);
  assert.ok(info.down);
  assert.equal(fromAbove.y + fromAbove.h, 160);
  const fromBelow = body(40, 170, 0, -400);
  const info2 = moveAndCollide(fromBelow, m, 1 / 60);
  assert.ok(!info2.up);
  assert.ok(fromBelow.y < 170);
});

test('zeď zastaví pohyb do strany', () => {
  const m = map([[12, '....X...'], [13, '....X...']]);
  const b = body(48, 13 * 16 + 16 - 30 + 0, 300, 0);
  b.h = 20;
  b.y = 12 * 16 + 4;
  const info = moveAndCollide(b, m, 1 / 30);
  assert.ok(info.right);
  assert.equal(b.x + b.w, 64);
});

test('náraz hlavou do bedny nahlásí dlaždici', () => {
  const m = map([[8, '...$....']]);
  const b = body(50, 9 * 16 + 2, 0, -400);
  const info = moveAndCollide(b, m, 1 / 60);
  assert.ok(info.up);
  assert.deepEqual(info.headHits, [{ tx: 3, ty: 8 }]);
});

test('korekce rohu: hlava se sveze z kraje bloku', () => {
  const m = map([[8, '...X....']]);
  // tělo zasahuje do bloku jen 2 px zprava
  const b = body(4 * 16 - 2, 9 * 16 + 1, 0, -400);
  const info = moveAndCollide(b, m, 1 / 60, { cornerCorrection: 5 });
  assert.ok(!info.up);
  assert.equal(b.x, 4 * 16);
});
