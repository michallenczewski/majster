// Kolejka do wątku obliczeń: naraz liczy się jedna rzecz, a z czekających zostaje tylko najnowsza.
export class Silnik {
  constructor(onWynik, onBlad) {
    this.nr = 0; this.trwa = null; this.czeka = null; this.onWynik = onWynik; this.onBlad = onBlad; this.cisza = [];
    this.w = new Worker(new URL('./watek.js', import.meta.url), { type: 'module' });
    this.w.onmessage = e => this.gotowe(e.data);
    this.w.onerror = e => { e.preventDefault(); this.gotowe({ nr: this.trwa && this.trwa.nr, blad: e.message || 'wątek obliczeń' }); };
  }
  // kadr: po tym obliczeniu pokaż całość (nowy projekt); nie może zginąć, gdy zlecenie zastąpi nowsze
  licz(id, p, szybko, kadr) {
    const z = { nr: ++this.nr, id, p: { ...p }, szybko: !!szybko, kadr: !!kadr || !!(this.czeka && this.czeka.kadr) };
    if (this.trwa) this.czeka = z; else this.wyslij(z);
  }
  wyslij(z) { this.trwa = z; this.w.postMessage(z); }
  gotowe(d) {
    const z = this.trwa; if (!z || d.nr !== z.nr) return;
    const nast = this.czeka; this.trwa = this.czeka = null;
    if (nast) this.wyslij(nast);
    // wynik pośredni też pokazujemy (płynny suwak), ale nie dla innego przepisu ani gdy czeka już nowszy pełny
    if (d.blad) { if (!nast) this.onBlad(d.blad, z); } else if (!nast || nast.id === z.id) this.onWynik(d.wynik, z, !nast);
    if (!this.trwa) for (const f of this.cisza.splice(0)) f();
  }
  // obietnica spełniona, gdy nic się nie liczy i nic nie czeka
  spokoj() { return this.trwa ? new Promise(r => this.cisza.push(r)) : Promise.resolve(); }
}
