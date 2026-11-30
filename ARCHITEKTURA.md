# Architektura Majstra

Stan na 30 listopada 2026, wersja 0.2: przepis PS 2026 z panelem wymiarów, widoki, przekrój, lista części z ostrzeżeniami, pliki `.majster`, zestawy wymiarów, eksport 3MF i STL. Nie ma jeszcze otwierania w Bambu Studio, przepisów użytkownika ani wydań na GitHubie.

## Z czego się składa

Electron i JavaScript w modułach, bez kroku budowania. Ta sama zawartość `renderer/` działa w przeglądarce.

| Plik | Co robi |
|---|---|
| `main.js` | okno, menu na Macu, pliki i okienka systemowe, ustawienia na dysku, aktualizacje |
| `preload.js` | most `window.api` między oknem a `main.js`; `renderer/web-api.js` to jego odpowiednik w przeglądarce (pliki w pamięci) |
| `renderer/app.js` | łączy całość: projekt, obliczenia, pliki, eksport, widoki, ustawienia, skróty, sprawdziany (`window.majsterTest`) |
| `renderer/projekt.js` | bieżące wymiary, format `.majster`, niezapisane zmiany, stan między uruchomieniami |
| `renderer/panel.js` | panel wymiarów, lista części, ostrzeżenia |
| `renderer/silnik.js`, `watek.js` | kolejka obliczeń i osobny wątek |
| `renderer/geometria.js` | Manifold, narzędzia dla przepisów, siatki, krawędzie, układanie na płycie |
| `renderer/przepisy/` | przepisy i ich lista (`index.js`) |
| `renderer/eksport.js`, `macierze.js` | zapis 3MF i STL, macierze położeń |
| `renderer/viewer.js` | scena three.js, kamera, nawigacja, widoki, przekrój |
| `renderer/ui.js` | reakcje przycisków, zakładki, podpowiedzi, menu, komunikaty |
| `renderer/i18n.js`, `lang/en.js` | funkcja `_t` i angielski słownik |
| `scripts/model-ps2026.mjs` | kontrola przepisu w Node: kolizje, zatrzaski, druk w powietrzu, pliki 3MF i STL |

W `localStorage` są: motyw, język, projekt, zestawy wymiarów, rodzaj filamentu i zwinięte grupy. W `ustawienia.json` w danych programu: położenie okna i ostatni plik.

## Przepisy

Przepis to moduł z polami:

| Pole | Co zawiera |
|---|---|
| `id`, `wersja`, `nazwa`, `opis` | `wersję` podnosimy, gdy stare wymiary dałyby inny kształt albo zmienia się lista parametrów; plik z nowszą wersją jest odrzucany |
| `grupy` | grupy z `parametry`: liczba (`min`, `max`, `krok`, `jedn`) albo `typ: 'przelacznik'`. `scianka: true` włącza ostrzeżenie poniżej 0,8 mm, a `gdy` ogranicza je do włączonego przełącznika |
| `czesci(p, g)` | części: `bryla` (pozycja użytkowa), `druk` (macierz do druku, spód na z = 0) i `sztuki`, a w nich `zlozone` (macierz), `rozsun` (mm), `obrocRozlozone` (stopnie) i nieobowiązkowo `plyta` (macierz). Gdy choć jedna sztuka nie ma `plyta`, program układa wszystkie rzędami |
| `kontekst(p, g)` | nieobowiązkowo: bryły tylko do podglądu |
| `ostrzezenia(p)` | nieobowiązkowo: lista `[napis, wartości]` |

`g` to narzędzia z `geometria.js`. Każda bryła utworzona w trakcie obliczeń jest zapamiętywana i zwalniana po nich; `clone()` celowo nie jest śledzone, więc przepisy go nie używają.

Podczas przeciągania suwaka okrąg ma 72 odcinki, a po puszczeniu i przy eksporcie 200. Naraz liczy się jedno zlecenie, a z czekających zostaje ostatnie. Eksport zawsze czeka na pełny wynik dla wymiarów widocznych w panelu. Gdy modelu nie da się zbudować, widać ostatni poprawny, a eksport jest zablokowany.

## Pliki

`.majster` to JSON: `format`, `wersjaPliku`, `przepis`, `wersjaPrzepisu`, `parametry`. Nieznane parametry pomijamy, a brakujące i błędne poprawiamy (projekt jest wtedy niezapisany). `main.js` pozwala oknu czytać i zapisywać tylko pliki wybrane w okienku, otwarte dwuklikiem i ostatnio otwarty. Okno działa pod adresem `majster://app/`, który podaje tylko pliki z `renderer/`, więc nie przeczyta dysku przez `fetch`. Zapis jest atomowy.

Operacje na plikach stoją w jednej kolejce (`kolej` w `app.js`), także wczytanie ostatniego pliku przy starcie, więc żadna nie przepada ani nie wyprzedza innej. Po pytaniu o niezapisane zmiany plik jest czytany od nowa. Przy odczycie i zapisie zapamiętujemy odcisk treści; gdy na dysku jest inna, zapis pyta przed zastąpieniem. Ostatni plik, którego przy starcie nie da się bezpiecznie odczytać (brak, uszkodzony, z nowszej wersji), jest odpinany, a wymiary zostają jako niezapisane. Cofnij i Ponów działają na wymiarach do otwarcia innego pliku albo zamknięcia programu (do 200 kroków; przeciągnięcie suwaka to jeden).

