// Legenda znaků v mapách levelů. Jeden znak = jedna dlaždice 16×16 px.
// Mapa má 17 řádků; země je obvykle na řádcích 14–16.
//
//   .  prázdno               #  země (vzhled podle tématu úseku)
//   X  pevný blok            =  plošina (dá se proskočit zespodu)
//   o  penízek               $  bedna KOVO s penízkem
//   E  bedna s Baterkou      K  bedna s Kolektivní smlouvou
//   L  bedna se Solidaritou  T  pneumatiky (trampolína)
//   >  montážní pás doprava  <  montážní pás doleva
//   ^  zvedací plošina       S  palety (pódium ve finále)
//   C  píchačky (checkpoint) @  start Povšíka
//   G  8. brána se závorou (cíl)
//   w  člověk v davu (čeká na penízky)
//   Auta čínské konkurence (skokem shora se zničí):
//   1  电车 elektroauto   2  出口 export   3  一万元 za 10 000 jüanů (poskakuje)   4  快充 rychlonabíjení (vyrazí)
//   !  kužel (ozdoba)   Y  cedule Mladá Boleslav   l  lampa   b  keř   f  plot   t  strom

export const TILE_EMPTY = 0;
export const TILE_GROUND = 1;
export const TILE_BLOCK = 2;
export const TILE_PLATFORM = 3; // jednosměrná
export const TILE_CRATE = 4;
export const TILE_TIRES = 5;
export const TILE_CONVEYOR_R = 6;
export const TILE_CONVEYOR_L = 7;
export const TILE_PALLET = 8;

/** Které dlaždice jsou pevné ze všech stran. */
export const SOLID = new Set([TILE_GROUND, TILE_BLOCK, TILE_CRATE, TILE_TIRES, TILE_CONVEYOR_R, TILE_CONVEYOR_L, TILE_PALLET]);

export const LEGEND = {
  '.': null,
  ' ': null,
  '#': { tile: TILE_GROUND },
  X: { tile: TILE_BLOCK },
  '=': { tile: TILE_PLATFORM },
  o: { spawn: 'coin' },
  $: { tile: TILE_CRATE, content: 'coin' },
  E: { tile: TILE_CRATE, content: 'battery' },
  K: { tile: TILE_CRATE, content: 'contract' },
  L: { tile: TILE_CRATE, content: 'solidarity' },
  T: { tile: TILE_TIRES },
  '>': { tile: TILE_CONVEYOR_R },
  '<': { tile: TILE_CONVEYOR_L },
  S: { tile: TILE_PALLET },
  '^': { spawn: 'lift' },
  C: { spawn: 'checkpoint' },
  '@': { spawn: 'start' },
  G: { spawn: 'goal' },
  w: { spawn: 'person' },
  1: { spawn: 'car', kind: 'ev' },
  2: { spawn: 'car', kind: 'export' },
  3: { spawn: 'car', kind: 'cheap' },
  4: { spawn: 'car', kind: 'charger' },
  '!': { decor: 'cone' },
  Y: { decor: 'roadSign' },
  l: { decor: 'lamp' },
  b: { decor: 'bush' },
  f: { decor: 'fence' },
  t: { decor: 'tree' },
};
