// Kontrola levelů: každý hotový level musí mít platnou mapu, start, cíl a přesně 42 penízků.
// Použití: node tools/validate-levels.mjs
import { LEVELS } from '../src/levels/index.js';
import { checkLevel, parseLevel } from '../src/levels/parse.js';
import { COINS_PER_LEVEL } from '../src/config.js';

let failed = false;
for (const level of LEVELS) {
  if (!level.ready) {
    console.log(`·  ${level.id}: připravujeme (přeskočeno)`);
    continue;
  }
  const problems = checkLevel(level, COINS_PER_LEVEL);
  if (problems.length) {
    failed = true;
    console.log(`✗  ${level.id}:`);
    for (const p of problems) console.log(`     ${p}`);
  } else {
    const p = parseLevel(level);
    const cars = p.spawns.filter((s) => s.type === 'car').length;
    console.log(`✓  ${level.id}: ${p.cols} dlaždic, ${p.coinTotal} penízků, ${cars} aut, ${p.sections.length} úseků`);
  }
}
process.exit(failed ? 1 : 0);