Przed otwarciem innego pliku albo rozpoczęciem od nowa program pyta o niezapisane zmiany. Przy zamykaniu nie pyta, bo wymiary wracają po ponownym uruchomieniu.

## Widok 3D

Milimetry, oś Z w górę, pole widzenia 35°. Płyta P1S ma 256 × 256 mm i środek w punkcie (0, 0); widać ją w widoku Stół. Punktem obrotu jest środek części, a na stole środek płyty. Przybliżanie celuje w punkt pod kursorem, a przy przekroju w jego płaszczyznę; podczas jednego ruchu kółkiem cel się nie zmienia.

Przekrój jest pionową płaszczyzną. Wypełnienie powstaje osobno dla każdej sztuki w buforze szablonu: tylne ścianki dodają, przednie odejmują, a płaszczyzna rysuje się tam, gdzie wynik jest różny od zera. Po każdej sztuce bufor jest czyszczony, więc kolejność rysowania (`renderOrder`) ma znaczenie.

| Ruch | Działanie |
|---|---|
| lewy albo środkowy przycisk | obrót |
| ⇧ + przeciąganie albo prawy przycisk | przesuwanie |
| kółko | przybliżanie do kursora |
| gładzik: dwa palce / z ⇧ / szczypanie | obrót / przesuwanie / przybliżanie |
| Z | pokaż wszystko |

W Modo lewy przycisk należy do wybranego narzędzia; Majster nie ma narzędzi, więc obraca nim widok. Przy przesuwaniu chwycony punkt trzyma się kursora; na gładziku liczy się punkt na środku widoku. Z Modo są wartości: obrót 0,006 rad na piksel (na gładziku razy 0,6), przybliżanie 0,0018 na jednostkę kółka i 0,0072 przy szczypaniu, pochylenie do 1,55 rad. Kod jest osobny: powstał z makiety Majstra.

Rozpoznawanie kółka i gładzika (`Viewer.wheel`) opiera się na kształcie zdarzeń przeglądarki. Gdy w trakcie ruchu na gładziku (przerwa do 250 ms) trafi się zdarzenie podobne do kółka, nadal należy do gładzika. Zdarzenie z Ctrl zawsze przybliża, z ograniczeniem siły.

## Kołnierz PS 2026

`renderer/przepisy/ps2026.js` odpowiada `ps2026_filtr_grid.scad`, z jedną zmianą kształtu: ząbek wystaje spod półki o `zabek` (0,4 mm), a w pliku OpenSCAD dwa razy tyle. Zachodzi więc na występ o 0,25 mm zamiast 0,65 mm. Wysoki ząbek (`3 × zabek` ponad `polka_b_t`) jest u góry ucinany równo z burtą. Zakres średnicy okna jest szerszy niż w makiecie (do 190 mm), żeby pasował też do większych kloszy.

Kontrola dla wartości domyślnych: haczyk trafia w kieszonkę i blokuje rozsunięcie, występy mieszczą się pod półkami, a docisk pasuje otwarty i zamknięty. Do poprawy po uzgodnieniu z Michałem: w ułożeniu do druku półka (od 3,6 mm) i języczek (od 9,6 mm) zaczynają się w powietrzu; program o tym ostrzega. Wymiary lampy są niezmierzone.

## Ikona

Źródłem jest `projekt/logo/ikona.svg` (kręty labirynt z jednej linii, wybór Michała z 30 listopada 2026). `scripts/ikony.js` (układ z Kajetu, MIT) robi z niego `build/icon-win.png` i `build/icon.png` i mierzy zasięg tła: 0–1023 i 100–923. Program uruchomiony z kodu bierze ikonę z tych plików.

## Aktualizacje

Kod z Kajetu: najnowsze wydanie `michallenczewski/majster` na GitHubie, plik według nazwy `Majster-<wersja>-win-x64.exe` albo `Majster-<wersja>-mac-<arm64|x64>.dmg`, sprawdzenie rozmiaru i sumy kontrolnej. Odpowiedź 404 (brak wydań) oznacza brak nowszej wersji. Instalator na ten Mac (Apple) robi `scripts/instalka-mac.sh`; niczego nie publikuje. Wydań na GitHubie i instalatorów dla Windows jeszcze nie ma.

## Skąd są gotowe części

| Część | Źródło | Licencja |
|---|---|---|
| `renderer/vendor/three.*` | three.js r187, pliki z wydania skopiowane z Modo | MIT (`three.LICENSE`) |
| `renderer/vendor/manifold/` | Manifold (silnik brył), commit 8c41f36 z 21.11.2026, pliki z Modo (ich pochodzenie opisuje `ARCHITEKTURA.md` Modo) | Apache-2.0 (`LICENSE`) |
| `renderer/vendor/fflate/` | fflate (ZIP do 3MF), skompilowany w Modo, z atrapą wątków `node-worker.js` | MIT (`LICENSE`) |
| okno, zapis ustawień, aktualizacje, serwer testowy, skrypt tłumaczeń | Kajet | MIT |
| reakcje przycisków, podpowiedzi i zakładki | `rodzina/` (wzorzec i wytyczne) | Michał |
| układ, kolory i nawigacja | `makieta/index.html` | MIT |
