// Majster — okno: motyw, język, ustawienia, skróty, aktualizacje i polecenia testowe (window.majsterTest).
import { $, isMac, keyText, zagraj, toast, toggleMenu, refreshMenu, closeMenu, menuOpen } from './ui.js';
import { Viewer, BED } from './viewer.js';
import { Silnik } from './silnik.js';
import { Projekt, naTekst, zTekstu, slad } from './projekt.js';
import { PRZEPISY, domyslne, popraw } from './przepisy/index.js';
import { panelWymiarow, panelCzesci, ostrzezenia, liczba } from './panel.js';
import { mf3, stl } from './eksport.js';

const api = window.api, root = document.documentElement, errors = [];
addEventListener('error', e => errors.push(e.message));
addEventListener('unhandledrejection', e => errors.push(String(e.reason && e.reason.message || e.reason)));

root.classList.remove('frame-web');
root.classList.add(api.web ? 'frame-web' : isMac ? 'frame-mac' : 'frame-win');
api.onFullscreen(v => root.classList.toggle('fs', v));
const store = {
  get(k, d) { try { return localStorage.getItem('majster.' + k) || d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('majster.' + k, v); } catch (e) {} },
};

/* ---------- widok ---------- */
let viewer = null;
try { viewer = new Viewer($('#gl')); }
catch (e) { errors.push(e.message); toast(_t('Nie udało się uruchomić widoku 3D')); }

/* ---------- motyw ---------- */
const sysDark = matchMedia('(prefers-color-scheme: dark)');
let themeMode = store.get('theme', 'system'), wynik = null;   // wynik — ostatni policzony model
function applyTheme() {
  const t = themeMode === 'system' ? (sysDark.matches ? 'dark' : 'light') : themeMode;
  root.dataset.theme = t;
  if (viewer) viewer.theme(t);
  if (wynik) pokazCzesci();
  const cs = getComputedStyle(root);
  api.chromeColors(cs.getPropertyValue('--bg').trim(), cs.getPropertyValue('--text2').trim());
}
function setTheme(m) { themeMode = m; store.set('theme', m); applyTheme(); }
sysDark.addEventListener('change', applyTheme);

/* ---------- język ---------- */
function changeLang(l) { setLang(l); api.lang(_lang); updShow(upd); if (!$('#keysModal').hidden) keysFill(); rysujPanel(); pokazCzesci(); tytul(); cutUI(); }

/* ---------- projekt i obliczenia ---------- */
const json = (k, d) => { try { const v = JSON.parse(store.get(k, 'null')); return v && typeof v === 'object' && !Array.isArray(v) ? v : d; } catch (e) { return d; } };
const pamiec = Projekt.pamiec(store), projekt = new Projekt(store);
if (pamiec) { Object.assign(projekt, pamiec); projekt.odNowa(); projekt.zachowaj(); }
let wynikSlad = '', blad = null, pierwszy = true, odswiez = () => {}, gestosc = store.get('gestosc', '1.24') === '1.27' ? 1.27 : 1.24;
const zwiniete = json('zwiniete', {});
const silnik = new Silnik((w, z, ostatni) => {
  wynik = w; blad = null; if (!w.szybko) wynikSlad = z.id + '|' + JSON.stringify(z.p);
  if (viewer) { viewer.ustaw(w); if (pierwszy || z.kadr) { if (!viewer.moved || z.kadr) viewer.fit(pierwszy); pierwszy = false; } }
  if (ostatni) pokazCzesci();
}, (e, z) => { blad = e; if (!z.szybko) wynikSlad = ''; pokazCzesci(); });
const sladTeraz = () => projekt.r.id + '|' + JSON.stringify(projekt.p);
const licz = (szybko, kadr) => silnik.licz(projekt.r.id, projekt.p, szybko, kadr);
function pokazCzesci() { panelCzesci(projekt.r, projekt.p, wynik, gestosc, root.dataset.theme, blad); }
function tytul() {
  $('#recBtn span').textContent = _t(projekt.r.nazwa);
  const n = projekt.plik ? projekt.plik.name : '';
  $('#fname').textContent = projekt.zmieniony ? (n ? n + ', ' : '') + _t('niezapisany') : n;
  document.title = (n ? n + ' — ' : '') + 'Majster';
  $('#setPick span').textContent = nazwaZestawu();
}
function poZmianie(szybko, kadr) { if (!szybko) projekt.zatwierdz(); odswiez(); tytul(); licz(szybko, kadr); }
function zmien(id, v, szybko) { projekt.zmien(id, v); poZmianie(szybko); }
function rysujPanel() { odswiez = panelWymiarow(projekt.r, () => projekt.p, zmien, zwiniete, (n, z) => { zwiniete[n] = z; store.set('zwiniete', JSON.stringify(zwiniete)); }); }
function cofnij(doTylu) { zatwierdzPole(); if (projekt.krok(doTylu)) poZmianie(false); }
function calyProjekt() { rysujPanel(); poZmianie(false, true); }
$('#mat').onclick = e => { const b = e.target.closest('button'); if (b) material(+b.dataset.d); };
function material(g) { gestosc = g; store.set('gestosc', String(g)); for (const b of $('#mat').querySelectorAll('button')) { b.classList.toggle('on', +b.dataset.d === g); b.setAttribute('aria-pressed', String(+b.dataset.d === g)); } pokazCzesci(); }

