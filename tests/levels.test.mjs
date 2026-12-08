// Testy levelů: mapy jdou načíst a hotové levely splňují pravidla hry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels/index.js';
import { parseLevel, checkLevel, LevelError, LEVEL_ROWS } from '../src/levels/parse.js';
import { COINS_PER_LEVEL } from '../src/config.js';

test('každý hotový level je v pořádku (42 penízků, start, cíl, dav)', () => {
  for (const lvl of LEVELS.filter((l) => l.ready)) {
    assert.deepEqual(checkLevel(lvl, COINS_PER_LEVEL), [], lvl.id);
  }
});

test('level 1 má úseky v pořadí Praha → D10 → Boleslav → Škoda → KOVO', () => {
  const p = parseLevel(LEVELS[0]);
  assert.deepEqual(p.sections.map((s) => s.backdrop), ['praha', 'd10', 'mb', 'skoda', 'kovo']);
  assert.equal(p.rows, LEVEL_ROWS);
  assert.ok(p.spawns.filter((s) => s.type === 'car').length >= 8);
});

test('všechny levely mají metadata pro cestu časem', () => {
  for (const lvl of LEVELS) {
    for (const key of ['id', 'year', 'place', 'tagline', 'type', 'finale']) assert.ok(lvl[key], `${lvl.id}.${key}`);
  }
});

const tiny = (rows) => ({ id: 'test', sections: [{ name: 'a', theme: 'park', backdrop: 'praha', rows }] });
const blank = () => Array.from({ length: LEVEL_ROWS }, () => '....');

test('neznámý znak v mapě = srozumitelná chyba', () => {
  const rows = blank();
  rows[3] = '..Q.';
  assert.throws(() => parseLevel(tiny(rows)), (e) => e instanceof LevelError && /neznámý znak „Q“/.test(e.message));
});

test('řádek jiné délky = srozumitelná chyba', () => {
  const rows = blank();
  rows[5] = '.....';
  assert.throws(() => parseLevel(tiny(rows)), /řádek 5/);
});

test('penízky v bednách se počítají do 42', () => {
  const rows = blank();
  rows[10] = '$o..';
  assert.equal(parseLevel(tiny(rows)).coinTotal, 2);
});
