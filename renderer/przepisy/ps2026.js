// Przepis: kołnierz z filtrem i gridem na klosz IKEA PS 2026. Przeniesiony z ps2026_filtr_grid.scad (te same nazwy
// i wartości domyślne). Jedyna zmiana kształtu: ząbek wystaje spod półki dokładnie o `zabek` (w .scad dwa razy tyle).
// Opis pól przepisu jest w ARCHITEKTURA.md. Napisy po polsku; tłumaczy je okno.
import { przesun, obrocZ, odwroc, razy } from '../macierze.js';
const RAD = Math.PI / 180;
const l = (id, nazwa, domyslna, min, max, krok, jedn, opis, inne) => ({ id, nazwa, domyslna, min, max, krok, jedn, opis, ...inne });
const SC = { scianka: true };   // wymiar, który nie powinien być cieńszy niż 0,8 mm

export function wymiary(p) {
  const a = p.kat_scianki * RAD, R = p.klosz_d / 2, dx = p.luz_klosz / Math.sin(a), Rbo = R + dx + p.fartuch_t / Math.sin(a), Rbi = Rbo - p.burta_t;
  const zl = p.polka_t + p.folia + p.docisk_t + p.luz_b, Rpi = Rbi - p.polka_b;
  return { a, R, dx, Rbo, Rbi, zl, H: zl + p.polka_b_t, Rpi, Rdm: Rpi - 0.4, Rdw: Rbi - 0.3, z0: p.polka_t + p.folia };
}