/* ---------- zestawy wymiarów ---------- */
const zestawy = () => json('zestawy', {});
const wlasne = () => { const z = zestawy()[projekt.r.id]; return z && typeof z === 'object' ? z : {}; };
function nazwaZestawu() {
  const t = projekt.slad;
  if (t === slad(projekt.r, domyslne(projekt.r))) return _t('Domyślne');
  return Object.keys(wlasne()).find(n => slad(projekt.r, popraw(projekt.r, wlasne()[n])) === t) || _t('Własne wymiary');
}
function zapiszZestawy(z) { store.set('zestawy', JSON.stringify({ ...zestawy(), [projekt.r.id]: z })); tytul(); }
function wczytajZestaw(n) { projekt.wszystkie(n === null ? domyslne(projekt.r) : wlasne()[n]); poZmianie(false); }
function zapiszZestaw(n) { n = n.trim(); if (!n) return false; const z = Object.entries(wlasne()).filter(([k]) => k !== n); zapiszZestawy(Object.fromEntries([...z, [n, projekt.p]])); return true; }
function zestawyRows() {
  const t = nazwaZestawu(), naz = Object.keys(wlasne()), rows = [{ t: _t('Domyślne'), on: t === _t('Domyślne'), f: () => wczytajZestaw(null) }];
  for (const n of naz) rows.push({ t: n, on: t === n, f: () => wczytajZestaw(n) });
  if (naz.includes(t)) rows.push('-', { t: _t('Usuń zestaw') + ' „' + t + '”', f: () => { const z = wlasne(); delete z[t]; zapiszZestawy(z); toast(_t('Zestaw usunięty, wymiary zostały bez zmian')); } });
  return rows;
}
$('#setPick').onclick = e => toggleMenu($('#setPick'), zestawyRows(), e.detail === 0);
let nameBack = null;
function oknoNazwy(v) {
  const m = $('#nameModal'); if (v === !m.hidden) return;
  if (v) { closeMenu(); nameBack = document.activeElement; $('#nameIn').value = ''; nazwaInfo(); m.hidden = false; $('#nameIn').focus(); }
  else { m.hidden = true; if (nameBack && nameBack !== document.body) nameBack.focus({ focusVisible: false }); nameBack = null; }
}
function nazwaInfo() { const n = $('#nameIn').value.trim(); $('#nameOk').disabled = !n; $('#nameNote').textContent = n && Object.hasOwn(wlasne(), n) ? _t('Zastąpi istniejący zestaw o tej nazwie.') : ''; }
$('#savePreset').onclick = () => oknoNazwy(true);
$('#nameIn').oninput = nazwaInfo;
$('#nameNo').onclick = () => oknoNazwy(false);
$('#nameModal .scrim').onclick = () => oknoNazwy(false);
$('#nameModal form').onsubmit = e => { e.preventDefault(); if (zapiszZestaw($('#nameIn').value)) { oknoNazwy(false); zagraj($('#savePreset'), 'tak'); } };

/* ---------- pliki ---------- */
// Operacje na plikach idą po kolei: następna zaczyna się, gdy poprzednia (z jej pytaniami) się skończy, i żadna nie przepada.
// rodzaj: polecenie, które otwiera okienko i czeka już w kolejce, nie dopisuje się drugi raz.
let ogon = Promise.resolve(); const wKolejce = new Set();
function kolej(f, rodzaj) {
  if (rodzaj && wKolejce.has(rodzaj)) return Promise.resolve(false);
  if (rodzaj) wKolejce.add(rodzaj);
  const p = ogon.then(f).finally(() => wKolejce.delete(rodzaj));
  ogon = p.catch(e => { errors.push(e.message); toast(_t('Coś poszło nie tak. Wymiary zostały bez zmian.')); });
  return p;
}
const zatwierdzPole = () => { const a = document.activeElement; if (a && a.matches('.fld input') && $('#nameModal').hidden) a.blur(); };
async function zapisz(jako) {
  zatwierdzPole();
  const s = projekt.slad, text = naTekst(projekt.r, projekt.p);
  const w = projekt.plik && !jako ? await api.fileSave(projekt.plik.path, text, projekt.plik.odcisk) : await api.fileSaveAs(projekt.plik ? projekt.plik.name.replace(/\.majster$/i, '') : _t(projekt.r.nazwa), text);
  if (!w) return false;
  if (w.error) { toast(_t('Nie udało się zapisać pliku')); return false; }
  projekt.zapisano({ path: w.path, name: w.name, odcisk: w.odcisk }, s); await api.fileCurrent(w.path); tytul(); toast(_t('Zapisano') + ': ' + w.name);
  return true;
}
// true, gdy można porzucić bieżące wymiary
async function moznaZmienic() {
  if (!projekt.zmieniony) return true;
  const o = await api.askSave(projekt.plik ? projekt.plik.name : _t(projekt.r.nazwa));
  return o === 'discard' || (o === 'save' && await zapisz(false));
}
const rozczytaj = d => (d.error ? { blad: 'Nie udało się otworzyć pliku' } : zTekstu(d.text));
async function wczytaj(d) {
  if (!d) return false;
  let x = rozczytaj(d);
  if (x.blad) { toast(_t(x.blad)); return false; }   // złego pliku nie warto poprzedzać pytaniem
  if (!(await moznaZmienic())) return false;
  // w trakcie pytania plik mógł się zmienić, choćby przez „Zapisz”, gdy otwieramy ten sam: czytamy go od nowa
  d = await api.fileRead(d.path); x = rozczytaj(d);
  if (x.blad) { toast(_t(x.blad)); return false; }
  projekt.otwarty({ path: d.path, name: d.name, odcisk: d.odcisk }, x); await api.fileCurrent(d.path); calyProjekt();
  if (x.poprawione) toast(_t('Brakujące albo błędne wymiary w pliku zostały uzupełnione'));
  return true;
}
const otworz = () => { zatwierdzPole(); return kolej(async () => wczytaj(await api.fileOpen()), 'open'); };
const otworzSciezke = f => { zatwierdzPole(); return kolej(async () => wczytaj(await api.fileRead(f))); };
const zapiszPlik = jako => kolej(() => zapisz(jako), jako ? 'save-as' : 'save');
const nowy = r => { zatwierdzPole(); return kolej(async () => { if (!(await moznaZmienic())) return false; projekt.nowy(r); await api.fileCurrent(null); calyProjekt(); return true; }); };
function plikRows() {
  return [...PRZEPISY.map(r => ({ t: _t(r.nazwa), on: r === projekt.r, f: () => { if (r !== projekt.r) nowy(r); } })), '-',
    { t: _t('Cofnij'), k: 'mod+Z', f: () => cofnij(true) }, { t: _t('Ponów'), k: 'mod+shift+Z', f: () => cofnij(false) }, '-',
    { t: _t('Zacznij od nowa'), f: () => nowy(projekt.r) },
    { t: _t('Otwórz…'), k: 'mod+O', f: otworz }, { t: _t('Zapisz'), k: 'mod+S', f: () => zapiszPlik(false) }, { t: _t('Zapisz jako…'), k: 'mod+shift+S', f: () => zapiszPlik(true) }];
}
$('#recBtn').onclick = e => toggleMenu($('#recBtn'), plikRows(), e.detail === 0);

