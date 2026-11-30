---
name: test-w-przegladarce
description: Jak sprawdzić zmianę w oknie Majstra w przeglądarce. Używaj po każdej zmianie widocznej w interfejsie, przed zapisem zmian w repozytorium.
---

# Test w przeglądarce

1. Uruchom `~/.local/node/bin/node scripts/serve.mjs` (http://localhost:8773, bez pamięci podręcznej). Okno: 1280 × 800, potem najmniejsze 760 × 560. Karta musi być na wierzchu, bo w tle przeglądarka rysuje raz na sekundę.
2. Steruj przez `window.majsterTest`: `state()`, `theme('light' | 'dark' | 'system')`, `lang('pl' | 'en')`, `settings()`, `keys(true | false)`, `fit()`, `orbit(dx, dy)`, `pan(dx, dy)`, `zoom(x, y, k)`, `gotowe()` (czeka na obliczenia), `zmien(id, wartość, szybko)`, `widok('zlozone' | 'rozlozone' | 'stol')`, `przekroj(true, { kat, odl, strona })`, `plikMenu()`, `zestawy()`, `oknoNazwy(true)`, `zapisz(jako)`, `nowy()`, `otworzSciezke(f)`, `eksport('3mf' | 'stl')`. Okienka systemowe zastępuje `api._wybor`, a pliki są w `api._pliki` i `api._eksport`.
3. `majsterTest.sprawdziany()` ma zwrócić pustą listę, a konsola ma być bez błędów.
4. Zmianę wyglądu obejrzyj w jasnym i ciemnym motywie oraz w obu językach. Układ paska na Macu i Windows sprawdzisz, zmieniając klasę `frame-web` na `<html>` na `frame-mac` albo `frame-win`.
5. Przeglądarka nie sprawdza okna, menu systemowego ani aktualizacji — do tego jest umiejętność `sprawdziany`.
