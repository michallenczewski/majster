// Silnik geometrii: Manifold i proste narzędzia, z których korzystają przepisy. Działa w wątku (watek.js) i w Node (scripts/).
import Module from './vendor/manifold/manifold.js';
import { razy, pudelko, JEDN } from './macierze.js';

let W = null;
const zywe = new Set();   // obiekty z pamięci WASM; przeglądarka sama ich nie zwalnia
function sledz(x) {
  if (Array.isArray(x)) x.forEach(sledz);
  else if (x && (x instanceof W.Manifold || x instanceof W.CrossSection)) zywe.add(x);
  return x;
}
export async function start() {
  if (W) return;
  const m = await Module(); m.setup(); W = m;
  // każda bryła i każdy przekrój utworzony przez przepis jest zapamiętany, a po obliczeniu zwolniony
  for (const K of [W.Manifold, W.CrossSection]) for (const cel of [K, K.prototype]) for (const n of Object.getOwnPropertyNames(cel)) {
    const d = Object.getOwnPropertyDescriptor(cel, n);
    if (['constructor', 'prototype', 'delete', 'deleteLater', 'isDeleted', 'isAliasOf', 'clone', 'length', 'name'].includes(n) || typeof d.value !== 'function' || !d.writable) continue;
    cel[n] = function (...a) { return sledz(d.value.apply(this, a)); };
  }
}
export const wPamieci = () => zywe.size;
// to, czego nie udało się zwolnić, zostaje na liście, żeby kontrola (wPamieci) to pokazała
function zwolnij() { for (const x of zywe) try { if (!x.isDeleted()) x.delete(); zywe.delete(x); } catch (e) {} }

export function narzedzia(segmenty) {
  const { Manifold, CrossSection } = W;
  const lewo = pts => (pts.reduce((v, q, i) => { const n = pts[(i + 1) % pts.length]; return v + q[0] * n[1] - q[1] * n[0]; }, 0) < 0 ? [...pts].reverse() : pts);
  const walec = (r, h, n = segmenty) => Manifold.cylinder(h, r, r, n);
  return {
    Manifold, CrossSection,
    luk: (od, kat, pts) => Manifold.revolve(CrossSection.ofPolygons([lewo(pts)]), segmenty, kat).rotate([0, 0, od]),
    prostokat: (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]],
    walec, szescian: (x, y, z) => Manifold.cube([x, y, z]),
    pierscien: (ro, ri, h) => walec(ro, h).subtract(walec(ri, h + 2).translate([0, 0, -1])),
    suma: l => Manifold.union(l), otoczka: l => Manifold.hull(l),
  };
}

// siatka do wyświetlenia i eksportu: wspólne wierzchołki scalone, wierzchołki x, y, z po kolei
function siatka(m) {
  const s = m.getMesh(), n = s.numProp, ile = s.vertProperties.length / n, na = new Uint32Array(ile).map((_, i) => i);
  if (s.mergeFromVert) s.mergeFromVert.forEach((f, i) => { na[f] = s.mergeToVert[i]; });
  const v = new Float32Array(ile * 3), t = new Uint32Array(s.triVerts.length);
  for (let i = 0; i < ile; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = s.vertProperties[i * n + k];
  for (let i = 0; i < t.length; i++) t[i] = na[s.triVerts[i]];
  return { v, t };
}
// krawędzie ostrzejsze niż 25° (do narysowania linii)
function krawedzie({ v, t }) {
  const N = new Float32Array(t.length), kto = new Map(), out = [], cos = Math.cos(25 * Math.PI / 180), ile = v.length / 3;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, d = Math.hypot(x, y, z) || 1;
    N[i] = x / d; N[i + 1] = y / d; N[i + 2] = z / d;
  }
  for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) {
    const p = t[i + k], q = t[i + (k + 1) % 3], klucz = Math.min(p, q) * ile + Math.max(p, q), j = kto.get(klucz);
    if (j === undefined) { kto.set(klucz, i); continue; }
    if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] < cos) out.push(v[p * 3], v[p * 3 + 1], v[p * 3 + 2], v[q * 3], v[q * 3 + 1], v[q * 3 + 2]);
  }
  return new Float32Array(out);
}

// Pełny wynik przepisu jako zwykłe dane (da się je wysłać z wątku). szybko = podgląd w trakcie przeciągania suwaka.
export function policz(przepis, p, szybko) {
  const t0 = performance.now();
  try {
    const g = narzedzia(szybko ? 72 : 200);
    const czesci = przepis.czesci(p, g).map(c => {
      const s = siatka(c.bryla), stan = String(c.bryla.status());
      if (stan !== 'NoError' || !s.t.length) throw new Error(c.id + ': ' + stan);
      return { id: c.id, nazwa: c.nazwa, kolor: c.kolor, druk: c.druk, sztuki: c.sztuki, ...s, linie: krawedzie(s),
        objetosc: c.bryla.volume(), kawalki: szybko ? 1 : c.bryla.decompose().length, pudelko: pudelko(s.v, c.druk) };
    });
    uloz(czesci);
    const kontekst = (przepis.kontekst ? przepis.kontekst(p, g) : []).map(({ bryla, ...c }) => ({ ...c, ...siatka(bryla) }));
    return { czesci, kontekst, plyta: calosc(czesci), szybko: !!szybko, ms: performance.now() - t0 };
  } finally { zwolnij(); }
}
// Części bez własnego miejsca na płycie kładziemy rzędami, z odstępem 5 mm, wyśrodkowane.
function uloz(czesci) {
  if (czesci.every(c => c.sztuki.every(s => s.plyta))) return;
  const el = czesci.flatMap(c => c.sztuki.map(s => ({ s, b: c.pudelko, w: c.pudelko.max[0] - c.pudelko.min[0], h: c.pudelko.max[1] - c.pudelko.min[1] }))).sort((a, b) => b.h - a.h);
  const O = 5, S = 246; let x = 0, y = 0, rzad = 0, sz = 0;
  for (const e of el) { if (x && x + e.w > S) { x = 0; y += rzad + O; rzad = 0; } e.x = x; e.y = y; x += e.w + O; sz = Math.max(sz, x - O); rzad = Math.max(rzad, e.h); }
  for (const e of el) e.s.plyta = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, e.x - sz / 2 - e.b.min[0], e.y - (y + rzad) / 2 - e.b.min[1], 0, 1];
}
function calosc(czesci) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const c of czesci) for (const s of c.sztuki) { const b = pudelko(c.v, razy(s.plyta || JEDN, c.druk)); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], b.min[k]); max[k] = Math.max(max[k], b.max[k]); } }
  return { min, max };
}
