// Všechna nastavení hry na jednom místě. Měň čísla tady, ne v kódu.

export const GAME_TITLE = 'Super Povšík';

// Obrazovka (herní pixely). Výška je pevná, šířka se přizpůsobí displeji.
export const VIEW_H = 270;
export const VIEW_W_MIN = 400;
export const VIEW_W_MAX = 640;
export const VIEW_W_NOMINAL = 480;
export const DPR_MAX = 2; // vyšší = ostřejší, ale náročnější na výkon telefonu

export const TILE = 16;
export const STEP = 1 / 60; // pevný krok fyziky

// Pravidla
export const COINS_PER_LEVEL = 42;
export const MAX_HEARTS = 3;
export const INVULNERABLE_TIME = 1.6; // s po zásahu

// Fyzika postavy (pixely, sekundy)
export const PHYS = {
  gravity: 1400,
  fallGravityMul: 1.5, // padá rychleji, než stoupá (lepší pocit)
  apexGravityMul: 0.6, // krátké „viset“ ve vrcholu skoku, když držíš skok
  apexSpeed: 70,
  maxFall: 430,
  runSpeed: 130,
  boostSpeed: 185, // s baterkou
  accel: 950,
  airAccel: 720,
  decel: 1300,
  turnAccel: 1900,
  jumpVel: 430,
  jumpCut: 0.5, // pustíš skok dřív = nižší skok
  airJumps: 1, // dvojskok: kolikrát jde skočit ve vzduchu
  doubleJumpVel: 390,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  stompBounce: 250,
  stompBounceHeld: 400,
  trampolineVel: 600,
  knockbackX: 140,
  knockbackY: 220,
  cornerCorrection: 5, // px, o kolik se hlava „sveze“ z rohu bedny
};

// Vylepšení (hodnoty Povšíka v automobilovém kabátě)
export const POWERUPS = {
  battery: { duration: 8 }, // Nabito! rychlost + auta se ničí dotykem
  contract: {}, // Kolektivní smlouva – pohltí jeden zásah
  solidarity: { duration: 10, magnetRadius: 110 }, // kolegové přitahují penízky
};

// Kamera
export const CAMERA = {
  lookAhead: 36,
  smoothing: 6, // vyšší = rychleji dotahuje
};

// Finále: hod penízky do davu
export const FINALE = {
  firstInterval: 0.24,
  lastInterval: 0.07,
  flightTime: 0.75,
};