/* ---------- eksport ---------- */
// zawsze z pełnej dokładności i z wymiarów, które widać w panelu; null, gdy modelu nie da się zbudować
async function pelny() {
  zatwierdzPole();
  for (let i = 0; i < 3; i++) {
    if (wynik && !wynik.szybko && !blad && wynikSlad === sladTeraz()) return wynik;
    licz(false); await silnik.spokoj(); if (blad) return null;
  }
  return null;
}
async function eksport(rodzaj) {
  return kolej(async () => {
    const w = await pelny();
    if (!w) { zagraj($('#expBtn'), 'nie'); toast(_t('Najpierw popraw wymiary: tego modelu nie da się zbudować')); return false; }
    const nazwa = projekt.plik ? projekt.plik.name.replace(/\.majster$/i, '') : _t(projekt.r.nazwa);
    const r = rodzaj === '3mf' ? await api.export3mf(nazwa, mf3(w.czesci, _t)) : await api.exportStl(w.czesci.map(c => ({ name: nazwa.slice(0, 50).trim() + ' - ' + _t(c.nazwa) + (c.sztuki.length > 1 ? ' x' + c.sztuki.length : ''), data: stl(c) })));
    if (!r) return false;
    if (r.error) { zagraj($('#expBtn'), 'nie'); toast(_t('Nie udało się zapisać pliku')); return false; }
    toast(_t('Zapisano') + ': ' + (rodzaj === '3mf' ? r.name : r.count + ' × STL')); return true;
  }, 'export');
}
$('#expBtn').onclick = e => toggleMenu($('#expBtn'), [{ t: _t('Eksportuj 3MF…'), k: 'mod+E', f: () => eksport('3mf') }, { t: _t('Eksportuj pliki STL…'), f: () => eksport('stl') }], e.detail === 0);
// w polu tekstowym cofamy pisanie, gdzie indziej wymiary
function historia(doTylu) { const a = document.activeElement; if (a && a.matches('input:not([type=range]):not([type=checkbox])')) document.execCommand(doTylu ? 'undo' : 'redo'); else if (!modal()) cofnij(doTylu); }
const POLECENIA = { undo: () => historia(true), redo: () => historia(false), open: otworz, save: () => zapiszPlik(false), 'save-as': () => zapiszPlik(true), 'export-3mf': () => eksport('3mf') };
const modal = () => !$('#keysModal').hidden || !$('#nameModal').hidden;
api.onMenuCmd(c => { if (POLECENIA[c] && (!modal() || c === 'undo' || c === 'redo')) { closeMenu(); POLECENIA[c](); } });
api.onOpenPath(f => otworzSciezke(f));

/* ---------- widoki i przekrój ---------- */
let widok = 'zlozone';
function ustawWidok(m) {
  widok = m;
  for (const b of $('#modes').querySelectorAll('button')) { b.classList.toggle('on', b.dataset.m === m); b.setAttribute('aria-pressed', String(b.dataset.m === m)); }
  $('#bedLbl').hidden = m !== 'stol';
  if (viewer) viewer.widok(m);
}
$('#modes').onclick = e => { const b = e.target.closest('button'); if (b) ustawWidok(b.dataset.m); };
function przekroj(v) {
  if (!viewer || v === viewer.ciecie.on) return;
  viewer.przekroj({ on: v }); $('#cut').hidden = !v;
  const b = $('#cutBtn'); b.classList.toggle('on-state', v); b.setAttribute('aria-pressed', String(v)); zagraj(b, v ? 'wlacz' : 'wylacz');
}
function cutUI() {
  if (!viewer) return;
  for (const [id, v, j] of [['#cutA', viewer.ciecie.kat, '°'], ['#cutD', viewer.ciecie.odl, ' mm']]) {
    const s = $(id); s.value = v; s.style.setProperty('--p', (v - s.min) / (s.max - s.min) * 100 + '%'); $(id + 'o').textContent = liczba(v, 1) + j;
  }
}
$('#cutBtn').onclick = () => viewer && przekroj(!viewer.ciecie.on);
$('#cutA').oninput = e => { viewer.przekroj({ kat: +e.target.value }); cutUI(); };
$('#cutD').oninput = e => { viewer.przekroj({ odl: +e.target.value }); cutUI(); };
$('#cutF').onclick = () => { viewer.przekroj({ strona: -viewer.ciecie.strona }); zagraj($('#cutF'), 'tak'); };

