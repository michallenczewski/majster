// Kontrola przepisu PS 2026 bez okna: te same pliki co w programie (renderer/). Zapisuje 3MF i STL do modele/ps2026-domyslne
// (poza repozytorium), sprawdza kolizje części i miejsca drukowane w powietrzu. Kod wyjścia 1, gdy coś, co ma pasować, nie pasuje.
// Uruchomienie: node scripts/model-ps2026.mjs [folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start, narzedzia, policz, wPamieci } from '../renderer/geometria.js';
import ps2026, { wymiary } from '../renderer/przepisy/ps2026.js';
import { domyslne } from '../renderer/przepisy/index.js';
import { stl, mf3 } from '../renderer/eksport.js';
import { razy } from '../renderer/macierze.js';
await start();
const P = domyslne(ps2026), out = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '../modele/ps2026-domyslne');
const W = policz(ps2026, P, false); mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'ps2026-plyta.3mf'), mf3(W.czesci));
writeFileSync(join(out, 'polowka.stl'), stl(W.czesci[0])); writeFileSync(join(out, 'docisk-z-gridem.stl'), stl(W.czesci[1]));

const zle = [], ok = (w, t) => { if (!w) zle.push(t); }, f = (x, n = 3) => +x.toFixed(n);
ok(wPamieci() === 0, 'pamięć Manifolda zwolniona po obliczeniu, zostało: ' + wPamieci());
const szybki = policz(ps2026, P, true);
for (let i = 0; i < 2; i++) ok(Math.abs(szybki.czesci[i].objetosc / W.czesci[i].objetosc - 1) < 0.02, 'szybki podgląd ma prawie tę samą objętość: ' + W.czesci[i].id);

const g = narzedzia(200), [pol, doc] = ps2026.czesci(P, g), w = wymiary(P), A = pol.bryla, B = A.rotate([0, 0, 180]), razem = A.add(B), docisk = doc.bryla;
const vol = m => (m.isEmpty() ? 0 : m.volume()), wsp = (a, b) => f(vol(a.intersect(b))), poloz = (kat, z = 0) => docisk.rotate([0, 0, kat]).translate([0, 0, w.z0 + z]);
const klosz = g.luk(0, 360, [[0, 0], [w.R, 0], [w.R - 60 / Math.tan(w.a), -60], [0, -60]]);
const naPlycie = [pol, doc].flatMap(c => c.sztuki.map(s => c.bryla.transform(razy(s.plyta, c.druk))));
let kolPlyta = 0; naPlycie.forEach((a, i) => naPlycie.slice(i + 1).forEach(b => { kolPlyta += wsp(a, b); }));
const obrot = Object.fromEntries([0, 5, 10, 13, 14, 16, 20, 25, 28, 29, 30].map(k => [k, wsp(poloz(k), razem)]));
// o ile występ zachodzi na ząbek: najmniejsze obniżenie docisku, przy którym go mija (bez folii i półki, patrzymy tylko od połowy grubości występu w górę)
let opor = 0; while (opor < 1 && wsp(poloz(20, -opor), razem.intersect(g.szescian(400, 400, 50).translate([-200, -200, w.z0 + P.docisk_t / 2])))) opor = f(opor + 0.01);
const rozsun = d => wsp(A.translate([0, d / 2, 0]), B.translate([0, -d / 2, 0]));
function wPowietrzu(m) {
  const H = m.boundingBox().max[2], list = []; let prev = m.slice(0.1);
  for (let z = 0.3; z < H; z += 0.2) {
    const cur = m.slice(z), a = cur.subtract(prev.offset(0.5, 'Round')).area();
    if (a > 3) list.push({ z: f(z - 0.1, 1), pole_mm2: f(a, 1) });
    for (const k of cur.decompose()) if (k.area() > 0.05 && k.intersect(prev).area() < 0.001) list.push({ z: f(z - 0.1, 1), wysepka_mm2: f(k.area(), 2) });
    prev = cur;
  }
  return list;
}
ok(wsp(A, B) === 0, 'złożone połówki nie zachodzą na siebie'); ok(wsp(A, klosz) === 0, 'połówka nie wchodzi w klosz');
ok(rozsun(1) > 1, 'haczyk blokuje rozsunięcie połówek'); ok(obrot[0] === 0 && obrot[30] === 0, 'docisk pasuje w pozycji otwartej i zamkniętej');
ok(wsp(poloz(P.obrot, 0.5), razem) > 10, 'zamkniętego docisku nie da się wyjąć'); ok(kolPlyta === 0, 'części na płycie się nie stykają');
ok(Math.max(...W.plyta.max.slice(0, 2), ...W.plyta.min.slice(0, 2).map(x => -x)) < 128, 'części mieszczą się na płycie');
ok(Math.abs(opor - (P.zabek - P.luz_b)) < 0.03, 'ząbek zachodzi na występ o zabek − luz_b, jest: ' + opor); ok(W.czesci.every(c => c.kawalki === 1), 'każda część jest jednym kawałkiem');
console.log(JSON.stringify({ ms: { pelny: f(W.ms, 0), szybki: f(szybki.ms, 0) }, czesci: W.czesci.map(c => [c.id, c.pudelko.max.map((x, i) => f(x - c.pudelko.min[i], 2)), f(c.objetosc / 1000, 2) + ' cm³']),
  plyta: W.plyta, rozsuniecie: { 0.2: rozsun(0.2), 0.5: rozsun(0.5), 1: rozsun(1) }, obrot_kolizja_mm3: obrot, zabek_zachodzi_mm: opor, w_powietrzu: { polowka: wPowietrzu(A.transform(pol.druk)), docisk: wPowietrzu(docisk) } }, null, 1));
console.log(zle.length ? 'NIE PRZESZŁO:\n- ' + zle.join('\n- ') : 'W porządku');
process.exitCode = zle.length ? 1 : 0;
