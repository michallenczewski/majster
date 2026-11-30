// Projekt: przepis i wymiary, plik .majster, niezapisane zmiany oraz stan pamiętany do następnego uruchomienia.
import { PRZEPISY, przepis, popraw, domyslne, parametry } from './przepisy/index.js';
export const FORMAT = 1;

export const naTekst = (r, p) => JSON.stringify({ format: 'majster', wersjaPliku: FORMAT, przepis: r.id, wersjaPrzepisu: r.wersja, parametry: p }, null, 2) + '\n';
// { r, p, poprawione } albo { blad: napis do przetłumaczenia }
export function zTekstu(text) {
  let d; try { d = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { d = null; }
  if (!d || d.format !== 'majster' || typeof d.parametry !== 'object' || !d.parametry || Array.isArray(d.parametry)) return { blad: 'To nie jest plik Majstra albo jest uszkodzony' };
  const r = przepis(d.przepis);
  if (!r) return { blad: 'Ta wersja Majstra nie zna przepisu z tego pliku' };
  if (!(d.wersjaPliku <= FORMAT) || !(d.wersjaPrzepisu <= r.wersja)) return { blad: 'Ten plik zapisała nowsza wersja Majstra' };
  const p = popraw(r, d.parametry);
  return { r, p, poprawione: parametry(r).some(q => p[q.id] !== d.parametry[q.id]) };
}
export const slad = (r, p) => r.id + JSON.stringify(parametry(r).map(q => p[q.id]));

export class Projekt {
  constructor(store) { this.store = store; this.nowy(PRZEPISY[0]); }
  nowy(r) { this.r = r; this.p = domyslne(r); this.plik = null; this.zapisany = slad(r, this.p); this.odNowa(); this.zachowaj(); }
  otwarty(plik, { r, p, poprawione }) { this.r = r; this.p = p; this.plik = plik; this.zapisany = poprawione ? '' : slad(r, p); this.odNowa(); this.zachowaj(); }
  // plik jest niedostępny albo nieczytelny: wymiary zostają, ale jako niezapisane i bez pliku
  odepnij() { this.plik = null; this.zapisany = ''; this.zachowaj(); }
  zapisano(plik, zapisany) { this.plik = plik; this.zapisany = zapisany; this.zachowaj(); }
  zmien(id, v) { this.p = { ...this.p, [id]: v }; this.zachowaj(); }
  wszystkie(p) { this.p = popraw(this.r, p); this.zachowaj(); }
  // Cofanie: punkt to ostatnie zatwierdzone wymiary; całe przeciągnięcie suwaka jest jednym krokiem.
  odNowa() { this.punkt = this.p; this.wstecz = []; this.naprzod = []; }
  zatwierdz() {
    if (slad(this.r, this.punkt) === this.slad) return;
    this.wstecz.push(this.punkt); if (this.wstecz.length > 200) this.wstecz.shift();
    this.punkt = this.p; this.naprzod = [];
  }
  krok(doTylu) {
    this.zatwierdz();
    const z = doTylu ? this.wstecz : this.naprzod; if (!z.length) return false;
    (doTylu ? this.naprzod : this.wstecz).push(this.p); this.p = this.punkt = z.pop(); this.zachowaj(); return true;
  }
  get slad() { return slad(this.r, this.p); }
  get zmieniony() { return this.slad !== this.zapisany; }
  zachowaj() { if (this.store) this.store.set('projekt', JSON.stringify({ przepis: this.r.id, p: this.p, plik: this.plik, zapisany: this.zapisany })); }
  // stan z poprzedniego uruchomienia; false, gdy go nie ma
  static pamiec(store) {
    try { const d = JSON.parse(store.get('projekt', 'null')), r = d && przepis(d.przepis); if (!r) return null;
      return { r, p: popraw(r, d.p), plik: d.plik && typeof d.plik.path === 'string' ? d.plik : null, zapisany: String(d.zapisany || '') }; } catch (e) { return null; }
  }
}
