// Sprawdza, czy każdy napis z _t('…') ma tłumaczenie w renderer/lang/en.js i czy w słowniku nie ma zbędnych wpisów.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));   // działa także w ścieżce ze spacją, polską literą i na Windows
const files = ['main.js', ...readdirSync(join(root, 'renderer')).filter(f => f.endsWith('.js') && f !== 'web-api.js').map(f => join('renderer', f))];
const used = new Set();
// wszystkie napisy w nawiasie _t(…), także w postaci _t(warunek ? 'a' : 'b'), oraz atrybuty data-t, data-tp (pole) i data-tip (podpowiedź) w HTML
const call = /_t\(([^()]*)\)/g, lit = /(['"])((?:\\.|(?!\1).)*)\1/g;
for (const f of files) for (const m of readFileSync(join(root, f), 'utf8').matchAll(call)) for (const l of m[1].matchAll(lit)) if (!/[=!]=\s*$/.test(m[1].slice(0, l.index))) used.add(l[2].replace(/\\(.)/g, '$1'));
for (const m of readFileSync(join(root, 'renderer/index.html'), 'utf8').matchAll(/data-(?:t|tp|tip)="([^"]+)"/g)) used.add(m[1]);
// napisy z przepisów: nazwy i opisy z ich danych, nazwy części i ostrzeżenia z kodu
const { PRZEPISY } = await import(new URL('../renderer/przepisy/index.js', import.meta.url).href);
for (const r of PRZEPISY) { used.add(r.nazwa); used.add(r.opis); for (const g of r.grupy) { used.add(g.nazwa); for (const q of g.parametry) { used.add(q.nazwa); used.add(q.opis); } } }
for (const f of readdirSync(join(root, 'renderer/przepisy'))) for (const l of readFileSync(join(root, 'renderer/przepisy', f), 'utf8').split('\n'))
  if (/o\.push\(\[|bryla:.*druk:/.test(l)) for (const m of l.matchAll(/'([A-ZŁŻŚ][^']{3,})'/g)) used.add(m[1]);
for (const f of ['panel.js', 'projekt.js']) for (const m of readFileSync(join(root, 'renderer', f), 'utf8').matchAll(/(?:wstaw\(|blad: )'([^']+)'/g)) used.add(m[1]);
const window = {}; new Function('window', readFileSync(join(root, 'renderer/lang/en.js'), 'utf8'))(window);
const dict = window.MAJSTER_EN || {};
// napisy podawane do _t przez zmienną (np. lista skrótów) stoją w kodzie jako zwykłe literały
const code = files.map(f => readFileSync(join(root, f), 'utf8')).join('\n'), asLiteral = k => ["'", '"'].some(q => code.includes(q + k + q));
const missing = [...used].filter(k => !(k in dict)), unused = Object.keys(dict).filter(k => !used.has(k) && !asLiteral(k));
if (missing.length) console.log('Brak tłumaczenia:\n  ' + missing.join('\n  '));
if (unused.length) console.log('Tłumaczenia, których nigdzie nie ma w kodzie:\n  ' + unused.join('\n  '));
if (!missing.length && !unused.length) console.log(`W porządku: ${used.size} napisów.`);
process.exitCode = missing.length ? 1 : 0;
