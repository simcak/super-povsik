// Pořadí levelů = cesta časem od současnosti do minulosti.
// Nový level: vytvoř soubor podle 01-soucasnost.js a přidej ho sem.
import soucasnost from './01-soucasnost.js';
import devadesatky from './02-devadesatky.js';
import jesterka from './03-jesterka.js';
import vojna from './04-vojna.js';

export const LEVELS = [soucasnost, devadesatky, jesterka, vojna];

export function levelById(id) {
  return LEVELS.find((l) => l.id === id);
}
