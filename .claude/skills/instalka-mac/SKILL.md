---
name: instalka-mac
description: Jak zbudować instalator Majstra (DMG) na Macu Michała i sprawdzić go przed przekazaniem. Używaj WYŁĄCZNIE, gdy Michał poprosi o instalator na Maca. To nie jest wydanie na GitHubie.
---

# Instalator na Maca

1. Sprawdziany (`sprawdziany`) i tłumaczenia (`tlumaczenia`) mają przechodzić.
2. Uruchom `scripts/instalka-mac.sh`. Powstaje `dist/Majster-<wersja>-mac-arm64.dmg` (procesor Apple). Pliku nie dodajemy do repozytorium.
3. Nie buduj wprost w `dist/`: w Dokumentach macOS dopisuje atrybuty Findera i podpisywanie się nie udaje. Skrypt buduje w folderze tymczasowym.
4. Sprawdź gotowy plik: `hdiutil verify`, obraz podłączony przez `hdiutil attach -readonly -nobrowse`, program skopiowany do folderu tymczasowego, `codesign --verify --deep --strict`, nazwa, wersja i ikona. Odłącz obraz.
5. Uruchom kopię z `MAJSTER_SPRAWDZIAN=1`, osobnym `--user-data-dir` i `--remote-debugging-port`, i puść `majsterTest.sprawdziany()`. Zamknij tylko ten proces, usuń kopię. Nie ruszaj okien Michała ani folderu Programy.
6. `spctl` odrzuca program, bo nie ma podpisu Apple Developer. Uprzedź Michała o „Otwórz mimo to” (opis w `README.md`). Nie wyłączaj zabezpieczeń systemu.
7. Nie publikuj instalatora ani nie twórz wydania bez osobnej prośby.