export default {
  id: 'ps2026', wersja: 1,
  nazwa: 'Kołnierz PS 2026',
  opis: 'Filtr i grid na klosz lampy IKEA PS 2026',
  grupy: [
    { nazwa: 'Klosz', otwarta: true, parametry: [
      l('klosz_d', 'Średnica krawędzi', 160, 120, 200, 0.1, 'mm', 'Zewnętrzna średnica krawędzi klosza. Zmierz suwmiarką.'),
      l('kat_scianki', 'Kąt ścianki', 55, 35, 80, 0.5, '°', 'Kąt ścianki klosza, liczony od poziomu.')] },
    { nazwa: 'Kołnierz', otwarta: true, parametry: [
      l('fartuch_l', 'Długość fartucha', 18, 13, 30, 0.5, 'mm', 'Mierzona wzdłuż ścianki klosza.'),
      l('fartuch_t', 'Grubość fartucha', 2, 0.6, 4, 0.1, 'mm', 'Część, która przylega do klosza od zewnątrz.', SC),
      l('polka_in', 'Głębokość półki', 4, 2, 8, 0.5, 'mm', 'Ile półka wchodzi do środka nad krawędź klosza.'),
      l('polka_t', 'Grubość półki', 1.6, 0.6, 3, 0.1, 'mm', 'Półka, która leży na krawędzi klosza.', SC),
      l('burta_t', 'Grubość burty', 1.6, 0.6, 3, 0.1, 'mm', 'Pionowa ścianka dookoła docisku.', SC),
      l('luz_klosz', 'Luz na kloszu', 0.2, 0, 1, 0.05, 'mm', 'Odstęp między fartuchem a kloszem.'),
      l('folia', 'Grubość folii', 0.3, 0.05, 1, 0.05, 'mm', 'Folia filtrowa pod dociskiem.')] },
    { nazwa: 'Bagnet', parametry: [
      l('docisk_t', 'Grubość docisku', 1.6, 0.6, 3, 0.1, 'mm', 'Pierścień docisku i jego występy.', SC),
      l('wystep_kat', 'Szerokość występu', 15, 8, 20, 0.5, '°', 'Szerokość jednego z czterech występów docisku.'),
      l('przerwa_kat', 'Szerokość przerwy', 25, 16, 35, 0.5, '°', 'Przerwa w półce, w którą wkłada się występ.'),
      l('obrot', 'Kąt zamknięcia', 30, 22, 45, 1, '°', 'O ile przekręca się docisk, aż zaskoczy.'),
      l('polka_b', 'Głębokość półki bagnetu', 3, 1, 5, 0.1, 'mm', 'Ile półka bagnetu wystaje z burty do środka.'),
      l('polka_b_t', 'Grubość półki bagnetu', 1.6, 0.6, 3, 0.1, 'mm', 'Półka, pod którą wchodzi występ docisku.', SC),
      l('luz_b', 'Luz pod półką', 0.15, 0, 0.6, 0.05, 'mm', 'Luz w pionie między występem a półką bagnetu.'),
      l('zabek', 'Wysokość ząbka', 0.4, 0, 1, 0.05, 'mm', 'Ząbek, przez który przeskakuje występ.')] },
    { nazwa: 'Zatrzask połówek', parametry: [
      l('jez_t', 'Grubość języczka', 1.2, 0.6, 2.5, 0.1, 'mm', 'Cieńszy języczek jest bardziej sprężysty.', SC),
      l('jez_w', 'Szerokość języczka', 6, 3, 10, 0.5, 'mm', 'Mierzona wzdłuż fartucha.'),
      l('jez_kat', 'Długość języczka', 11, 6, 18, 0.5, '°', 'Jak daleko języczek wychodzi za styk połówek.'),
      l('hak', 'Głębokość haczyka', 1, 0.3, 1.5, 0.1, 'mm', 'Ile haczyk wchodzi w kieszonkę.')] },
    { nazwa: 'Grid', parametry: [
      { id: 'grid', typ: 'przelacznik', nazwa: 'Grid w docisku', domyslna: true, opis: 'Plaster miodu, który zawęża wiązkę światła.' },
      l('okno_d', 'Średnica okna', 146, 100, 190, 1, 'mm', 'Otwór w docisku, przez który przechodzi światło.'),
      l('komorka', 'Wielkość komórki', 12, 6, 24, 0.5, 'mm', 'Mniejsza komórka mocniej zawęża wiązkę.'),
      l('grid_h', 'Wysokość gridu', 15, 3, 30, 0.5, 'mm', 'Wyższy grid mocniej zawęża wiązkę.'),
      l('grid_t', 'Grubość ścianek', 0.8, 0.4, 2, 0.05, 'mm', 'Ścianki między komórkami.', { scianka: true, gdy: 'grid' })] },
  ],

  // g — narzędzia geometrii z geometria.js; zwracane bryły są w pozycji użytkowej (z = 0 na krawędzi klosza)
  czesci(p, g) {
    const w = wymiary(p), { a, R, dx, Rbo, Rbi, zl, H, Rpi, Rdm, Rdw } = w, c = Math.cos(a), s = Math.sin(a), L = p.fartuch_l;
    const { luk, prostokat, walec, pierscien, suma, otoczka, szescian } = g;
    const profil = [[R - p.polka_in, 0], [R + dx, 0], [R + dx - L * c, -L * s], [R + dx - L * c + p.fartuch_t / s, -L * s],
      [Rbo, 0], [Rbo, H], [Rbi, H], [Rbi, p.polka_t], [R - p.polka_in, p.polka_t]];
    // półki bagnetu, ograniczniki i ząbki: symetria co 90°, więc obie połówki są identyczne
    const bagnet = [];
    for (const q of [0, 90, 180, 270]) {
      bagnet.push(luk(q + p.przerwa_kat / 2, 90 - p.przerwa_kat, prostokat(Rpi, zl, Rbi - Rpi + 0.01, p.polka_b_t)));
      bagnet.push(luk(q + p.obrot + p.wystep_kat / 2, 5, prostokat(Rpi, p.polka_t + p.folia + 0.1, Rbi - Rpi + 0.01, zl - p.polka_t - p.folia)));
      if (p.zabek > 0) {
        // ten sam walec co w .scad (promień 2 × zabek), ale podniesiony: spod półki wystaje tylko `zabek`; góra ucięta równo z burtą
        const r = p.zabek * 2, z = walec(r, Rbi - Rpi, 24).translate([0, 0, -(Rbi - Rpi) / 2]).rotate([0, 90, 0]).translate([(Rpi + Rbi) / 2, 0, zl + r - p.zabek]);
        bagnet.push(z.intersect(szescian(4 * Rbo, 4 * Rbo, 100).translate([-2 * Rbo, -2 * Rbo, H - 100])).rotate([0, 0, q + p.obrot - p.wystep_kat / 2 - 1.2]));
      }
    }
    // zatrzask na styku: t — odległość po skosie fartucha, n — odległość od jego zewnętrznej powierzchni
    const sm = L / 2, Pz = (t, n) => [Rbo - t * c + n * s, -t * s - n * c];
    const pasek = (n0, n1, t0 = sm - p.jez_w / 2, t1 = sm + p.jez_w / 2) => [Pz(t0, n0), Pz(t1, n0), Pz(t1, n1), Pz(t0, n1)];
    const J = p.jez_kat, o = 0.15;
    const jezyczek = suma([
      luk(-J, J + 3, pasek(o, o + p.jez_t)), luk(0, 3, pasek(-0.6, o + p.jez_t)),
      otoczka([luk(-J, 0.2, pasek(o - 0.01, o + p.jez_t)), luk(-J + 1.6, 0.2, pasek(o - p.hak, o + p.jez_t))]),
      luk(-J + 1.6, 1.4, pasek(o - p.hak, o + p.jez_t))]);
    const kieszonka = luk(180 - J - 0.3, 3.5, pasek(-p.hak - 0.45, 1, sm - p.jez_w / 2 - 0.4, sm + p.jez_w / 2 + 0.4));
    const D = 4 * Rbo, polowka = suma([luk(0, 360, profil), ...bagnet]).intersect(szescian(D, D, 200).translate([-D / 2, 0, -100])).add(jezyczek).subtract(kieszonka);

    const cz = [pierscien(Rdm, p.okno_d / 2, p.docisk_t)];
    for (const q of [0, 90, 180, 270]) cz.push(luk(q - p.wystep_kat / 2, p.wystep_kat, prostokat(p.okno_d / 2, 0, Rdw - p.okno_d / 2, p.docisk_t)));
    if (p.grid) {
      const d = p.okno_d + 0.5, Rc = p.komorka / Math.sqrt(3), r = (p.komorka - p.grid_t) / Math.sqrt(3), n = Math.ceil(d / p.komorka) + 1, otwory = [];
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const x = i * 1.5 * Rc, y = j * p.komorka + (Math.abs(i) % 2 ? p.komorka / 2 : 0);
        if (Math.hypot(x, y) < d / 2 + r) otwory.push(walec(r, p.grid_h + 2, 6).translate([x, y, -1]));
      }
      cz.push(pierscien(p.okno_d / 2 + p.grid_t, p.okno_d / 2, p.grid_h), walec(d / 2, p.grid_h).subtract(suma(otwory)));
    }
    const docisk = suma(cz), k = Rbo * 0.68 * Math.SQRT1_2;   // części na płycie leżą po przekątnej, lewy przedni róg zostaje wolny
    return [
      { id: 'polowka', nazwa: 'Połówka', kolor: ['polowka', 'polowka2'], bryla: polowka, druk: odwroc(H),
        sztuki: [
          { zlozone: obrocZ(0), rozsun: [0, 45, 0], plyta: razy(przesun(-k, k), obrocZ(225)) },
          { zlozone: obrocZ(180), rozsun: [0, -45, 0], plyta: razy(przesun(k, -k), obrocZ(45)) }] },
      { id: 'docisk', nazwa: p.grid ? 'Docisk z gridem' : 'Docisk', kolor: ['docisk'], bryla: docisk, druk: przesun(0, 0, 0),
        sztuki: [{ zlozone: razy(przesun(0, 0, w.z0), obrocZ(p.obrot)), rozsun: [0, 0, 70], obrocRozlozone: -p.obrot, plyta: obrocZ(45) }] },
    ];
  },

  // pokazywane półprzezroczyście, nie do druku
  kontekst(p, g) {
    const w = wymiary(p), r = 24, h = (w.R - r) * Math.tan(w.a), t = 0.8, rf = Math.min(w.Rbi - 0.3, p.klosz_d / 2 + 0.5);
    return [
      { id: 'folia', kolor: 'folia', krycie: 0.5, bryla: g.walec(rf, p.folia), zlozone: przesun(0, 0, p.polka_t), rozsun: [0, 0, 35] },
      { id: 'klosz', kolor: 'klosz', krycie: 0.22, zlozone: przesun(0, 0, 0), rozsun: [0, 0, 0],
        bryla: g.luk(0, 360, [[w.R, 0], [r, -h], [r, -h - 26], [r - t, -h - 26], [r - t, -h], [w.R - t / Math.sin(w.a), 0]]) },
    ];
  },

  // [napis, wartości wstawiane w miejsce {…}]
  ostrzezenia(p) {
    const w = wymiary(p), o = [], zab = p.zabek - p.luz_b;
    if (zab > 0.4) o.push(['Ząbek zachodzi na występ docisku o {mm} mm. Docisk może się nie przekręcić.', { mm: zab }]);
    if (p.zabek > 0 && zab <= 0) o.push(['Ząbek nie sięga występu, więc docisk nie kliknie.', {}]);
    if (p.wystep_kat >= p.przerwa_kat) o.push(['Występ docisku nie mieści się w przerwie.', {}]);
    if (p.obrot - p.wystep_kat / 2 - 1.2 < p.przerwa_kat / 2 || p.obrot + p.wystep_kat / 2 + 5 > 90 - p.przerwa_kat / 2) o.push(['Przy tym kącie zamknięcia występ, ząbek albo ogranicznik wychodzi poza półkę bagnetu.', {}]);
    if (p.okno_d / 2 + (p.grid ? p.grid_t : 0) > w.Rdm - 1) o.push(['Okno jest za duże i nie zostaje dość miejsca na pierścień docisku.', {}]);
    if (p.hak + 0.45 > p.fartuch_t - 0.2) o.push(['Kieszonka na haczyk przebija fartuch albo zostawia bardzo cienką ściankę.', {}]);
    if (p.jez_w + 0.8 > p.fartuch_l - 2) o.push(['Języczek jest za szeroki na ten fartuch.', {}]);
    o.push(['Półka i języczek połówki zaczynają się w powietrzu, więc potrzebne są podpory.', {}]);
    return o;
  },
};
