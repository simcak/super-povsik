// Zvukové efekty a hudba (vše vlastní, generované). Noty: 'C5:2' = nota C5 na 2 šestnáctiny,
// '-:4' = pauza. Bicí: k = kopák, s = virbl, h = činel.

export const SFX = {
  jump: (a, t) => a.tone({ wave: 'pulse25', f: 280, f2: 620, t, dur: 0.13, vol: 0.18 }),
  // dvojskok: vyšší a kratší „hop“ + šustnutí
  jump2: (a, t) => {
    a.tone({ wave: 'pulse12', f: 520, f2: 1150, t, dur: 0.11, vol: 0.15 });
    a.noise({ t, dur: 0.08, vol: 0.06, freq: 3000, q: 0.7 });
  },
  land: (a, t) => a.noise({ t, dur: 0.05, vol: 0.12, freq: 500 }),
  // penízek: zvonivý trojzvuk
  coin: (a, t, o = {}) => {
    const k = Math.pow(2, (o.combo || 0) / 24);
    [1047, 1319, 1568].forEach((f, i) => a.tone({ wave: 'pulse12', f: f * k, t: t + i * 0.035, dur: 0.12, vol: 0.14 }));
  },
  // zničení auta: plechový náraz, cinknutí skla a padající tón
  smash: (a, t) => {
    a.noise({ t, dur: 0.18, vol: 0.32, freq: 900, q: 0.8 });
    a.tone({ wave: 'triangle', f: 180, f2: 60, t, dur: 0.22, vol: 0.4 });
    a.noise({ t: t + 0.04, dur: 0.12, vol: 0.1, freq: 6500, q: 2 });
    a.tone({ wave: 'pulse25', f: 660, f2: 110, t: t + 0.05, dur: 0.35, vol: 0.12 });
  },
  bump: (a, t) => a.tone({ wave: 'triangle', f: 160, f2: 80, t, dur: 0.1, vol: 0.4 }),
  crate: (a, t) => {
    a.tone({ wave: 'triangle', f: 160, f2: 90, t, dur: 0.08, vol: 0.4 });
    a.tone({ wave: 'pulse25', f: 523, f2: 1046, t: t + 0.04, dur: 0.12, vol: 0.14 });
  },
  powerup: (a, t) => {
    ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => {
      const f = 261.63 * Math.pow(2, ({ C5: 12, E5: 16, G5: 19, C6: 24, E6: 28, G6: 31 })[n] / 12);
      a.tone({ wave: 'pulse25', f, t: t + i * 0.05, dur: 0.1, vol: 0.15 });
    });
  },
  battery: (a, t) => {
    a.tone({ wave: 'sawtooth', f: 180, f2: 1400, t, dur: 0.25, vol: 0.1 });
    a.noise({ t, dur: 0.2, vol: 0.08, freq: 6000 });
  },
  hurt: (a, t) => a.tone({ wave: 'pulse50', f: 440, f2: 150, t, dur: 0.32, vol: 0.18 }),
  shield: (a, t) => {
    a.noise({ t, dur: 0.18, vol: 0.18, freq: 2500 });
    a.tone({ wave: 'triangle', f: 900, f2: 300, t, dur: 0.25, vol: 0.25 });
  },
  checkpoint: (a, t) => {
    a.noise({ t, dur: 0.03, vol: 0.3, freq: 2000, q: 3 });
    a.tone({ wave: 'pulse12', f: 1568, t: t + 0.06, dur: 0.18, vol: 0.14 });
    a.tone({ wave: 'pulse12', f: 2093, t: t + 0.14, dur: 0.22, vol: 0.12 });
  },
  tires: (a, t) => a.tone({ wave: 'triangle', f: 140, f2: 560, t, dur: 0.28, vol: 0.4 }),
  throw: (a, t) => a.noise({ t, dur: 0.1, vol: 0.08, freq: 1200, q: 0.6 }),
  catch: (a, t) => a.tone({ wave: 'pulse12', f: 1200 + Math.random() * 600, t, dur: 0.08, vol: 0.09 }),
  cheer: (a, t) => {
    a.noise({ t, dur: 0.9, vol: 0.1, freq: 1100, q: 0.4 });
    a.noise({ t: t + 0.1, dur: 0.7, vol: 0.06, freq: 2400, q: 0.5 });
  },
  click: (a, t) => a.tone({ wave: 'pulse25', f: 660, t, dur: 0.05, vol: 0.14 }),
  gate: (a, t) => a.tone({ wave: 'pulse50', f: 110, f2: 140, t, dur: 0.4, vol: 0.08 }),
  respawn: (a, t) => a.tone({ wave: 'triangle', f: 300, f2: 900, t, dur: 0.3, vol: 0.25 }),
  tick: (a, t) => a.tone({ wave: 'pulse12', f: 1800, t, dur: 0.02, vol: 0.06 }),
};