/* ---------- aktualizacje ---------- */
let upd = { state: 'idle' };
const UPDERR = { network: 'brak połączenia', incomplete: 'pobrany plik jest niepełny', checksum: 'pobrany plik jest uszkodzony', disk: 'nie udało się zapisać pliku' };
function updShow(s) {
  upd = { ...s };
  const b = $('#setBtn'), on = /^(available|downloading|ready|opened)$/.test(upd.state);
  b.classList.toggle('upd', on);
  if (on) b.dataset.tip2 = _t('Nowa wersja') + ' ' + upd.version; else delete b.dataset.tip2;
  refreshMenu(b, settingsRows());
}
async function checkUpdates() {
  toast(_t('Sprawdzam aktualizacje…'));
  let s; try { s = await api.updateCheck(); } catch (e) { s = { state: 'error' }; }
  updShow({ ...upd, ...s });
  if (s.state === 'available') toast(_t('Dostępna wersja') + ' ' + s.version + ', ' + _t('zainstalujesz ją w ustawieniach'));
  else if (s.state === 'none') toast(_t('Nie ma nowszej wersji'));
  else if (s.state === 'error') toast(_t('Nie udało się sprawdzić aktualizacji'));
}
api.onUpdateStatus(s => {
  const failed = s.error && /^(downloading|ready)$/.test(upd.state);
  updShow(s);
  if (failed) toast(_t('Nie udało się pobrać aktualizacji') + ': ' + _t(UPDERR[s.error] || UPDERR.network));
});
api.updateGet().then(updShow);

/* ---------- ustawienia ---------- */
function settingsRows() {
  const theme = (t, m) => ({ t, on: themeMode === m, f: () => setTheme(m) });
  const rows = [
    theme(_t('Jasny motyw'), 'light'), theme(_t('Ciemny motyw'), 'dark'), theme(_t('Motyw jak w systemie'), 'system'), '-',
    { t: _t('Skróty klawiszowe'), k: '?', f: () => toggleKeys(true) }, '-',
    { t: 'Polski', on: _lang === 'pl', f: () => changeLang('pl') }, { t: 'English', on: _lang === 'en', f: () => changeLang('en') }, '-',
    { info: 'Majster ' + (upd.current || '') },
  ];
  const inst = () => api.updateInstall();
  if (upd.state === 'available') rows.push({ t: _t('Zainstaluj wersję') + ' ' + upd.version, acc: true, f: inst });
  else if (upd.state === 'downloading') rows.push({ info: _t('Pobieram wersję') + ' ' + upd.version + (upd.size ? ': ' + Math.min(100, Math.round((upd.got || 0) / upd.size * 100)) + '%' : '') });
  else if (upd.state === 'ready') rows.push({ info: _t('Instaluję…') });
  else if (upd.state === 'opened') rows.push({ t: _t('Przeciągnij Majstra do Programów'), acc: true, f: inst });
  else rows.push({ t: _t('Sprawdź aktualizacje'), f: checkUpdates });
  return rows;
}
$('#setBtn').onclick = e => { zagraj($('#setBtn'), 'tak'); toggleMenu($('#setBtn'), settingsRows(), e.detail === 0); };

/* ---------- skróty ---------- */
function keysFill() {
  const drag = isMac ? '⇧ ' : 'Shift + ';
  const groups = [
    [_t('Plik'), [[_t('Otwórz…'), keyText('mod+O')], [_t('Zapisz'), keyText('mod+S')], [_t('Zapisz jako…'), keyText('mod+shift+S')], [_t('Eksportuj 3MF…'), keyText('mod+E')]]],
    [_t('Widok'), [[[_t('Złożone'), _t('Rozłożone'), _t('Stół')].join(', '), '1, 2, 3'], [_t('Przekrój'), 'P'], [_t('Pokaż wszystko'), 'Z'], [_t('Skróty klawiszowe'), '?']]],
    [_t('Wymiary'), [[_t('Cofnij'), keyText('mod+Z')], [_t('Ponów'), keyText('mod+shift+Z')], [_t('Zmiana wymiaru'), _t('przeciąganie po nazwie')], [_t('Dokładniej'), drag + _t('przeciąganie')]]],
    [_t('Mysz'), [[_t('Obrót'), _t('lewy lub środkowy przycisk')], [_t('Przesuwanie'), _t('prawy przycisk') + ', ' + drag + _t('przeciąganie')], [_t('Przybliżanie'), _t('kółko')]]],
    [_t('Gładzik'), [[_t('Obrót'), _t('dwa palce')], [_t('Przesuwanie'), drag + _t('dwa palce')], [_t('Przybliżanie'), _t('szczypanie')]]],
  ];
  const list = $('#keysList'); list.textContent = '';
  for (const [name, rows] of groups) {
    const h = document.createElement('div'); h.className = 'gh'; h.textContent = name; list.append(h);
    for (const [t, k] of rows) {
      const r = document.createElement('div'), s = document.createElement('span'), kb = document.createElement('kbd');
      r.className = 'k'; s.textContent = t; kb.textContent = k; r.append(s, kb); list.append(r);
    }
  }
}
let keysBack = null;
function toggleKeys(v) {
  const m = $('#keysModal'); if (v === !m.hidden) return;
  if (v) { closeMenu(); keysBack = document.activeElement; keysFill(); m.hidden = false; $('#keysClose').focus({ focusVisible: false }); }
  else { m.hidden = true; if (keysBack && keysBack !== document.body) keysBack.focus({ focusVisible: false }); else document.activeElement.blur(); keysBack = null; }
}
$('#keysClose').onclick = () => toggleKeys(false);
$('#keysModal .scrim').onclick = () => toggleKeys(false);
addEventListener('keydown', e => {
  const keys = !$('#keysModal').hidden, name = !$('#nameModal').hidden, t = e.target instanceof Element ? e.target : document.body;
  if (e.key === 'Escape') { if (menuOpen()) closeMenu(true); else if (keys) toggleKeys(false); else if (name) oknoNazwy(false); return; }
  if (keys && e.key === 'Tab') { e.preventDefault(); $('#keysClose').focus(); return; }   // w oknie skrótów jest tylko jeden przycisk
  if (name && e.key === 'Tab') {   // fokus zostaje w okienku
    const l = [...$('#nameModal').querySelectorAll('input, button:not(:disabled)')], i = l.indexOf(document.activeElement);
    e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); return;
  }
  const mod = isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey, k = e.key.toLowerCase();
  if (mod && !e.altKey) {
    const c = k === 'o' && !e.shiftKey ? 'open' : k === 's' ? (e.shiftKey ? 'save-as' : 'save') : k === 'e' && !e.shiftKey ? 'export-3mf' : null;
    const h = k === 'z' ? (e.shiftKey ? 'redo' : 'undo') : k === 'y' && !isMac && !e.shiftKey ? 'redo' : null;
    if (c) { e.preventDefault(); if (!e.repeat && !modal()) { closeMenu(); POLECENIA[c](); } }
    if (h) { e.preventDefault(); closeMenu(); POLECENIA[h](); }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || name || t.matches('input:not([type=range]):not([type=checkbox])')) return;
  if (e.key === '?') { toggleKeys(!keys); e.preventDefault(); return; }
  if (keys || menuOpen() || !viewer) return;
  if (k === 'z') viewer.fit(); else if (k === 'p') przekroj(!viewer.ciecie.on);
  else if (k === '1') ustawWidok('zlozone'); else if (k === '2') ustawWidok('rozlozone'); else if (k === '3') ustawWidok('stol');
});

