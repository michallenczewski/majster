// Majster — okno: motyw, język, ustawienia, skróty, aktualizacje i polecenia testowe (window.majsterTest).
import { $, isMac, keyText, zagraj, toast, toggleMenu, refreshMenu, closeMenu, menuOpen } from './ui.js';
import { Viewer, BED } from './viewer.js';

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
catch (e) { errors.push(e.message); $('#bedLbl').hidden = true; toast(_t('Nie udało się uruchomić widoku 3D')); }

/* ---------- motyw ---------- */
const sysDark = matchMedia('(prefers-color-scheme: dark)');
let themeMode = store.get('theme', 'system');
function applyTheme() {
  const t = themeMode === 'system' ? (sysDark.matches ? 'dark' : 'light') : themeMode;
  root.dataset.theme = t;
  if (viewer) viewer.theme(t);
  const cs = getComputedStyle(root);
  api.chromeColors(cs.getPropertyValue('--bg').trim(), cs.getPropertyValue('--text2').trim());
}
function setTheme(m) { themeMode = m; store.set('theme', m); applyTheme(); }
sysDark.addEventListener('change', applyTheme);

/* ---------- język ---------- */
function changeLang(l) { setLang(l); api.lang(_lang); updShow(upd); if (!$('#keysModal').hidden) keysFill(); }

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
    [_t('Widok'), [[_t('Pokaż wszystko'), 'Z'], [_t('Skróty klawiszowe'), '?']]],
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
  const modal = !$('#keysModal').hidden;
  if (e.key === 'Escape') { if (menuOpen()) closeMenu(true); else if (modal) toggleKeys(false); return; }
  if (modal && e.key === 'Tab') { e.preventDefault(); $('#keysClose').focus(); return; }   // w oknie skrótów jest tylko jeden przycisk
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.key === '?') { toggleKeys(!modal); e.preventDefault(); return; }
  if (!modal && !menuOpen() && e.key.toLowerCase() === 'z' && viewer) viewer.fit();
});

translateDom();
api.lang(_lang);
applyTheme();

/* ---------- polecenia testowe ---------- */
const state = () => ({
  theme: root.dataset.theme, themeMode, lang: _lang, menu: menuOpen(), keys: !$('#keysModal').hidden, errors: [...errors],
  cam: viewer && viewer.cam.position.toArray().map(v => +v.toFixed(3)), dir: viewer && viewer.axes().f.toArray(), frames: viewer && viewer.frames,
});
const press = (key, o = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
async function sprawdziany() {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, top = s => +$(s).getBoundingClientRect().top.toFixed(1);
  const keep = { theme: themeMode, lang: _lang };
  try {
    ok(viewer, 'widok 3D działa'); if (!viewer) return bad;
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
    await wait(120); const f0 = viewer.frames; await wait(250); ok(viewer.frames === f0, 'widok nie rysuje, gdy nic się nie zmienia');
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
  } finally { closeMenu(); toggleKeys(false); setTheme(keep.theme); changeLang(keep.lang); if (viewer) viewer.fit(true); }
  return bad;
}
window.majsterTest = {
  state, sprawdziany, theme: setTheme, lang: changeLang, keys: toggleKeys,
  settings: () => toggleMenu($('#setBtn'), settingsRows()), updState: updShow,
  fit: () => viewer.fit(), orbit: (dx, dy) => viewer.orbit(dx, dy), pan: (dx, dy) => viewer.pan(dx, dy), zoom: (x, y, k) => viewer.zoom(x, y, k),
};
