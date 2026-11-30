# Szpula — brief dla Claude Code

## Czym jest Szpula

Szpula to szósty program z mojej rodziny małych programów: Gapa, Blat, Modo, Rysio, Kajet. Służy do przygotowywania wydruków 3D z modeli parametrycznych. Ma zastąpić OpenSCAD w codziennym użyciu: zamiast pisać kod, otwieram „przepis” (parametryczny obiekt), zmieniam kilka wymiarów suwakami albo polami w milimetrach, oglądam wynik na żywo i jednym przyciskiem wysyłam części do Bambu Studio. Drukarka to Bambu Lab P1S.

Szpula robi jedną rzecz i robi ją dobrze. Nie jest modelerem (od tego jest Modo) ani slicerem (od tego jest Bambu Studio).

## Wspólny język z resztą rodziny (obowiązkowe)

- Język interakcji według `projekt/WYTYCZNE_INTERAKCJE.md` z repozytorium `michallenczewski/blat-app`: animacje, reakcja przycisków na wciśnięcie, hover, opisy narzędzi po najechaniu. Przeczytaj ten plik przed pisaniem interfejsu i trzymaj się go dosłownie.
- Układ jak w Gapie (wariant „A”): jedna cienka górna belka, maksimum miejsca na treść.
- Jeden przycisk ustawień w prawym górnym rogu (jak w Rysiu i Modo), a w jego menu motyw (jasny/ciemny/systemowy) i skróty klawiszowe.
- Jasny i ciemny tryb od początku.
- Ikona aplikacji w tym samym rozmiarze i stylu co ikony pozostałych programów: płaska, bez gradientów, tło żywe albo neutralne. Zaproponuj 2–3 warianty motywu szpuli filamentu, zanim wybierzemy.
- Nawigacja 3D taka sama jak w Modo (orbit, pan, zoom, skrót Z = pokaż wszystko), żeby ręka nie musiała się przestawiać.
- Interfejs po polsku.
- Minimalizm: mało środków, dbałość o detal. Nic dekoracyjnego.

## Platforma i technologia

- Electron, jak Gapa. Najważniejszy jest Mac (pracuję na nim w domu), ale aplikacja ma działać też na Windows.
- Podgląd 3D: three.js.
- Geometria: `manifold-3d` (WASM). Operacje CSG (suma, różnica, przecięcie), wyciągnięcia i rotate_extrude liczone w Web Workerze, żeby interfejs nigdy się nie zacinał.
- Dwa poziomy dokładności: podczas przeciągania suwaka szybki podgląd w niższej rozdzielczości (mniej segmentów okręgów), po puszczeniu suwaka i przy eksporcie pełna dokładność.
- Nowe repozytorium `michallenczewski/szpula`, publiczne, licencja MIT (jak Gapa).
- Nie buduj instalatora po każdej poprawce. Zbieraj zmiany, a paczki buduj dopiero, gdy o to poproszę.

## Przepisy

Przepis to moduł JS w folderze `przepisy/`, który opisuje:

- `id`, `nazwa`, krótki `opis`;
- `parametry`: lista z grupą (np. „Klosz”, „Bagnet”, „Grid”), etykietą, jednostką, wartością domyślną, min, max, krokiem, opisem pokazywanym po najechaniu i opcjonalnie typem (liczba, przełącznik, wybór z listy);
- `czesci(params)`: zwraca listę części. Każda część ma nazwę, liczbę sztuk, geometrię (Manifold), transformację „do druku” (jak leży na stole), transformację „złożone” (jak siedzi w gotowym obiekcie), wektor rozsunięcia dla widoku rozłożonego i kolor podglądu;
- opcjonalnie `kontekst(params)`: geometria pomocnicza, która się nie drukuje (np. klosz lampy), pokazywana półprzezroczyście;
- opcjonalnie `ostrzezenia(params)`: własne kontrole przepisu.

Program ma mieć też folder przepisów użytkownika (w katalogu danych aplikacji), żeby dało się dokładać nowe bez przebudowy.

## Interfejs (v1)

**Górna belka:** nazwa przepisu z listą wyboru, przełącznik widoku: Złożone / Rozłożone / Stół, przycisk przekroju, ustawienia w prawym rogu.

**Środek:** widok 3D na prawie całe okno. W trybie „Stół” widać płytę P1S 256 × 256 mm z częściami ułożonymi tak, jak pójdą do druku. Przekrój: płaszczyzna przez oś modelu, którą można obracać i przesuwać. Jest niezbędna do sprawdzania zatrzasków, luzów i pasowań.

**Wąski panel boczny z parametrami:** pogrupowany, grupy zwijane. Każdy parametr ma pole liczbowe z jednostką i suwak. Wartość można zmieniać przeciąganiem po etykiecie (scrubbing), Shift = dokładniej. Przy zmienionej wartości jest mały przycisk powrotu do domyślnej. Na górze panelu są „Ustawienia zapisane”: zapis i wczytanie własnego zestawu parametrów pod nazwą (np. „moja lampa – zmierzona”).