translateDom();
api.lang(_lang);
applyTheme();
rysujPanel(); tytul(); material(gestosc); cutUI(); ustawWidok('zlozone'); licz(false, true);

// Plik z poprzedniego uruchomienia: niezmieniony wczytujemy z dysku od nowa, zmiany z okna zostają.
// Gdy pliku nie ma albo nie da się go bezpiecznie odczytać (uszkodzony, z nowszej wersji), odpinamy go, żeby zapis go
// nie nadpisał; wymiary zostają jako niezapisane. Przy niezapisanych zmianach zostaje stary odcisk, więc gdy plik
// zmienił się poza programem, zapis najpierw zapyta. Stoi w tej samej kolejce co otwieranie plików.
async function start() {
  const s = await kolej(async () => {
    const stan = await api.ready();
    if (projekt.plik) {
      const d = await api.fileRead(projekt.plik.path), x = rozczytaj(d);
      if (x.blad) { projekt.odepnij(); await api.fileCurrent(null); tytul(); toast(_t(x.blad)); }
      else if (!projekt.zmieniony) {
        const inne = slad(x.r, x.p) !== projekt.slad;
        projekt.otwarty({ path: d.path, name: d.name, odcisk: d.odcisk }, x); if (inne) calyProjekt(); else tytul();
      }
    }
    return stan;
  });
  if (s.open) await otworzSciezke(s.open);
}
const gotowe = start().catch(e => errors.push(e.message));

