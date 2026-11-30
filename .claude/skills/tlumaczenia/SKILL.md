---
name: tlumaczenia
description: Jak dodać napis do Majstra, żeby działał po polsku i po angielsku. Używaj przy każdym nowym albo zmienionym napisie.
---

# Tłumaczenia

1. W kodzie: `_t('Polski tekst')` (polski tekst jest kluczem). W HTML: `data-t` dla napisu, `data-tip` dla podpowiedzi, skrót osobno w `data-key`.
2. Dopisz krótkie, naturalne tłumaczenie do `renderer/lang/en.js`.
3. Język zmienia się bez ponownego uruchamiania, więc napisów nie zapamiętuj w stałych — twórz je przy pokazywaniu.
4. Uruchom `~/.local/node/bin/node scripts/tlumaczenia.mjs`. Wynik ma zaczynać się od „W porządku”.
5. Skróty zapisuj jako `mod+shift+S` — `keyText` pokaże ⇧⌘S na Macu i Ctrl+Shift+S na Windows.
