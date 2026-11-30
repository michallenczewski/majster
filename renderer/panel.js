// Panel boczny: wymiary przepisu, lista części i ostrzeżenia. Nie trzyma wymiarów; pyta o nie i zgłasza zmiany.
import { $ } from './ui.js';
import { kolor } from './viewer.js';
import { zakres, parametry } from './przepisy/index.js';
import { STOL } from './eksport.js';

export const liczba = (v, m = 2) => { const s = String(+v.toFixed(m)).replace('-', '−'); return _lang === 'pl' ? s.replace('.', ',') : s; };
export const wstaw = (t, w = {}) => _t(t).replace(/\{(\w+)\}/g, (c, k) => (k in w ? (typeof w[k] === 'number' ? liczba(w[k]) : w[k]) : c));
const SVG = (d, a = '') => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${a}>${d}</svg>`;
const STRZALKA = SVG('<path d="M4 6l4 4 4-4"/>', 'width="10" height="10" stroke-width="1.8"');
const WROC = SVG('<path d="M3 6.5h6.5a3.3 3.3 0 0 1 0 6.6H6"/><path d="M5.7 3.5 2.7 6.5l3 3"/>', 'stroke-width="1.3"');
const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; return x; };

// wartości: () => bieżące wymiary; zmien(id, wartość, szybko)
export function panelWymiarow(przepis, wartosci, zmien, zwiniete, poZwinieciu) {
  const box = $('#params'), odswiez = [], przew = box.scrollTop; box.textContent = '';
  for (const g of przepis.grupy) {
    const zw = g.nazwa in zwiniete ? zwiniete[g.nazwa] : !g.otwarta;
    const grp = el('div', 'grp' + (zw ? ' closed' : '')), fold = el('button', 'pfold'), pb = el('div', 'pb'), cnt = el('span', 'cnt');
    fold.innerHTML = STRZALKA; fold.append(el('span', '', _t(g.nazwa)), cnt); fold.setAttribute('aria-expanded', String(!zw));
    fold.onclick = () => { const c = grp.classList.toggle('closed'); fold.setAttribute('aria-expanded', String(!c)); poZwinieciu(g.nazwa, c); };
    for (const q of g.parametry) pb.append(wiersz(q));
    odswiez.push(() => { const n = g.parametry.filter(q => wartosci()[q.id] !== q.domyslna).length; cnt.textContent = n ? _t('zmienione') + ': ' + n : ''; });
    grp.append(fold, pb); box.append(grp);
  }
  function wiersz(q) {
    const bool = q.typ === 'przelacznik', r = el('div', 'prm'), r1 = el('div', 'r1'), lab = el('span', 'lab' + (bool ? ' nodrag' : ''), _t(q.nazwa)), rst = el('button', 'ib rst');
    r.dataset.id = q.id; lab.dataset.tip = q.opis;
    rst.innerHTML = WROC; rst.dataset.tip = 'Wróć do domyślnej'; rst.setAttribute('aria-label', _t('Wróć do domyślnej') + ': ' + _t(q.nazwa));
    rst.onclick = () => zmien(q.id, q.domyslna, false);
    r1.append(lab, rst, el('span', 'sp')); r.append(r1);
    if (bool) {
      const t = el('input', 'tg'); t.type = 'checkbox'; t.setAttribute('aria-label', _t(q.nazwa)); t.onchange = () => zmien(q.id, t.checked, false); r1.append(t);
      odswiez.push(() => { t.checked = wartosci()[q.id]; r.classList.toggle('chg', wartosci()[q.id] !== q.domyslna); });
      return r;
    }
    const fld = el('label', 'fld'), f = el('input'), s = el('input');
    f.inputMode = 'decimal'; f.setAttribute('aria-label', _t(q.nazwa)); fld.append(f, el('i', '', q.jedn)); r1.append(fld);
    s.type = 'range'; s.min = q.min; s.max = q.max; s.step = q.krok; s.setAttribute('aria-label', _t(q.nazwa)); r.append(s);
    const skok = v => zakres(q, Math.round(v / q.krok) * q.krok);
    s.oninput = () => zmien(q.id, skok(+s.value), true); s.onchange = () => zmien(q.id, skok(+s.value), false);
    // wpisana wartość może być dokładniejsza niż krok suwaka
    const wpisz = () => { const v = Number(f.value.trim().replace(',', '.').replace('−', '-')); if (f.value.trim() && Number.isFinite(v)) { if (zakres(q, v) !== wartosci()[q.id]) zmien(q.id, zakres(q, v), false); else pokaz(true); } else pokaz(true); };
    f.onchange = wpisz; f.onfocus = () => f.select();
    f.onkeydown = e => {
      if (e.key === 'Enter') f.blur();
      else if (e.key === 'Escape') { pokaz(true); f.blur(); e.stopPropagation(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); zmien(q.id, zakres(q, wartosci()[q.id] + (e.key === 'ArrowUp' ? 1 : -1) * q.krok * (e.shiftKey ? 10 : 1)), false); pokaz(true); }
    };
    // przeciąganie po nazwie; Shift = dokładniej
    lab.onpointerdown = e => {
      if (e.button) return;
      lab.setPointerCapture(e.pointerId); let x = e.clientX, v = wartosci()[q.id], ruch = false;
      lab.onpointermove = m => { if (m.clientX === x) return; ruch = true; v = Math.min(q.max, Math.max(q.min, v + (m.clientX - x) * q.krok * (m.shiftKey ? 0.1 : 0.5))); x = m.clientX; zmien(q.id, skok(v), true); };
      lab.onpointerup = lab.onpointercancel = lab.onlostpointercapture = () => { lab.onpointermove = lab.onpointerup = lab.onpointercancel = lab.onlostpointercapture = null; if (ruch) zmien(q.id, wartosci()[q.id], false); };
    };
    function pokaz(wymus) {
      const v = wartosci()[q.id]; if (wymus || document.activeElement !== f) f.value = liczba(v, 4);
      s.value = v; s.style.setProperty('--p', (v - q.min) / (q.max - q.min) * 100 + '%'); r.classList.toggle('chg', v !== q.domyslna);
    }
    odswiez.push(() => pokaz(false));
    return r;
  }
  const wszystko = () => odswiez.forEach(f => f());
  wszystko(); box.scrollTop = przew;
  return wszystko;
}

export function ostrzezenia(przepis, p, w) {
  const o = przepis.ostrzezenia ? przepis.ostrzezenia(p).map(([t, v]) => wstaw(t, v)) : [];
  for (const q of parametry(przepis)) if (q.scianka && p[q.id] < 0.8 && (!q.gdy || p[q.gdy])) o.push(wstaw('{nazwa}: {mm} mm, czyli mniej niż 0,8 mm.', { nazwa: _t(q.nazwa), mm: p[q.id] }));
  if (w) {
    for (const c of w.czesci) {
      if (c.kawalki > 1) o.push(wstaw('{nazwa}: część rozpada się na osobne kawałki.', { nazwa: _t(c.nazwa) }));
      if ([0, 1, 2].some(k => c.pudelko.max[k] - c.pudelko.min[k] > STOL)) o.push(wstaw('{nazwa}: część nie mieści się na stole.', { nazwa: _t(c.nazwa) }));
    }
    if ([0, 1].some(k => Math.max(w.plyta.max[k], -w.plyta.min[k]) > STOL / 2)) o.push(_t('Części nie mieszczą się razem na stole.'));
  }
  return o;
}

export function panelCzesci(przepis, p, w, gestosc, motyw, blad) {
  $('#plist').replaceChildren(...(w ? w.czesci : []).map(c => {
    const r = el('div', 'part'), i = el('i'), m = el('small', 'num'), n = c.sztuki.length, cm3 = c.objetosc * n / 1000;
    i.style.background = kolor(motyw, c.kolor[0]);
    m.append(el('span', '', [0, 1, 2].map(k => liczba(c.pudelko.max[k] - c.pudelko.min[k], 0)).join(' × ') + ' mm'), el('span', '', wstaw('{v} cm³, ok. {g} g', { v: liczba(cm3, 1), g: liczba(cm3 * gestosc, 0) })));
    r.append(i, el('span', '', _t(c.nazwa)), el('b', 'num', '× ' + n), m); return r;
  }));
  const o = blad ? [_t('Z tych wymiarów nie da się zbudować modelu. Widać ostatni poprawny.')] : [];
  $('#warns').replaceChildren(...[...o, ...ostrzezenia(przepis, p, blad ? null : w)].map(t => { const r = el('div', 'wrn'); r.append(el('span', '', t)); return r; }));
}
