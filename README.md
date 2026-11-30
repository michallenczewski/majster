# Majster

Program do dopracowywania parametrycznych modeli do druku 3D, dla macOS i Windows. Samo drukowanie odbywa się w Bambu Studio. Należy do tej samej rodziny małych programów co [Gapa](https://github.com/michallenczewski/gapa), Modo, Blat, Rysio i Kajet.

**Majster jest w budowie.** Na razie ma okno z płytą drukarki Bambu Lab P1S, jasny i ciemny motyw oraz polską i angielską wersję. Przepisów, wymiarów, eksportu i otwierania części w Bambu Studio jeszcze nie ma.

## Instalacja na Macu

Otwórz plik `.dmg` i przeciągnij Majstra do *Programów*. Program nie ma podpisu Apple Developer, więc przy pierwszym uruchomieniu macOS może go zablokować. Wtedy wejdź w *Ustawienia systemowe → Prywatność i ochrona*, przewiń w dół i kliknij *Otwórz mimo to*.

## Uruchamianie z kodu

```
npm install
npm start
```

Wersja przeglądarkowa do testów: `npm run web` (http://localhost:8773).

## Licencja

MIT. Biblioteka three.js w `renderer/vendor/` ma własną licencję (MIT).