/* ---------- polecenia testowe ---------- */
const state = () => ({
  theme: root.dataset.theme, themeMode, lang: _lang, przepis: projekt.r.id, p: { ...projekt.p }, plik: projekt.plik, zmieniony: projekt.zmieniony, widok, blad,
  przekroj: viewer && { ...viewer.ciecie }, ostrzezenia: ostrzezenia(projekt.r, projekt.p, wynik), zestaw: nazwaZestawu(),
  czesci: wynik && wynik.czesci.map(c => ({ id: c.id, sztuki: c.sztuki.length, cm3: +(c.objetosc / 1000).toFixed(2), trojkaty: c.t.length / 3 })), szybko: wynik && wynik.szybko, ms: wynik && Math.round(wynik.ms), menu: menuOpen(), keys: !$('#keysModal').hidden, errors: [...errors],
  cam: viewer && viewer.cam.position.toArray().map(v => +v.toFixed(3)), dir: viewer && viewer.axes().f.toArray(), frames: viewer && viewer.frames,
});
const spokoj = async () => { await gotowe; let o; do { o = ogon; await o; } while (o !== ogon); await silnik.spokoj(); };
const press = (key, o = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
async function sprawdziany() {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, top = s => +$(s).getBoundingClientRect().top.toFixed(1);
  const keep = { theme: themeMode, lang: _lang, widok, ciecie: { ...viewer.ciecie }, projekt: { r: projekt.r, p: projekt.p, plik: projekt.plik, zapisany: projekt.zapisany, punkt: projekt.punkt, wstecz: projekt.wstecz, naprzod: projekt.naprzod }, zestawy: store.get('zestawy', '{}') };
  try {
    ok(viewer, 'widok 3D działa'); if (!viewer) return bad;
    await spokoj(); await sprawdzianyModelu(ok);
    ustawWidok('stol'); przekroj(false); await new Promise(r => setTimeout(r, 60));
    // płyta po „pokaż wszystko” mieści się w kadrze; rzut rogów
    const inside = () => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => { const p = viewer.cam.position.clone().set(a * BED / 2, b * BED / 2, 0).project(viewer.cam); return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1; });
    viewer.fit(true); ok(inside(), 'cała płyta jest w kadrze');
    const d0 = viewer.cam.position.length(); viewer.orbit(120, 40);
    ok(Math.abs(viewer.cam.position.length() - d0) < 0.5, 'obrót nie zmienia odległości od środka');
    viewer.orbit(0, 5000); viewer.orbit(0, 5000); ok(viewer.axes().f.z >= -1 && viewer.axes().u.z > 0, 'obrót w pionie zatrzymuje się przed przewrotem (z góry)');
    viewer.orbit(0, -9000); viewer.orbit(0, -9000); ok(viewer.axes().u.z > 0, 'obrót w pionie zatrzymuje się przed przewrotem (z dołu)');
    // punkt pod kursorem zostaje na miejscu podczas przybliżania
    viewer.fit(true); const x = viewer.w * 0.6, y = viewer.h * 0.55, p = viewer.pointAt(x, y).clone();
    viewer.zoom(x, y, 1.3); viewer.zoom(x, y, 1.3);
    const s = p.clone().project(viewer.cam), px = (s.x + 1) / 2 * viewer.w, py = (1 - s.y) / 2 * viewer.h;
    ok(Math.hypot(px - x, py - y) < 1, 'przybliżanie trzyma punkt pod kursorem, odchyłka: ' + Math.hypot(px - x, py - y).toFixed(2));
    for (let i = 0; i < 80; i++) viewer.zoom(x, y, 1.5);
    ok(viewer.cam.position.distanceTo(p) >= 7.9, 'przybliżanie nie przechodzi przez płytę');
    press('z'); ok(inside(), 'skrót Z pokazuje wszystko');
    viewer.pan(60, 30); const before = state().cam.join(); press('z', { metaKey: true }); press('z', { ctrlKey: true });
    ok(state().cam.join() === before, 'Z z klawiszem ⌘ albo Ctrl nie rusza kamery');
    // przesuwanie: chwycony punkt jedzie razem z kursorem, także po przybliżeniu rogu płyty
    viewer.fit(true); const at = v => { const q = v.clone().project(viewer.cam); return [(q.x + 1) / 2 * viewer.w, (1 - q.y) / 2 * viewer.h]; };
    const corner = viewer.cam.position.clone().set(BED / 2 - 1, 1 - BED / 2, 0), [cx, cy] = at(corner);
    for (let i = 0; i < 12; i++) viewer.zoom(cx, cy, 1.3);
    const grab = viewer.pointAt(cx, cy), g0 = at(grab); viewer.pan(40, 20, grab); const g1 = at(grab);
    ok(Math.hypot(g1[0] - g0[0] - 40, g1[1] - g0[1] - 20) < 1, 'przesuwany punkt trzyma się kursora, ruch: ' + [g1[0] - g0[0], g1[1] - g0[1]].map(v => v.toFixed(1)));
    // rozpoznawanie kółka i gładzika (zdarzenia o kształcie, jaki wysyła przeglądarka)
    const spy = (list, pause) => { const calls = [], keep = {}; for (const n of ['zoom', 'orbit', 'pan']) { keep[n] = viewer[n]; viewer[n] = (...a) => calls.push([n, ...a]); }
      viewer.wheelLast = null; let t = 1000; try { for (const e of list) viewer.wheel({ deltaMode: 0, deltaX: 0, deltaY: 0, wheelDeltaY: 0, ctrlKey: false, shiftKey: false, ...e }, 10, 10, t += pause || 16); } finally { Object.assign(viewer, keep); viewer.wheelLast = null; } return calls; };
    const names = c => c.map(a => a[0]).join();
    ok(names(spy([{ deltaY: 100, wheelDeltaY: -120 }])) === 'zoom', 'kółko myszy przybliża');
    ok(names(spy([{ deltaY: 7, wheelDeltaY: -21 }, { deltaY: 40, wheelDeltaY: -120 }, { deltaY: 80, wheelDeltaY: -240 }])) === 'orbit,orbit,orbit', 'ruch dwoma palcami nie przeskakuje w przybliżanie');
    ok(names(spy([{ deltaY: 7, wheelDeltaY: -21 }, { deltaY: 100, wheelDeltaY: -120 }], 1000)) === 'orbit,zoom', 'po przerwie kółko jest rozpoznawane od nowa');
    const pinch = spy([{ deltaY: -5, wheelDeltaY: 120, ctrlKey: true }])[0], tick = spy([{ deltaY: -100, wheelDeltaY: 120, ctrlKey: true }])[0];
    ok(pinch[0] === 'zoom' && Math.abs(Math.log(pinch[3]) - 5 * 0.0072) < 0.002, 'szczypanie ma siłę jak w Modo, jest: ' + pinch[3]);
    ok(tick[0] === 'zoom' && tick[3] < 1.35, 'Ctrl i kółko myszy nie skacze, jest: ' + tick[3]);
    const two = spy([{ deltaX: 10, deltaY: 0 }])[0]; ok(two[0] === 'orbit' && Math.abs(two[1]) === 6, 'obrót gładzikiem ma czułość z Modo (0,6)');
    // zmiana rozmiaru rysuje od razu, bez pustej klatki
    const fr = viewer.frames; viewer.resize(); ok(viewer.frames > fr, 'po zmianie rozmiaru widok rysuje się od razu');
    // po uspokojeniu widok nie rysuje w kółko
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await silnik.spokoj();   // ⌘Z wyżej cofnęło też wymiar, więc model się przelicza
    for (let i = 0; viewer.pending && i < 60; i++) await wait(50);   // zaległa klatka (w tle przeglądarka rysuje rzadko)
    const f0 = viewer.frames; await wait(250); ok(viewer.frames === f0, 'widok nie rysuje, gdy nic się nie zmienia');
    // motywy, menu, języki
    for (const t of ['light', 'dark']) { setTheme(t); ok(root.dataset.theme === t, 'motyw: ' + t); }
    for (const l of ['en', 'pl']) {
      changeLang(l); ok($('#setBtn').getAttribute('aria-label') === (l === 'en' ? 'Settings' : 'Ustawienia'), 'język: ' + l);
      closeMenu(); toggleMenu($('#setBtn'), settingsRows());
      ok(Math.abs(top('#menu') - top('#view') - 12) < 0.2, 'menu jest 12 px pod górną krawędzią widoku (' + l + ')');
      ok($('#menu').scrollWidth <= $('#menu').clientWidth, 'napisy menu się mieszczą (' + l + ')');
      press('Escape'); ok(!menuOpen(), 'Escape zamyka menu');
      ok(document.activeElement !== $('#setBtn'), 'po menu otwartym myszą Escape nie zostawia fokusu na przycisku');
    }
    press('?'); ok(!$('#keysModal').hidden, '? otwiera skróty'); press('Escape'); ok($('#keysModal').hidden, 'Escape zamyka skróty');
    ok(!errors.length, 'błędy w oknie: ' + errors.join('; '));
  } finally { closeMenu(); toggleKeys(false); setTheme(keep.theme); changeLang(keep.lang); store.set('zestawy', keep.zestawy); Object.assign(projekt, keep.projekt); projekt.zachowaj();
    przekroj(keep.ciecie.on); viewer.przekroj(keep.ciecie); cutUI(); ustawWidok(keep.widok); calyProjekt(); await spokoj(); viewer.fit(true); }
  return bad;
}
// model, wymiary, widoki, przekrój, pliki i eksport (pliki tylko w pamięci albo przez naTekst / zTekstu)
async function sprawdzianyModelu(ok) {
  const blisko = (a, b, d) => Math.abs(a - b) < d;
  projekt.nowy(PRZEPISY[0]); calyProjekt(); await spokoj();
  const a = state(); ok(a.czesci.map(c => c.id + c.sztuki).join() === 'polowka2,docisk1' && blisko(a.czesci[0].cm3, 13.85, 0.05) && blisko(a.czesci[1].cm3, 41.63, 0.05), 'model domyślny ma właściwe części, jest: ' + JSON.stringify(a.czesci));
  ok(!a.zmieniony && a.zestaw === _t('Domyślne') && !a.ostrzezenia.some(t => t.includes('0,65')), 'domyślne wymiary: bez zmian i bez starego błędu ząbka');
  // suwak: szybki podgląd, potem pełny model; kamera się nie rusza
  const s = $('[data-id=kat_scianki] input[type=range]'), cam = state().cam.join();
  for (const v of [54, 53, 52]) { s.value = v; s.dispatchEvent(new Event('input')); }
  await spokoj(); ok(state().szybko && state().p.kat_scianki === 52, 'przeciąganie suwaka daje szybki podgląd ostatniej wartości');
  s.dispatchEvent(new Event('change')); await spokoj();
  ok(!state().szybko && state().zmieniony && state().czesci[0].trojkaty > 8000, 'po puszczeniu suwaka jest pełna dokładność');
  ok(state().cam.join() === cam, 'zmiana wymiaru nie rusza kamery'); ok($('#fname').textContent.includes(_t('niezapisany')), 'widać, że zmiany są niezapisane');
  ok($('[data-id=kat_scianki]').classList.contains('chg'), 'zmieniony wymiar jest oznaczony');
  // pole: przecinek, wartość dokładniejsza niż krok, zakres i śmieci
  const f = $('[data-id=klosz_d] .fld input'), wpisz = v => { f.value = v; f.dispatchEvent(new Event('change')); return projekt.p.klosz_d; };
  ok(wpisz('159,37') === 159.37, 'pole przyjmuje przecinek i dokładną wartość'); ok(wpisz('999') === 200 && wpisz('abc') === 200, 'pole pilnuje zakresu i odrzuca śmieci');
  await spokoj(); ok(state().ostrzezenia.includes(_t('Części nie mieszczą się razem na stole.')), 'za duży model: ostrzeżenie o stole');
  $('[data-id=klosz_d] .rst').click(); ok(projekt.p.klosz_d === 160, 'przycisk wraca do wartości domyślnej');
  zmien('zabek', 0.6, false); ok(state().ostrzezenia.some(t => t.includes(liczba(0.45))), 'za wysoki ząbek: ostrzeżenie z wartością'); zmien('zabek', 0.4, false);
  // zestawy
  ok(zapiszZestaw(' Próba ') && state().zestaw === 'Próba', 'zestaw wymiarów się zapisuje'); wczytajZestaw(null); ok(projekt.p.kat_scianki === 55, 'domyślne wymiary wracają');
  wczytajZestaw('Próba'); ok(projekt.p.kat_scianki === 52 && state().zestaw === 'Próba', 'własny zestaw wraca');
  // cofanie: zmiana zestawu niczego nie gubi, a całe przeciągnięcie to jeden krok
  const M = isMac ? { metaKey: true } : { ctrlKey: true };
  zmien('hak', 1.1, false); wczytajZestaw(null); ok(projekt.p.hak === 1, 'domyślne zastępują własne wymiary');
  press('z', M); ok(projekt.p.hak === 1.1 && projekt.p.kat_scianki === 52, 'Cofnij po zmianie zestawu przywraca własne wymiary');
  press('z', { ...M, shiftKey: true }); ok(projekt.p.hak === 1 && projekt.p.kat_scianki === 55, 'Ponów wraca do zestawu');
  for (const v of [56, 57, 58]) zmien('kat_scianki', v, true); zmien('kat_scianki', 58, false); press('z', M); ok(projekt.p.kat_scianki === 55, 'przeciągnięcie suwaka cofa się jednym krokiem');
  zmien('hak', 1.2, false); press('z', { ...M, shiftKey: true }); ok(projekt.p.hak === 1.2 && projekt.p.kat_scianki === 55, 'nowa zmiana kasuje Ponów'); wczytajZestaw('Próba');
  // plik: zapis i odczyt bez strat, złe pliki odrzucone
  const txt = naTekst(projekt.r, projekt.p), x = zTekstu(txt); ok(!x.blad && !x.poprawione && slad(x.r, x.p) === projekt.slad, 'plik .majster wraca bez zmian');
  const d = JSON.parse(txt), zly = o => zTekstu(JSON.stringify({ ...d, ...o }));
  ok([zTekstu('{'), zTekstu('null'), zly({ format: 'inny' }), zly({ parametry: [] }), zly({ przepis: 'brak' }), zly({ wersjaPrzepisu: 99 }), zly({ wersjaPliku: 'x' })].every(q => q.blad), 'uszkodzone, obce i nowsze pliki są odrzucane');
  const n = zly({ parametry: { klosz_d: 5000, grid: 'tak', obce: 1, __proto__: { hak: 3 } } }); ok(n.poprawione && n.p.klosz_d === 200 && n.p.grid === true && !('obce' in n.p) && n.p.hak === 1, 'złe wartości w pliku są poprawiane');
  if (api.web) {
    const w = api._wybor, stare = { ...w };
    w.saveAs = 'lampa.majster'; ok(await zapiszPlik(false) && !projekt.zmieniony && projekt.plik.name === 'lampa.majster', 'pierwszy zapis pyta o nazwę');
    zmien('hak', 1.2, false); w.fail = true; ok(!(await zapiszPlik(false)) && projekt.zmieniony, 'nieudany zapis zostawia zmiany jako niezapisane'); w.fail = false;
    w.open = 'lampa.majster'; w.ask = 'cancel'; ok(!(await otworz()) && projekt.p.hak === 1.2, 'Anuluj zostawia niezapisane zmiany');
    w.ask = 'discard'; ok(await otworz() && projekt.p.hak === 1 && !projekt.zmieniony, 'Nie zapisuj otwiera plik z dysku');
    zmien('hak', 1.3, false); w.ask = 'save'; ok(await nowy(PRZEPISY[0]) && !projekt.plik && JSON.parse(api._pliki.get('lampa.majster')).parametry.hak === 1.3, 'Zapisz zapisuje przed zmianą projektu');
    zmien('hak', 1.1, false); w.saveAs = 'inna.majster'; await zapiszPlik(true); api._pliki.set('inna.majster', 'zmiana'); zmien('hak', 1.2, false);
    ok(!(await zapiszPlik(false)) && api._pliki.get('inna.majster') === 'zmiana' && projekt.zmieniony, 'plik zmieniony poza programem nie jest nadpisywany bez zgody');
    w.replace = true; ok(await zapiszPlik(false) && !projekt.zmieniony, 'po zgodzie jest nadpisywany'); w.replace = false; await nowy(PRZEPISY[0]);
    api._pliki.set('zly.majster', 'x'); w.open = 'zly.majster'; w.ask = 'discard'; ok(!(await otworz()) && !projekt.plik, 'zły plik niczego nie zmienia');
    // eksport zaraz po szybkim podglądzie musi być pełny i z bieżących wymiarów
    api._eksport.length = 0; zmien('klosz_d', 158, true); ok(await eksport('3mf') && !wynik.szybko && wynikSlad === sladTeraz(), 'eksport czeka na pełny model z bieżących wymiarów');
    ok(await eksport('stl') && api._eksport.length === 3 && api._eksport.slice(1).every(q => new DataView(q.data.buffer, q.data.byteOffset).getUint32(80, true) * 50 + 84 === q.data.length), '3MF i dwa poprawne pliki STL');
    api._pliki.clear(); Object.assign(w, stare);
  }
  projekt.nowy(PRZEPISY[0]); calyProjekt(); await spokoj();
  // widoki: położenie docisku i widoczność
  const czekaj = async () => { const t = Date.now(); do await new Promise(r => setTimeout(r, 50)); while (viewer.ex !== viewer.exTo && Date.now() - t < 4000); }, el = (g, i = 0) => viewer.egz.filter(e => e.mesh.material.userData.kolor === g)[i];
  ustawWidok('rozlozone'); await czekaj(); ok(blisko(el('docisk').mesh.matrix.elements[14], 71.9, 0.01) && blisko(el('docisk').mesh.matrix.elements[0], 1, 1e-6), 'rozłożone: docisk u góry, występami nad przerwami');
  ustawWidok('zlozone'); await czekaj(); ok(blisko(el('docisk').mesh.matrix.elements[14], 1.9, 0.01) && blisko(el('docisk').mesh.matrix.elements[0], Math.cos(Math.PI / 6), 1e-6), 'złożone: docisk na folii, obrócony do pozycji zamkniętej');
  ustawWidok('stol'); ok(viewer.bed.visible && !el('klosz').mesh.visible && !el('folia').mesh.visible && el('polowka2').mesh.visible, 'stół: płyta i części do druku, bez klosza i folii');
  // przekrój: wypełnienie widać na obrazie, po wyłączeniu znika
  ustawWidok('zlozone'); await czekaj(); viewer.fit(true); przekroj(true); viewer.przekroj({ kat: 30, odl: 0, strona: 1 }); viewer.theme('light');
  const ile = () => { viewer.draw(); const c = document.createElement('canvas'); c.width = 400; c.height = 250; const g = c.getContext('2d'); g.drawImage(viewer.canvas, 0, 0, 400, 250);
    const q = g.getImageData(0, 0, 400, 250).data; let k = 0; for (let i = 0; i < q.length; i += 4) if (Math.abs(q[i] - 18) < 8 && Math.abs(q[i + 1] - 128) < 8 && Math.abs(q[i + 2] - 106) < 8) k++; return k; };
  toast('x'); ok($('#toast').getBoundingClientRect().bottom <= $('#cut').getBoundingClientRect().top, 'komunikat nie zasłania paska przekroju');
  const zap = ile(); ok(zap > 150, 'przekrój wypełnia docisk, pikseli: ' + zap);
  przekroj(false); ok(ile() < 5, 'po wyłączeniu przekroju nie ma wypełnienia'); applyTheme();
  // zwalnianie pamięci karty graficznej przy wielu zmianach
  const geo = viewer.renderer.info.memory.geometries; for (let i = 0; i < 5; i++) { zmien('hak', 1 + i / 10, true); await spokoj(); viewer.draw(); }
  ok(viewer.renderer.info.memory.geometries <= geo + 2, 'siatki są zwalniane, było ' + geo + ', jest ' + viewer.renderer.info.memory.geometries);
}
window.majsterTest = {
  gotowe: spokoj, zmien, widok: ustawWidok, przekroj: (v, o) => { przekroj(v); if (o) { viewer.przekroj(o); cutUI(); } }, otworzSciezke, zapisz: zapiszPlik, nowy: () => nowy(PRZEPISY[0]),
  zestawy: () => toggleMenu($('#setPick'), zestawyRows()), plikMenu: () => toggleMenu($('#recBtn'), plikRows()), oknoNazwy, eksport,
  state, sprawdziany, theme: setTheme, lang: changeLang, keys: toggleKeys,
  settings: () => toggleMenu($('#setBtn'), settingsRows()), updState: updShow,
  fit: () => viewer.fit(), orbit: (dx, dy) => viewer.orbit(dx, dy), pan: (dx, dy) => viewer.pan(dx, dy), zoom: (x, y, k) => viewer.zoom(x, y, k),
};