// Hlavní melodie: veselý pochod v C dur (vlastní skladba).
const NOW = {
  bpm: 138,
  loop: true,
  tracks: [
    {
      wave: 'pulse25', vol: 0.16,
      notes: `G4:2 C5:2 E5:2 G5:4 E5:2 G5:4
              A5:2 G5:2 F5:2 E5:2 D5:4 -:4
              F4:2 B4:2 D5:2 F5:4 D5:2 F5:4
              G5:2 F5:2 E5:2 D5:2 C5:4 -:4
              E5:2 E5:2 F5:2 G5:2 A5:4 G5:4
              F5:2 F5:2 E5:2 D5:2 E5:4 C5:4
              D5:2 E5:2 F5:2 A5:2 G5:3 F5:1 E5:2 D5:2
              C5:4 G4:2 C5:2 -:8`,
    },
    {
      wave: 'pulse12', vol: 0.06, legato: 0.6,
      notes: `E4:2 G4:2 C5:2 G4:2 E4:2 G4:2 C5:2 G4:2
              F4:2 A4:2 C5:2 A4:2 G4:2 B4:2 D5:2 B4:2
              G4:2 B4:2 D5:2 B4:2 G4:2 B4:2 D5:2 B4:2
              E4:2 G4:2 C5:2 G4:2 E4:2 G4:2 C5:2 G4:2
              E4:2 G4:2 C5:2 G4:2 F4:2 A4:2 C5:2 A4:2
              F4:2 A4:2 D5:2 A4:2 E4:2 G4:2 C5:2 G4:2
              D4:2 G4:2 B4:2 G4:2 D4:2 G4:2 B4:2 G4:2
              E4:2 G4:2 C5:2 G4:2 E4:2 -:6`,
    },
    {
      wave: 'triangle', vol: 0.32, legato: 0.7,
      notes: `C3:2 -:2 G3:2 -:2 C3:2 -:2 G3:2 -:2
              F2:2 -:2 C3:2 -:2 G2:2 -:2 D3:2 -:2
              G2:2 -:2 D3:2 -:2 G2:2 -:2 B2:2 -:2
              C3:2 -:2 G2:2 -:2 C3:2 -:2 E3:2 -:2
              C3:2 -:2 G3:2 -:2 F2:2 -:2 C3:2 -:2
              D3:2 -:2 A2:2 -:2 C3:2 -:2 G2:2 -:2
              G2:2 -:2 D3:2 -:2 G2:2 -:2 D3:2 -:2
              C3:2 -:2 G2:2 -:2 C3:4 -:4`,
    },
    {
      wave: 'drums', vol: 0.14,
      notes: Array(8).fill('k:2 h:2 s:2 h:2 k:2 h:2 s:2 h:2').join(' '),
    },
  ],
};

// Klidnější titulní verze (bez bicích)
const TITLE = { ...NOW, bpm: 112, tracks: NOW.tracks.slice(0, 3) };

// Fanfára po rozdání penízků, pak znovu hlavní melodie
const FANFARE = {
  bpm: 132,
  loop: false,
  then: 'title',
  tracks: [
    { wave: 'pulse25', vol: 0.18, notes: 'G4:1 C5:1 E5:1 G5:1 C6:6 -:2 A5:2 C6:2 D6:4 C6:8 -:4' },
    { wave: 'pulse12', vol: 0.08, notes: 'E4:4 G4:4 C5:4 F5:4 G5:4 E5:8 -:4' },
    { wave: 'triangle', vol: 0.32, notes: 'C3:4 G2:4 C3:4 F2:4 G2:4 C3:8 -:4' },
    { wave: 'drums', vol: 0.16, notes: 'k:2 s:2 k:2 s:2 k:2 s:1 s:1 k:2 s:2 k:4 s:4 -:4' },
  ],
};

export const SONGS = { now: NOW, title: TITLE, fanfare: FANFARE };
