---
name: sprawdziany
description: Automatyczne sprawdzenie Majstra w prawdziwym programie. Używaj po zmianie w main.js, preload.js albo w widoku 3D oraz gdy naprawiasz zgłoszony błąd.
---

# Sprawdziany

1. Zgłoszony błąd najpierw dopisz jako przypadek w `sprawdziany()` (`renderer/app.js`) albo w `scripts/sprawdzian-program.js`, a dopiero potem go napraw.
2. Uruchom z folderu programu: `../modo/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron scripts/sprawdzian-program.js <folder na wyniki>` (gdzie indziej: `npm run sprawdzian`).
3. Skrypt używa osobnych, tymczasowych ustawień i nie łączy się z siecią. Wynik ma brzmieć „W porządku”. Obejrzyj też zapisane zrzuty okna: `jasny.png`, `ciemny.png`, `przekroj.png` i `stol.png`.
   Po zmianie przepisu albo geometrii uruchom także `~/.local/node/bin/node scripts/model-ps2026.mjs`.
4. Nie uruchamiaj tego przez działające okno Michała i go nie zamykaj.
