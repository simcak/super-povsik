// Level 3 · 1977 · „Ještěrka“ – SPECIÁLNÍ LEVEL, PŘIPRAVUJEME
//
// Návrh:
//  - Typ `ride`: Povšík neběhá, jede na ještěrce (vysokozdvižném vozíku) sám dopředu.
//    Jedno tlačítko: ťuknutí = poskok vozíku, podržení = zvednout vidle
//    (penízky a palety nahoře).
//  - Noční logistická hala Škody 1977: regály, palety, dopravníky.
//  - Checkpointy = nabíjecí stanice baterek (v roce 1977 nabíjel baterie).
//  - Bonus: noční vyvážení smetí z mechaniky (kontejnery jako překážky).
//  - Mladý Povšík s dlouhými vlasy (1. fotka), pracovní montérky (hero: 1977).
//  - Dobový znak Škody jako pixelová pocta.
//
// Engine: typ `ride` je v registru typů levelů připravený (src/scenes/play.js).

export default {
  id: 'jesterka',
  ready: false,
  type: 'ride',
  finale: 'coins-crowd',
  year: '1977',
  place: 'Ještěrka',
  tagline: 'Noční směna v logistice.',
  hero: 1977,
  music: 'seventies',
  sections: [],
};
