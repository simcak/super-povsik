# Super Povšík

Krátká retro plošinovka. Super Povšík běží časem pozpátku: ze současnosti přes 90. léta
a ještěrku ve Škodovce až na vojnu. Cestou sbírá **42 penízků** a v cíli je rozhodí lidem,
kteří na něj čekají. Auta čínské konkurence skokem shora zničí, spadnou dolů z obrazovky.

**Hrát:** otevři stránku hry (GitHub Pages) na počítači nebo na telefonu (na šířku).

## Ovládání
| | Počítač | Telefon |
|---|---|---|
| Běh | ← → (nebo A, D) | levá část obrazovky: šipky |
| Skok | mezerník nebo ↑ (i W); ve vzduchu ještě jednou = dvojskok | pravá polovina obrazovky (2× = dvojskok) |
| Pauza | Esc nebo P | tlačítko vpravo nahoře |
| Zvuk | M | tlačítko vpravo nahoře |

Na telefonu jde hra přidat na plochu („Přidat na plochu“). Pak se hraje přes celou obrazovku.

## Levely
1. **2026 · Prezident Odbory KOVO**: Praha (AFI City Tower, 42 Prague) → dálnice D10 → Mladá Boleslav → závod Škoda → 8. brána → Odbory KOVO
2. **90. léta · Mikrovlnky pro všechny**: připravujeme
3. **1977 · Ještěrka**: připravujeme (speciální jízda)
4. **Vojna**: připravujeme

## Spuštění lokálně
Hra nepotřebuje žádnou instalaci ani build.

```sh
python3 -m http.server 8000
# otevři http://localhost:8000
```

Ladicí parametry v adrese: `?level=soucasnost` (rovnou do hry), `&x=120` (start na dlaždici 120),
`&debug=1` (hitboxy), `&fast=1` (bez čekání na úvodu).

## Úpravy
- **Texty:** `src/texts.js`
- **Čísla (rychlost, skok, počet srdíček…):** `src/config.js`
- **Mapa levelu:** `src/levels/01-soucasnost.js`. Jeden znak je jedna dlaždice, legenda je v `src/levels/legend.js`.
- **Nový level:** zkopíruj existující soubor levelu a přidej ho do `src/levels/index.js`.
- **Grafika:** `src/art/`. Sprity jsou zapsané textem (znak = pixel), náhledy vytvoří `node tools/sprite-preview.mjs all`.

Kontrola po úpravě (každý level musí mít přesně 42 penízků, start a cíl):

```sh
npm test
```

## Zveřejnění (GitHub Pages)
1. Nahraj repozitář na GitHub.
2. **Settings → Pages → Build and deployment → Deploy from a branch**, zvol `main` a `/ (root)`.
3. Za chvíli bude hra na `https://<uživatel>.github.io/<repozitář>/`.

## Poznámky
- Všechna grafika, hudba a zvuky jsou vlastní a generované kódem. Žádné cizí soubory ani knihovny.
- Auta čínské konkurence nesou čínské nápisy, ne značky: 电车 (elektroauto), 出口 (export), 一万元 (za 10 000 jüanů), 快充 (rychlonabíjení). Ostatní nápisy jsou jen pixelová pocta, ne loga.
