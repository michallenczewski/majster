// Napisy: w kodzie po polsku, przez _t(); wersja angielska w lang/en.js. Domyślnie polski, zmiana w ustawieniach.
'use strict';
let _lang = 'pl';
try { if (localStorage.getItem('majster.lang') === 'en') _lang = 'en'; } catch (e) {}
function _t(s) { return _lang === 'en' && window.MAJSTER_EN && MAJSTER_EN[s] ? MAJSTER_EN[s] : s; }
function setLang(l) {
  _lang = l === 'en' ? 'en' : 'pl';
  try { localStorage.setItem('majster.lang', _lang); } catch (e) {}
  translateDom();
}
// napisy stałe w HTML: data-t (treść) i data-tip (podpowiedź, zarazem nazwa dla czytnika ekranu)
function translateDom() {
  document.documentElement.lang = _lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = _t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-tip]')) el.setAttribute('aria-label', _t(el.dataset.tip));
}
