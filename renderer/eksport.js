// Zapis części do 3MF i STL (zwykłe dane z geometria.js). Wszystko w pozycji do druku, w milimetrach.
import { zipSync, strToU8 } from './vendor/fflate/index.js';
import { razy, przesun } from './macierze.js';
export const STOL = 256;   // płyta Bambu Lab P1S
const xml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function stl(c) {
  const m = c.druk, n = c.t.length / 3, buf = new ArrayBuffer(84 + n * 50), d = new DataView(buf), P = i => [0, 1, 2].map(k => m[k] * c.v[i * 3] + m[4 + k] * c.v[i * 3 + 1] + m[8 + k] * c.v[i * 3 + 2] + m[12 + k]);
  new Uint8Array(buf).set(strToU8('Majster'));
  let ile = 0;
  for (let i = 0; i < n; i++) {
    const T = [0, 1, 2].map(k => P(c.t[i * 3 + k]).map(Math.fround));
    const ten = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    if (ten(T[0], T[1]) || ten(T[1], T[2]) || ten(T[0], T[2])) continue;   // zerowe trójkąty po zaokrągleniu do zapisu STL
    const [A, B, C] = T, u = B.map((x, k) => x - A[k]), w = C.map((x, k) => x - A[k]);
    const N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...N) || 1;
    [...N.map(x => x / L), ...A, ...B, ...C].forEach((x, k) => d.setFloat32(84 + ile * 50 + k * 4, x, true)); ile++;
  }
  d.setUint32(80, ile, true);
  return new Uint8Array(buf, 0, 84 + ile * 50);
}

// 3MF: każda część raz, a jej sztuki jako położenia na płycie; początek układu w lewym przednim rogu płyty
export function mf3(czesci, tlumacz = x => x) {
  const obj = [], item = [];
  czesci.forEach((c, i) => {
    const w = [], t = [];
    for (let k = 0; k < c.v.length; k += 3) w.push(`<vertex x="${+c.v[k].toFixed(6)}" y="${+c.v[k + 1].toFixed(6)}" z="${+c.v[k + 2].toFixed(6)}"/>`);
    for (let k = 0; k < c.t.length; k += 3) t.push(`<triangle v1="${c.t[k]}" v2="${c.t[k + 1]}" v3="${c.t[k + 2]}"/>`);
    obj.push(`<object id="${i + 1}" type="model" name="${xml(tlumacz(c.nazwa))}"><mesh><vertices>${w.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`);
    for (const s of c.sztuki) { const m = razy(przesun(STOL / 2, STOL / 2), s.plyta, c.druk);
      item.push(`<item objectid="${i + 1}" transform="${[0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map(k => +m[k].toFixed(8)).join(' ')}"/>`); }
  });
  const e = s => strToU8('<?xml version="1.0" encoding="UTF-8"?>\n' + s);
  return zipSync({
    '[Content_Types].xml': e('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': e('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': e(`<model unit="millimeter" xml:lang="pl" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${obj.join('')}</resources><build>${item.join('')}</build></model>`),
  });
}
