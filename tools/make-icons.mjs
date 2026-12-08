// Vygeneruje icon.png (ikona na plochu) a og.png (náhled při sdílení odkazu).
// Použití: node tools/make-icons.mjs
import { PixelBuffer, fromRows } from '../src/engine/pixels.js';
import { PORTRAIT } from '../src/art/portrait.js';
import { buildLogo } from '../src/art/logo.js';
import { buildSky, buildHills } from '../src/art/backdrops.js';
import { writePng } from './png.mjs';

const portrait = fromRows(PORTRAIT.rows, PORTRAIT.palette);

// Ikona 96×96 (uloží se 2× = 192×192)
const icon = new PixelBuffer(96, 96);
icon.fillRect(0, 0, 96, 96, '#ffd547');
icon.fillRect(3, 3, 90, 90, '#1c1630');
icon.fillRect(3, 60, 90, 33, '#2f5fb0');
icon.blit(portrait, Math.round(48 - portrait.w / 2), 96 - 3 - portrait.h);
writePng('icon.png', 96, 96, icon.data, 2);

// Náhled pro sdílení 600×315 (uloží se 2× = 1200×630)
const W = 600, H = 315;
const og = new PixelBuffer(W, H);
const sky = buildSky('day', W);
og.blit(sky, 0, 0);
const hills = buildHills(512);
og.blit(hills, 0, H - 270);
og.blit(hills, 512, H - 270);
const logo = buildLogo();
og.blit(logo.super, 300 - Math.round(logo.super.w / 2) - 40, 40);
og.blit(logo.povsik, 300 - Math.round(logo.povsik.w / 2), 70);
og.fillRect(300 - portrait.w / 2 - 4, 160, portrait.w + 8, portrait.h + 8, '#ffd547');
og.fillRect(300 - portrait.w / 2 - 2, 162, portrait.w + 4, portrait.h + 4, '#1c1630');
og.blit(portrait, 300 - portrait.w / 2, 164);
writePng('og.png', W, H, og.data, 2);
console.log('icon.png, og.png');
