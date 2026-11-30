// Kołnierz PS 2026 jako pliki do druku: ps2026_filtr_grid.scad przeniesiony 1:1 do Manifolda (te same nazwy i wartości domyślne).
// Zapisuje modele/ps2026-domyslne/*.stl i płytę 3MF (pliki wynikowe, poza repozytorium) oraz sprawdza szczelność i kolizje części. Niczego w geometrii nie poprawia.
// Manifold (Apache-2.0) i fflate (MIT) bierze z sąsiedniego Modo. Uruchomienie: node scripts/model-ps2026.mjs [folder]
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), vendor = join(root, '../modo/renderer/vendor');
const lib = f => import(pathToFileURL(join(vendor, f)).href);
const W = await (await lib('manifold/manifold.js')).default(); W.setup();
const { Manifold, CrossSection } = W;
const fflate = await lib('fflate/' + readdirSync(join(vendor, 'fflate')).find(f => /\.m?js$/.test(f)));

export const P = {
  klosz_d: 160, kat_scianki: 55, fartuch_l: 18, fartuch_t: 2, polka_in: 4, polka_t: 1.6, burta_t: 1.6, luz_klosz: 0.2, folia: 0.3,
  docisk_t: 1.6, wystep_kat: 15, przerwa_kat: 25, obrot: 30, polka_b: 3, polka_b_t: 1.6, luz_b: 0.15, zabek: 0.4,
  jez_t: 1.2, jez_w: 6, jez_kat: 11, hak: 1.0, okno_d: 146, grid: true, komorka: 12, grid_h: 15, grid_t: 0.8,
};
const FN = 200, rad = Math.PI / 180;

function model(p) {
  const a = p.kat_scianki * rad, c = Math.cos(a), s = Math.sin(a), L = p.fartuch_l;
  const R = p.klosz_d / 2, dx = p.luz_klosz / s, Rbo = R + dx + p.fartuch_t / s, Rbi = Rbo - p.burta_t;
  const zl = p.polka_t + p.folia + p.docisk_t + p.luz_b, H = zl + p.polka_b_t, Rpi = Rbi - p.polka_b, Rdm = Rpi - 0.4, Rdw = Rbi - 0.3;
  const poly = pts => new CrossSection([pts], 'EvenOdd');
  const ccw = pts => pts.reduce((v, q, i) => { const n = pts[(i + 1) % pts.length]; return v + q[0] * n[1] - q[1] * n[0]; }, 0) < 0 ? [...pts].reverse() : pts;
  const luk = (od, kat, pts) => Manifold.revolve(poly(ccw(pts)), FN, kat).rotate([0, 0, od]);
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const cyl = (r, h, n = FN) => Manifold.cylinder(h, r, r, n);

  const profil = [[R - p.polka_in, 0], [R + dx, 0], [R + dx - L * c, -L * s], [R + dx - L * c + p.fartuch_t / s, -L * s],
    [Rbo, 0], [Rbo, H], [Rbi, H], [Rbi, p.polka_t], [R - p.polka_in, p.polka_t]];
  const bagnet = [];
  for (const q of [0, 90, 180, 270]) {
    bagnet.push(luk(q + p.przerwa_kat / 2, 90 - p.przerwa_kat, rect(Rpi, zl, Rbi - Rpi + 0.01, p.polka_b_t)));
    bagnet.push(luk(q + p.obrot + p.wystep_kat / 2, 5, rect(Rpi, p.polka_t + p.folia + 0.1, Rbi - Rpi + 0.01, zl - p.polka_t - p.folia)));
    bagnet.push(Manifold.cylinder(Rbi - Rpi, p.zabek * 2, p.zabek * 2, 24, true).rotate([0, 90, 0]).translate([(Rpi + Rbi) / 2, 0, zl])
      .rotate([0, 0, q + p.obrot - p.wystep_kat / 2 - 1.2]));
  }
  const sm = L / 2, Pz = (t, g) => [Rbo - t * c + g * s, -t * s - g * c];
  const pasek = (g0, g1, s0 = sm - p.jez_w / 2, s1 = sm + p.jez_w / 2) => [Pz(s0, g0), Pz(s1, g0), Pz(s1, g1), Pz(s0, g1)];
  const J = p.jez_kat, g = 0.15;
  const hak = luk(-J + 1.6, 1.4, pasek(g - p.hak, g + p.jez_t));
  const jezyczek = Manifold.union([
    luk(-J, J + 3, pasek(g, g + p.jez_t)), luk(0, 3, pasek(-0.6, g + p.jez_t)),
    Manifold.hull([luk(-J, 0.2, pasek(g - 0.01, g + p.jez_t)), luk(-J + 1.6, 0.2, pasek(g - p.hak, g + p.jez_t))]), hak]);
  const kieszonka = luk(180 - J - 0.3, 3.5, pasek(-p.hak - 0.45, 1, sm - p.jez_w / 2 - 0.4, sm + p.jez_w / 2 + 0.4));
  const pelny = Manifold.union([luk(0, 360, profil), ...bagnet]);
  const polowa = pelny.intersect(Manifold.cube([400, 200, 200]).translate([-200, 0, -100]));
  const uzytkowa = polowa.add(jezyczek).subtract(kieszonka);

  const pierscien = (ro, ri, h) => cyl(ro, h).subtract(cyl(ri, h + 2).translate([0, 0, -1]));
  const czesci = [pierscien(Rdm, p.okno_d / 2, p.docisk_t)];
  for (const q of [0, 90, 180, 270]) czesci.push(luk(q - p.wystep_kat / 2, p.wystep_kat, rect(p.okno_d / 2, 0, Rdw - p.okno_d / 2, p.docisk_t)));
  if (p.grid) {
    const d = p.okno_d + 0.5, Rc = p.komorka / Math.sqrt(3), r = (p.komorka - p.grid_t) / Math.sqrt(3), n = Math.ceil(d / p.komorka) + 1, otwory = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = i * 1.5 * Rc, y = j * p.komorka + (Math.abs(i) % 2 ? p.komorka / 2 : 0);
      if (Math.hypot(x, y) < d / 2 + r) otwory.push(cyl(r, p.grid_h + 2, 6).translate([x, y, -1]));
    }
    czesci.push(pierscien(p.okno_d / 2 + p.grid_t, p.okno_d / 2, p.grid_h), cyl(d / 2, p.grid_h).subtract(Manifold.union(otwory)));
  }
  const docisk = Manifold.union(czesci);
  const klosz = Manifold.revolve(poly(ccw([[0, 0], [R, 0], [R - 60 * c / s, -60], [0, -60]])), FN, 360);
  return { uzytkowa, polowka: uzytkowa.rotate([180, 0, 0]).translate([0, 0, H]), docisk, klosz, hak, kieszonka,
    w: { Rbo, Rbi, zl, H, Rpi, Rdm, Rdw, z0: p.polka_t + p.folia } };
}

