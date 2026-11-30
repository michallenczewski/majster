// IKEA PS 2026 (G2402) – kołnierz na klosz z filtrem (folia) i gridem, zatrzaski + bagnet
// Klosz: stalowy stożek, wylot Ø160 mm (wg IKEA), GU10 LED maks. 7,5 W.
//
// Części (3 wydruki, bez podpór):
//   POLOWKA x2 (identyczne) – fartuch przylegający do stożka + półka na krawędzi + burta z półkami bagnetu.
//       Na każdym styku: z jednej strony sprężysty języczek z haczykiem, z drugiej kieszonka.
//       Dosunięte do siebie na kloszu robią "klik" i same się trzymają.
//   DOCISK z gridem – 4 występy na obwodzie. Wkładasz występami w 4 przerwy burty,
//       przekręcasz o 30° w lewo (przeciwnie do wskazówek zegara) – występy wchodzą pod półki,
//       przeskakują przez ząbek ("klik") i opierają się o ogranicznik. Dociskają folię i spinają połówki.
// Montaż: połówki na klosz (klik) -> folia Ø161 mm -> docisk, obrót 30° (klik).

/* [Klosz – ZMIERZ] */
klosz_d = 160;        // zewnętrzna średnica krawędzi klosza
kat_scianki = 55;     // kąt ścianki od poziomu; pomiar: atan(H / ((klosz_d - d_szyjki)/2))

/* [Kołnierz] */
fartuch_l = 18;       // długość fartucha wzdłuż ścianki
fartuch_t = 2;        // grubość fartucha
polka_in = 4;         // ile półka wchodzi do środka nad krawędź
polka_t = 1.6;        // grubość półki
burta_t = 1.6;        // grubość burty
luz_klosz = 0.2;      // luz fartucha na kloszu
folia = 0.3;          // grubość folii

/* [Bagnet] */
docisk_t = 1.6;       // grubość pierścienia docisku i jego występów
wystep_kat = 15;      // szerokość kątowa występu docisku
przerwa_kat = 25;     // szerokość kątowa przerwy w półce burty
obrot = 30;           // kąt przekręcenia do zablokowania
polka_b = 3;          // ile półka bagnetu wystaje do środka z burty
polka_b_t = 1.6;      // grubość półki bagnetu
luz_b = 0.15;         // luz pionowy pod półką
zabek = 0.4;          // wysokość ząbka zatrzasku pod półką

/* [Zatrzask połówek] */
jez_t = 1.2;          // grubość języczka
jez_w = 6;            // szerokość języczka (wzdłuż fartucha)
jez_kat = 11;         // jak daleko języczek wychodzi za styk (stopnie)
hak = 1.0;            // głębokość haczyka

/* [Grid] */
okno_d = 146;
grid = true;
komorka = 12;
grid_h = 15;
grid_t = 0.8;

/* [Wydruk] */
czesc = "wszystko";   // "polowka", "docisk", "wszystko"

$fn = 200;

R   = klosz_d / 2;
a   = kat_scianki;
dx  = luz_klosz / sin(a);
Rbo = R + dx + fartuch_t / sin(a);         // zewnętrzny promień burty
Rbi = Rbo - burta_t;                       // wewnętrzny promień burty
zl  = polka_t + folia + docisk_t + luz_b;  // spód półki bagnetu
H   = zl + polka_b_t;                      // góra burty
Rpi = Rbi - polka_b;                       // wewnętrzny promień półki bagnetu
Rdm = Rpi - 0.4;                           // promień pierścienia docisku
Rdw = Rbi - 0.3;                           // promień występów docisku

// ---------- profil kołnierza (r, z), z=0 na krawędzi klosza ----------
module profil() {
  polygon([
    [R - polka_in, 0], [R + dx, 0],
    [R + dx - fartuch_l*cos(a), -fartuch_l*sin(a)],
    [R + dx - fartuch_l*cos(a) + fartuch_t/sin(a), -fartuch_l*sin(a)],
    [Rbo, 0], [Rbo, H], [Rbi, H], [Rbi, polka_t], [R - polka_in, polka_t]
  ]);
}
module luk(od, kat) rotate([0, 0, od]) rotate_extrude(angle = kat) children();

