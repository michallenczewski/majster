# Majster

Program do dopracowywania parametrycznych modeli do druku 3D, dla macOS i Windows. Samo drukowanie odbywa się w Bambu Studio. Należy do tej samej rodziny małych programów co [Gapa](https://github.com/michallenczewski/gapa), Modo, Blat, Rysio i Kajet.

## Co potrafi

- **Przepis „Kołnierz PS 2026”**: filtr i grid na klosz lampy IKEA PS 2026. Każdy wymiar zmienisz suwakiem, wpisując wartość albo przeciągając po nazwie, a model przelicza się od razu.
- **Widoki**: złożone, rozłożone i ułożone na płycie Bambu Lab P1S (256 × 256 mm). **Przekrój** pokazuje zatrzaski i luzy.
- **Części** z wymiarami, objętością i przybliżoną masą oraz **ostrzeżenia**, np. o zbyt cienkiej ściance albo części, która nie mieści się na stole.
- **Projekty** w plikach `.majster`, własne **zestawy wymiarów** i powrót do ostatniej pracy.
- **Eksport** do 3MF (cała płyta) i STL (osobne części).
- Jasny i ciemny motyw, polski i angielski.

Otwierania części w Bambu Studio i własnych przepisów jeszcze nie ma. Wymiary domyślne kołnierza nie są zmierzone na prawdziwej lampie, a połówki wymagają podpór.

## Skróty

| | macOS | Windows |
|---|---|---|
| Otwórz, Zapisz, Zapisz jako | ⌘O, ⌘S, ⇧⌘S | Ctrl+O, Ctrl+S, Ctrl+Shift+S |
| Cofnij, Ponów | ⌘Z, ⇧⌘Z | Ctrl+Z, Ctrl+Shift+Z (także Ctrl+Y) |
| Eksportuj 3MF | ⌘E | Ctrl+E |
| Złożone, Rozłożone, Stół | 1, 2, 3 | 1, 2, 3 |
| Przekrój, pokaż wszystko, lista skrótów | P, Z, ? | P, Z, ? |

## Instalacja na Macu

Otwórz plik `.dmg` i przeciągnij Majstra do *Programów*. Program nie ma podpisu Apple Developer, więc przy pierwszym uruchomieniu macOS może go zablokować. Wtedy wejdź w *Ustawienia systemowe → Prywatność i ochrona*, przewiń w dół i kliknij *Otwórz mimo to*.

## Uruchamianie z kodu

```
npm install
npm start
```

Wersja przeglądarkowa do testów: `npm run web` (http://localhost:8773).

## Licencja

MIT. Biblioteki w `renderer/vendor/` mają własne licencje: three.js i fflate (MIT), Manifold (Apache-2.0).
