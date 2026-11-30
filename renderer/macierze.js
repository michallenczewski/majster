// Macierze 4 × 4 zapisane kolumnami (jak w three.js i Manifold.transform). Kąty w stopniach, wymiary w milimetrach.
const R = Math.PI / 180;
export const przesun = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const obrocZ = k => { const c = Math.cos(k * R), s = Math.sin(k * R); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const odwroc = h => [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, h, 1];   // obrót o 180° wokół X i podniesienie o h
export const JEDN = przesun(0, 0, 0);
export function razy(...ms) {
  return ms.reduce((a, b) => { const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o; });
}
export const punkt = (m, x, y, z) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
// pudełko siatki (wierzchołki x, y, z po kolei) po przekształceniu
export function pudelko(v, m = JEDN) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) {
    const q = m[k] * v[i] + m[4 + k] * v[i + 1] + m[8 + k] * v[i + 2] + m[12 + k];
    if (q < min[k]) min[k] = q; if (q > max[k]) max[k] = q;
  }
  return { min, max };
}