// półki bagnetu, ograniczniki i ząbki – symetria co 90° (połówki identyczne)
module bagnet() {
  for (c = [0, 90, 180, 270]) {
    luk(c + przerwa_kat/2, 90 - przerwa_kat)
      translate([Rpi, zl]) square([Rbi - Rpi + 0.01, polka_b_t]);
    // ogranicznik: koniec drogi występu
    luk(c + obrot + wystep_kat/2, 5)
      translate([Rpi, polka_t + folia + 0.1]) square([Rbi - Rpi + 0.01, zl - polka_t - folia]);
    // ząbek pod półką, tuż za występem w pozycji zamkniętej
    rotate([0, 0, c + obrot - wystep_kat/2 - 1.2])
      translate([(Rpi + Rbi)/2, 0, zl]) rotate([0, 90, 0])
        cylinder(r = zabek*2, h = Rbi - Rpi, center = true, $fn = 24);
  }
}

// ---------- zatrzask na styku (na zewnętrznej powierzchni fartucha) ----------
sm = fartuch_l / 2;                         // środek fartucha (odległość po skosie)
function Pz(s, g) = [Rbo - s*cos(a) + g*sin(a), -s*sin(a) - g*cos(a)];  // punkt na zewn. pow. + g po normalnej
module pasek(g0, g1, s0 = sm - jez_w/2, s1 = sm + jez_w/2)
  polygon([Pz(s0, g0), Pz(s1, g0), Pz(s1, g1), Pz(s0, g1)]);

module jezyczek() {   // przy styku 0°, wychodzi w kąty ujemne (na drugą połówkę)
  luk(-jez_kat, jez_kat + 3) pasek(0.15, 0.15 + jez_t);          // sprężysta blaszka
  luk(0, 3) pasek(-0.6, 0.15 + jez_t);                             // zakotwienie we własnym fartuchu
  hull() {                                                          // najazd haczyka
    luk(-jez_kat, 0.2) pasek(0.15 - 0.01, 0.15 + jez_t);
    luk(-jez_kat + 1.6, 0.2) pasek(0.15 - hak, 0.15 + jez_t);
  }
  luk(-jez_kat + 1.6, 1.4) pasek(0.15 - hak, 0.15 + jez_t);        // haczyk (czoło blokujące przy -jez_kat+3)
}
module kieszonka()    // przy styku 180°, na haczyk drugiej połówki
  luk(180 - jez_kat - 0.3, 3.5) pasek(-hak - 0.45, 1, sm - jez_w/2 - 0.4, sm + jez_w/2 + 0.4);

// ---------- części ----------
module polowka_uzytkowa() {
  difference() {
    union() {
      intersection() {
        union() { rotate_extrude() profil(); bagnet(); }
        translate([-200, 0, -100]) cube([400, 200, 200]);       // połowa y>=0
      }
      jezyczek();
    }
    kieszonka();
  }
}
// do druku: góra burty na stole, fartuch idzie w górę (35° od pionu)
module polowka() translate([0, 0, H]) rotate([180, 0, 0]) polowka_uzytkowa();

module pierscien(ro, ri, h)
  difference() { cylinder(r = ro, h = h); translate([0, 0, -1]) cylinder(r = ri, h = h + 2); }

module plaster(d, h) {
  Rc = komorka / sqrt(3);
  r  = (komorka - grid_t) / sqrt(3);
  n  = ceil(d / komorka) + 1;
  difference() {
    cylinder(r = d/2, h = h);
    for (i = [-n:n], j = [-n:n])
      translate([i*1.5*Rc, j*komorka + (abs(i) % 2 == 1 ? komorka/2 : 0), -1])
        cylinder(r = r, h = h + 2, $fn = 6);
  }
}

module docisk() {
  pierscien(Rdm, okno_d/2, docisk_t);
  for (c = [0, 90, 180, 270])
    luk(c - wystep_kat/2, wystep_kat) translate([okno_d/2, 0]) square([Rdw - okno_d/2, docisk_t]);
  if (grid) {
    pierscien(okno_d/2 + grid_t, okno_d/2, grid_h);
    plaster(okno_d + 0.5, grid_h);
  }
}

if (czesc == "polowka")  polowka();
if (czesc == "docisk")   docisk();
if (czesc == "wszystko") {
  polowka();
  translate([0, -10, 0]) rotate([0, 0, 180]) polowka();  // druga kopia do druku (ta sama część)
  translate([2*Rbo + 15, 0, 0]) docisk();
}
