// Wątek obliczeń: okno wysyła { nr, id, p, szybko }, wraca { nr, wynik } albo { nr, blad }.
import { start, policz } from './geometria.js';
import { przepis } from './przepisy/index.js';
onmessage = async ({ data: { nr, id, p, szybko } }) => {
  try {
    await start();
    const wynik = policz(przepis(id), p, szybko);
    postMessage({ nr, wynik }, [...new Set([...wynik.czesci, ...wynik.kontekst].flatMap(c => [c.v.buffer, c.t.buffer, ...(c.linie ? [c.linie.buffer] : [])]))]);
  } catch (e) { postMessage({ nr, blad: e.message || String(e) }); }
};
