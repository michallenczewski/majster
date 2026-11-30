# Majster — wskazówki dla asystenta

Majster służy do dopracowywania parametrycznych modeli („przepisów”): zmieniasz wymiary, sprawdzasz luzy i zatrzaski, a gotowe części otwierasz w Bambu Studio, z którego drukujesz. Tu są tylko zasady. Procedury krok po kroku są w umiejętnościach (`.claude/skills/`), stali pomocnicy w `.claude/agents/`, budowa programu w `ARCHITEKTURA.md` — wczytuj je, gdy zadanie ich dotyczy. Zasady wspólne dla programów Michała są w `../rodzina/claude/CLAUDE.md` (na Macu wczytują się same). Zakres i kolejność prac: `SZPULA_BRIEF.md`.

## Współpraca

- Program nazywa się Majster (wybór Michała, 30 listopada 2026). W briefie i starszych zapisach to „Szpula”. Pliki projektów będą miały rozszerzenie `.majster` (w briefie `.szpula`), a repozytorium to `michallenczewski/majster`. Folder na dysku na razie nazywa się `Szpula`.
- Zakres trzymamy wąsko. Majster nie jest modelerem (od tego jest Modo) ani slicerem (od tego jest Bambu Studio).
- Zaakceptowany wygląd głównego okna to `makieta/index.html` (30 listopada 2026). Jej bryły są uproszczone i nie są wzorem dla silnika. Większe odstępstwo od makiety najpierw pokaż Michałowi.
- `ps2026_filtr_grid.scad` to wzorzec pierwszego przepisu. Nie poprawiaj go; poprawki rób w przepisie i powiedz Michałowi, co się zmieniło.

## Jak pracujemy

- Zmiana w oknie: `test-w-przegladarce`, a wygląd także `rodzina-interfejs`.
- Zmiana w procesie głównym, w plikach, obliczeniach albo w widoku 3D: `sprawdziany` (prawdziwy program). Zmiana przepisu: także `node scripts/model-ps2026.mjs`.
- Zgłoszony błąd najpierw staje się przypadkiem w sprawdzianach, potem go naprawiamy.
- Nowy napis: `tlumaczenia`.
- Instalator na Maca: tylko na prośbę Michała (`instalka-mac`).
- Większą zmianę daj przed zapisem pomocnikowi `recenzent`.

## Zasady kodu

- Geometrię liczy tylko wątek (`watek.js`), nigdy okno. Przepisy nie znają okna i działają też w Node.
- Zmieniasz kształt albo parametry przepisu? Podnieś jego `wersja` i zadbaj o stare pliki. Każdą różnicę względem pliku OpenSCAD opisz w `ARCHITEKTURA.md` i powiedz o niej Michałowi.
- Eksport powstaje wyłącznie z pełnej dokładności i z wymiarów widocznych w panelu.
- Program nie gubi pracy: nie porzuca niezapisanych zmian ani nie nadpisuje plików bez pytania.
- Jednostką w widoku 3D i w przepisach jest milimetr, a oś Z idzie w górę.
- Widok rysuje tylko wtedy, gdy coś się zmieniło (`viewer.redraw()`), nie w ciągłej pętli.
- Nawigacja ma działać jak w Modo (tabela w `ARCHITEKTURA.md`).
- Dostęp do systemu ma tylko `main.js`; okno używa `window.api` z `preload.js`. Każda funkcja mostu ma odpowiednik w `renderer/web-api.js`.
- Domyślny język to polski, angielski wybiera się w ustawieniach. Każdy napis przechodzi przez `_t`.
- Każda funkcja, którą da się sprawdzić bez myszy, ma polecenie w `window.majsterTest`.
- Nie pokazujemy w programie przycisków, które jeszcze nic nie robią.

## Biblioteki i licencje

- Majster ma licencję MIT, a Modo i Rysio GPL: ich kodu nie kopiujemy bez decyzji Michała. Można korzystać z Gapy, Blata i Kajetu (MIT). Biblioteki z Modo mają własne licencje i można ich używać zgodnie z nimi.
- Node.js na Macu Michała jest w `~/.local/node/bin`. Electron można wziąć z `../modo/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron`.