/* ---------- zapis ---------- */
function siatka(m) {
  const g = m.getMesh(), n = g.numProp, v = [], t = [];
  for (let i = 0; i < g.vertProperties.length; i += n) v.push([g.vertProperties[i], g.vertProperties[i + 1], g.vertProperties[i + 2]]);
  for (let i = 0; i < g.triVerts.length; i += 3) t.push([g.triVerts[i], g.triVerts[i + 1], g.triVerts[i + 2]]);
  if (g.mergeFromVert) { const to = new Map([...g.mergeFromVert].map((f, i) => [f, g.mergeToVert[i]])); for (const q of t) for (let k = 0; k < 3; k++) if (to.has(q[k])) q[k] = to.get(q[k]); }
  return { v, t };
}
function stl(m) {
  const { v, t } = siatka(m), b = Buffer.alloc(84 + t.length * 50); b.write('Majster', 0); b.writeUInt32LE(t.length, 80);
  t.forEach((q, i) => { const [A, B, C] = q.map(k => v[k]), u = B.map((x, k) => x - A[k]), w = C.map((x, k) => x - A[k]);
    let nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...nn) || 1; nn = nn.map(x => x / l);
    [...nn, ...A, ...B, ...C].forEach((x, k) => b.writeFloatLE(x, 84 + i * 50 + k * 4)); });
  return b;
}
function mf3(czesci) {   // [{ nazwa, m, kopie: [macierz 3MF, 12 liczb] }]
  const obj = [], item = [];
  czesci.forEach(({ nazwa, m, kopie }, i) => { const { v, t } = siatka(m), id = i + 1;
    obj.push(`<object id="${id}" type="model" name="${nazwa}"><mesh><vertices>${v.map(q => `<vertex x="${q[0].toFixed(5)}" y="${q[1].toFixed(5)}" z="${q[2].toFixed(5)}"/>`).join('')}</vertices><triangles>${t.map(q => `<triangle v1="${q[0]}" v2="${q[1]}" v3="${q[2]}"/>`).join('')}</triangles></mesh></object>`);
    for (const k of kopie) item.push(`<item objectid="${id}" transform="${k.map(x => +x.toFixed(6)).join(' ')}"/>`); });
  const x = '<?xml version="1.0" encoding="UTF-8"?>\n', e = s => fflate.strToU8(x + s);
  return Buffer.from(fflate.zipSync({
    '[Content_Types].xml': e('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': e('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': e(`<model unit="millimeter" xml:lang="pl" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${obj.join('')}</resources><build>${item.join('')}</build></model>`),
  }));
}

const M = model(P), { uzytkowa: A, docisk, w } = M;
const out = process.argv[2] || join(root, 'modele/ps2026-domyslne'); mkdirSync(out, { recursive: true });
// płyta 256 × 256: połówka, docisk, połówka po przekątnej (jak w makiecie); lewy przedni róg zostaje wolny
const mac = (deg, x, y) => { const c = Math.cos(deg * rad), s = Math.sin(deg * rad); return [c, s, 0, -s, c, 0, 0, 0, 1, x, y, 0]; };
const gg = w.Rbo * 0.68 * Math.SQRT1_2, kopie = [mac(45 + 180, 128 - gg, 128 + gg), mac(45, 128 + gg, 128 - gg)];
writeFileSync(join(out, 'polowka.stl'), stl(M.polowka)); writeFileSync(join(out, 'docisk-z-gridem.stl'), stl(docisk));
writeFileSync(join(out, 'ps2026-plyta.3mf'), mf3([{ nazwa: 'Połówka', m: M.polowka, kopie }, { nazwa: 'Docisk z gridem', m: docisk, kopie: [mac(45, 128, 128)] }]));

/* ---------- kontrola ---------- */
const B = A.rotate([0, 0, 180]), razem = A.add(B), poloz = (kat, z = 0) => docisk.rotate([0, 0, kat]).translate([0, 0, w.z0 + z]);
const vol = m => (m.isEmpty() ? 0 : m.volume()), wsp = (a, b) => vol(a.intersect(b)), f = (x, n = 3) => +x.toFixed(n);
const opis = m => { const b = m.boundingBox(); return { status: String(m.status()), czesci: m.decompose().length, mm: b.max.map((x, i) => f(x - b.min[i], 2)), cm3: f(m.volume() / 1000, 2), trojkaty: m.numTri() }; };
const naplycie = [...kopie.map(k => [M.polowka, k]), [docisk, mac(45, 128, 128)]].map(([m, k]) => m.transform([k[0], k[1], k[2], 0, k[3], k[4], k[5], 0, k[6], k[7], k[8], 0, k[9], k[10], k[11], 1]));
const bb = naplycie.map(m => m.boundingBox());
// druk w powietrzu: w każdej warstwie 0,2 mm pole, którego nie ma nad poprzednią warstwą poszerzoną o 0,5 mm
function wPowietrzu(m) {
  const H = m.boundingBox().max[2], list = []; let prev = m.slice(0.1);
  for (let z = 0.3; z < H; z += 0.2) { const cur = m.slice(z), wisi = cur.subtract(prev.offset(0.5, 'Round')), a = wisi.area();
    if (a > 3) { const b = wisi.bounds(); list.push({ z: f(z - 0.1, 1), pole_mm2: f(a, 1), x: [f(b.min[0], 0), f(b.max[0], 0)], y: [f(b.min[1], 0), f(b.max[1], 0)] }); }
    // osobna wysepka: kawałek warstwy, pod którym nie ma niczego, choćby był mały
    for (const k of cur.decompose()) if (k.area() > 0.05 && k.intersect(prev).area() < 0.001) { const b = k.bounds(); list.push({ z: f(z - 0.1, 1), wysepka_mm2: f(k.area(), 2), x: [f(b.min[0], 1), f(b.max[0], 1)], y: [f(b.min[1], 1), f(b.max[1], 1)] }); }
    prev = cur; }
  return list;
}
const wynik = {
  w_powietrzu: { polowka: wPowietrzu(M.polowka), docisk: wPowietrzu(docisk) },
  polowka: opis(M.polowka), docisk: opis(docisk), promienie: Object.fromEntries(Object.entries(w).map(([k, v]) => [k, f(v)])),
  plyta: { min: [0, 1].map(i => f(Math.min(...bb.map(b => b.min[i])), 2)), max: [0, 1].map(i => f(Math.max(...bb.map(b => b.max[i])), 2)), kolizje: f(wsp(naplycie[0], naplycie[1]) + wsp(naplycie[0], naplycie[2]) + wsp(naplycie[1], naplycie[2])) },
  polowki_zlozone_kolizja_mm3: f(wsp(A, B)), polowka_a_klosz_mm3: f(wsp(A, M.klosz)),
  haczyk: { objetosc: f(vol(M.hak)), w_kieszonce_drugiej: f(wsp(M.hak, M.kieszonka.rotate([0, 0, 180]))), rozsuniecie_mm_kolizja: Object.fromEntries([0.2, 0.5, 1, 2].map(d => [d, f(wsp(A.translate([0, d / 2, 0]), B.translate([0, -d / 2, 0])))])) },
  docisk_zamkniety_kolizja_mm3: f(wsp(poloz(P.obrot), razem)),
  docisk_wkladanie_kat0: Object.fromEntries([0, 1, 2, 3, 5, 8].map(z => [z, f(wsp(poloz(0, z), razem))])),
  docisk_obrot: Object.fromEntries([0, 5, 10, 12, 13, 14, 16, 20, 25, 28, 29, 29.5, 30].map(k => [k, f(wsp(poloz(k), razem))])),
  docisk_zamkniety_podniesiony: Object.fromEntries([0.1, 0.15, 0.2, 0.5].map(z => [z, f(wsp(poloz(P.obrot, z), razem))])),
};
console.log(JSON.stringify(wynik, null, 1));
