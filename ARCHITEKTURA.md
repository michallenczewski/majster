# Architektura Majstra

Stan na 30 listopada 2026: etap 1 z `SZPULA_BRIEF.md` (okno, belka, ustawienia, motywy, języki, widok 3D z płytą drukarki). Przepisów, Manifolda, panelu wymiarów, eksportu i otwierania części w Bambu Studio jeszcze nie ma.

## Z czego się składa

Electron i JavaScript w modułach, bez kroku budowania. Ta sama zawartość `renderer/` działa w przeglądarce.

| Plik | Co robi |
|---|---|
| `main.js` | okno i jego położenie, menu na Macu, ustawienia na dysku, aktualizacje |
| `preload.js` | most `window.api` między oknem a `main.js` |
| `renderer/web-api.js` | zastępczy most dla wersji przeglądarkowej |
| `renderer/app.js` | ustawienia, motyw, skróty, aktualizacje, polecenia testowe `window.majsterTest` |
| `renderer/ui.js` | wspólne reakcje przycisków, podpowiedzi, menu i komunikaty |
| `renderer/viewer.js` | scena three.js, kamera, nawigacja, płyta drukarki |
| `renderer/i18n.js`, `renderer/lang/en.js` | funkcja `_t` i angielski słownik |

Motyw i język są w `localStorage` (język okno przekazuje też do `main.js`, żeby przetłumaczyć menu na Macu), a położenie okna w `ustawienia.json` w danych programu.

## Widok 3D

Milimetry, oś Z w górę, pole widzenia 35°. Płyta P1S ma 256 × 256 mm i środek w punkcie (0, 0). Części będą trafiać do `viewer.content`. Punktem obrotu jest środek części, a gdy ich nie ma, środek płyty. Przybliżanie celuje w punkt pod kursorem; przez chwilę trwania jednego ruchu kółkiem cel się nie zmienia.

| Ruch | Działanie |
|---|---|
| lewy albo środkowy przycisk | obrót |
| ⇧ + przeciąganie albo prawy przycisk | przesuwanie |
| kółko | przybliżanie do kursora |
| gładzik: dwa palce / z ⇧ / szczypanie | obrót / przesuwanie / przybliżanie |
| Z | pokaż wszystko |

W Modo lewy przycisk należy do wybranego narzędzia; Majster nie ma narzędzi, więc obraca nim widok. Przy przesuwaniu chwycony punkt trzyma się kursora; na gładziku liczy się punkt na środku widoku. Z Modo są wartości: obrót 0,006 rad na piksel (na gładziku razy 0,6), przybliżanie 0,0018 na jednostkę kółka i 0,0072 przy szczypaniu, pochylenie do 1,55 rad. Kod jest osobny: powstał z makiety Majstra.

Rozpoznawanie kółka i gładzika (`Viewer.wheel`) opiera się na kształcie zdarzeń przeglądarki. Gdy w trakcie ruchu na gładziku (przerwa do 250 ms) trafi się zdarzenie podobne do kółka, nadal należy do gładzika. Zdarzenie z Ctrl zawsze przybliża, z ograniczeniem siły.

## Model PS 2026 poza programem

Zanim powstanie silnik przepisów, `scripts/model-ps2026.mjs` liczy kołnierz w Manifoldzie 1:1 z `ps2026_filtr_grid.scad`, zapisuje 3MF i STL do `modele/ps2026-domyslne/` (poza repozytorium) i wypisuje kontrolę kolizji oraz druku w powietrzu. Manifold (Apache-2.0) i fflate (MIT) bierze z Modo; do programu trafią razem z silnikiem, z licencjami. Wymiary lampy są niezmierzone.

Wynik z 30 listopada 2026 dla wartości domyślnych: haczyk trafia w kieszonkę, występy mieszczą się pod półkami, a w pozycji zamkniętej nic się nie zderza. Do poprawy: ząbek zderza się z występem podczas obrotu (wystaje 0,8 mm przy luzie 0,15 mm), a w ułożeniu do druku półka (od 3,6 mm) i języczek (od 9,6 mm) zaczynają się w powietrzu.

## Ikona

Źródłem jest `projekt/logo/ikona.svg` (kręty labirynt z jednej linii, wybór Michała z 30 listopada 2026). `scripts/ikony.js` (układ z Kajetu, MIT) robi z niego `build/icon-win.png` i `build/icon.png` i mierzy zasięg tła: 0–1023 i 100–923. Program uruchomiony z kodu bierze ikonę z tych plików.

## Aktualizacje

Kod z Kajetu: najnowsze wydanie `michallenczewski/majster` na GitHubie, plik według nazwy `Majster-<wersja>-win-x64.exe` albo `Majster-<wersja>-mac-<arm64|x64>.dmg`, sprawdzenie rozmiaru i sumy kontrolnej. Odpowiedź 404 (brak wydań) oznacza brak nowszej wersji. Instalator na ten Mac (Apple) robi `scripts/instalka-mac.sh`; niczego nie publikuje. Wydań na GitHubie i instalatorów dla Windows jeszcze nie ma.

## Skąd są gotowe części

| Część | Źródło | Licencja |
|---|---|---|
| `renderer/vendor/three.*` | three.js r187, pliki z wydania skopiowane z Modo | MIT (`three.LICENSE`) |
| okno, zapis ustawień, aktualizacje, serwer testowy, skrypt tłumaczeń | Kajet | MIT |
| reakcje przycisków, podpowiedzi i zakładki | `rodzina/` (wzorzec i wytyczne) | Michał |
| układ, kolory i nawigacja | `makieta/index.html` | MIT |
