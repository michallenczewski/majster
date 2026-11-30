// Lista wbudowanych przepisów. Nowy przepis: plik w tym folderze i wpis tutaj.
import ps2026 from './ps2026.js';
export const PRZEPISY = [ps2026];
export const przepis = id => PRZEPISY.find(p => p.id === id) || null;
export const parametry = r => r.grupy.flatMap(g => g.parametry);
export const domyslne = r => Object.fromEntries(parametry(r).map(q => [q.id, q.domyslna]));
// Wartości z pliku albo z pamięci: nieznane pomijamy, brakujące i błędne zastępują domyślne, liczby trafiają w zakres.
export function popraw(r, dane) {
  const o = domyslne(r);
  for (const q of parametry(r)) {
    const v = dane && Object.hasOwn(dane, q.id) ? dane[q.id] : undefined;
    if (q.typ === 'przelacznik') { if (typeof v === 'boolean') o[q.id] = v; }
    else if (typeof v === 'number' && Number.isFinite(v)) o[q.id] = zakres(q, v);
  }
  return o;
}
export const zakres = (q, v) => +Math.min(q.max, Math.max(q.min, v)).toFixed(4);