**Dół panelu:** lista części z liczbą sztuk, wymiarami gabarytowymi, objętością i przybliżoną masą (gęstość filamentu do wyboru: PLA 1,24 / PETG 1,27 g/cm³). Pod spodem przyciski **Drukuj** i **Eksportuj**.

**Ostrzeżenia,** spokojne i nienachalne, przy liście części: część nie mieści się na stole, ścianka cieńsza niż 0,8 mm, geometria nie jest szczelna (non-manifold).

## Druk i eksport

- **Drukuj:** zapisuje wszystkie części (z właściwą liczbą sztuk) do jednego pliku 3MF, ułożone na płycie bez nachodzenia na siebie, i otwiera go w Bambu Studio. Na Macu przez `open -a "BambuStudio" plik.3mf`, a na Windows przez ścieżkę do programu. Ścieżka jest ustawialna w ustawieniach, z automatycznym wykryciem przy pierwszym uruchomieniu.
- **Eksportuj:** 3MF albo osobne pliki STL dla każdej części, do wybranego folderu.
- Bezpośredniej wysyłki do drukarki ani cięcia nie robimy w v1. Zostaw jednak w kodzie miejsce na etap 2 (Bambu Studio CLI do cięcia, wysyłka do P1S w trybie LAN).

## Pliki projektu

Plik `.szpula` (JSON) przechowuje id przepisu, wersję przepisu i wartości parametrów. Program pamięta ostatnio otwarty plik i ostatnie parametry.

## Pierwszy przepis: kołnierz z filtrem do IKEA PS 2026

Wzorzec do przeniesienia jest w załączonym pliku `ps2026_filtr_grid.scad` (OpenSCAD). Przenieś go do Manifold 1:1, z tymi samymi nazwami parametrów i wartościami domyślnymi. Krótko o obiekcie:

Lampa IKEA PS 2026 ma klosz w kształcie stalowego stożka z wylotem Ø160 mm i żarówką GU10 LED (maks. 7,5 W). Nakładka zmienia kolor światła folią filtrową i opcjonalnie zawęża wiązkę gridem w kształcie plastra miodu. Klosz jest stożkiem, więc kołnierz musi być z dwóch połówek: pełnego pierścienia nie da się nałożyć.

Części:

1. **Połówka ×2 (identyczne):** fartuch przylegający do zewnętrznej ścianki stożka tuż pod krawędzią (pod kątem `kat_scianki`, domyślnie 55° od poziomu), półka leżąca na krawędzi klosza, niska burta. Na burcie są 4 półki bagnetu z przerwami co 90°, ogranicznikami i ząbkiem zatrzasku. Na stykach połówek jest sprężysty języczek z haczykiem po jednej stronie i kieszonka po drugiej, więc połówki zatrzaskują się na kloszu. Cała geometria jest symetryczna względem obrotu o 180°, dlatego obie połówki są tym samym plikiem. Do druku połówka leży odwrócona: górą burty na stole.
2. **Docisk z gridem ×1:** pierścień z 4 występami bagnetu i gridem z sześciokątnych komórek. Wkłada się go występami w przerwy, obraca o 30° przeciwnie do ruchu wskazówek zegara i klika. Dociska folię i spina połówki. Drukuje się płasko, grid do góry.

Kontekst (bez druku): stożek klosza z szyjką, folia jako półprzezroczysty pomarańczowy krążek.

W widoku „Rozłożone” połówki rozsuwają się na boki, a folia i docisk do góry. Docisk jest wtedy ustawiony występami nad przerwami, a w widoku „Złożone” obrócony do pozycji zamkniętej.

Uwaga: plik OpenSCAD nie był jeszcze nigdy renderowany. Przy przenoszeniu sprawdź w przekroju, czy haczyk trafia w kieszonkę drugiej połówki, czy występy docisku mieszczą się pod półkami i czy ząbek jest za występem w pozycji zamkniętej. Jeśli coś się nie zgadza, popraw i powiedz mi, co zmieniłeś.

## Kolejność pracy

1. Szkielet Electron, belka, ustawienia, motywy, widok 3D z nawigacją jak w Modo.
2. Silnik przepisów, Manifold w Workerze, panel parametrów, przepis PS 2026.
3. Widoki Złożone / Rozłożone / Stół i przekrój.
4. Eksport 3MF/STL i przycisk Drukuj → Bambu Studio.
5. Lista części z wymiarami i masą, ostrzeżenia, pliki `.szpula`, ustawienia zapisane.
6. Ikona.

Przed pisaniem kodu pokaż mi makietę głównego okna (jasną i ciemną), żebym mógł ją zaakceptować.

## Kiedy uznam v1 za gotową

- Otwieram Szpulę, wybieram przepis PS 2026, zmieniam `kat_scianki` z 55 na 52 i widzę zmianę od razu, bez zacięcia.
- W przekroju widzę, jak haczyk wchodzi w kieszonkę i jak występ docisku chowa się pod półką.
- Klikam Drukuj i w Bambu Studio otwiera się płyta z dwiema połówkami i dociskiem, gotowa do cięcia.
- Program wygląda i zachowuje się jak Gapa, Modo czy Rysio: ten sam hover, te same reakcje, te same ustawienia w tym samym miejscu.
