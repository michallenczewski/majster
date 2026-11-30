// Majster — proces główny: okno, ustawienia na dysku i aktualizacje. Szkielet przeniesiony z Kajetu (MIT).
// Szczegóły w ARCHITEKTURA.md.
const { app, BrowserWindow, ipcMain, shell, net, nativeTheme, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { spawn } = require('child_process');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const { Readable } = require('stream');

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';

/* ---------- ustawienia ---------- */
const settingsFile = () => path.join(app.getPath('userData'), 'ustawienia.json');
let settings = { bounds: null, maximized: false };
function loadSettings() { try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); } catch (e) {} }
// zapis ustawień odroczony (ruch okna wysyła dziesiątki zdarzeń na sekundę) i atomowy
let settingsT = 0;
function saveSettings(now) {
  clearTimeout(settingsT);
  if (!now) { settingsT = setTimeout(() => saveSettings(true), 400); return; }
  try { const f = settingsFile(); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(settings, null, 1)); fs.renameSync(f + '.tmp', f); } catch (e) {}
}

/* ---------- okno ---------- */
ipcMain.on('chrome-colors', (e, bg, fg) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (isWin && w) try { w.setTitleBarOverlay({ color: bg, symbolColor: fg, height: 52 }); } catch (err) {}
});

/* ---------- aktualizacje (z Kajetu) ---------- */
const REPO = 'michallenczewski/majster';
let upd = { state: 'idle' };
const verNum = v => String(v || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
const newer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const tellAll = (ch, v) => { for (const w of BrowserWindow.getAllWindows()) w.webContents.send(ch, v); };
// W trakcie pobierania, instalacji albo po otwarciu obrazu dysku sprawdzanie niczego nie zmienia.
const updBusy = () => upd && /^(downloading|ready|opened)$/.test(upd.state);
async function updCheck() {
  if (updBusy()) { tellAll('update-status', upd); return upd; }
  try {
    const r = await net.fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { 'User-Agent': 'Majster' } });
    if (r.status === 404) { if (!updBusy()) upd = { state: 'none' }; upd.current = app.getVersion(); tellAll('update-status', upd); return upd; }   // nie ma jeszcze żadnego wydania
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const j = await r.json(), v = String(j.tag_name || '').replace(/^v/, '');
    const want = isWin ? /-win-x64\.exe$/ : isMac ? new RegExp('-mac-' + process.arch + '\\.dmg$') : null;
    const a = want && (j.assets || []).find(x => want.test(x.name));
    if (updBusy()) return upd;   // pobieranie zaczęło się, zanim przyszła odpowiedź
    upd = a && newer(v, app.getVersion()) ? { state: 'available', version: v, url: a.browser_download_url, name: a.name.replace(/[^a-z0-9._-]/gi, ''), size: a.size, sha256: /^sha256:[0-9a-f]{64}$/i.test(a.digest || '') ? a.digest.slice(7).toLowerCase() : null } : { state: 'none', version: v };
  } catch (err) { if (updBusy()) return upd; upd = { state: 'error', error: 'network', detail: err.message }; }
  upd.current = app.getVersion(); tellAll('update-status', upd); return upd;
}
// błąd idzie do okna jako kod (network, incomplete, checksum, save, disk), a okno tłumaczy go przez _t
const codeErr = (code, detail) => Object.assign(new Error(detail || code), { majsterCode: code });
async function updInstall() {
  if (upd.state === 'opened' && upd.file) { shell.openPath(upd.file); return true; }   // Mac: ponowne otwarcie pobranego obrazu dysku
  if (upd.state !== 'available') return false;   // jedno pobieranie naraz
  const u = upd;
  const file = path.join(isMac ? app.getPath('downloads') : app.getPath('temp'), u.name);
  u.state = 'downloading'; u.got = 0; delete u.error; tellAll('update-status', u);
  // pobieranie przerywamy, gdy przez 30 s nie przyszedł żaden bajt (zawieszone połączenie)
  const ac = new AbortController(); let lastByte = Date.now(), diskErr = false;
  const stall = setInterval(() => { if (Date.now() - lastByte > 30000) ac.abort(); }, 5000);
  try {
    let r; try { r = await net.fetch(u.url, { headers: { 'User-Agent': 'Majster' }, signal: ac.signal }); } catch (err) { throw codeErr('network', err.message); }
    if (!r.ok || !r.body) throw codeErr('network', 'HTTP ' + r.status);
    const hash = crypto.createHash('sha256'); let last = 0;
    const src = Readable.fromWeb(r.body);
    src.on('data', c => { lastByte = Date.now(); hash.update(c); u.got += c.length; if (Date.now() - last > 400) { last = Date.now(); tellAll('update-status', u); } });
    const out = fs.createWriteStream(file + '.part'); out.on('error', () => { diskErr = true; });
    try { await pipeline(src, out); } catch (err) { throw codeErr(diskErr ? 'disk' : 'network', err.message); }
    // instalator uruchamiamy tylko wtedy, gdy przyszedł cały i niezmieniony
    if (u.size && u.got !== u.size) throw codeErr('incomplete');
    if (u.sha256 && hash.digest('hex') !== u.sha256) throw codeErr('checksum');
    await fsp.rename(file + '.part', file);
  } catch (err) {
    fsp.unlink(file + '.part').catch(() => {}); u.state = 'available'; u.error = err.majsterCode || 'disk'; u.detail = err.message; tellAll('update-status', u); return false;
  } finally { clearInterval(stall); }
  if (isWin) {
    u.state = 'ready'; tellAll('update-status', u);
    spawn(file, ['/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); app.quit();
  } else if (isMac) { u.state = 'opened'; u.file = file; tellAll('update-status', u); shell.openPath(file); }
  return true;
}
ipcMain.handle('update-get', () => ({ ...upd, current: app.getVersion() }));
ipcMain.handle('update-check', () => updCheck());
ipcMain.handle('update-install', () => updInstall());

/* ---------- menu ---------- */
// Bez domyślnego menu Electrona: nie ma w nim przeładowania okna, a na Windows nie ma menu wcale.
// Napisy tłumaczy ten sam słownik co w oknie; język przysyła okno przy starcie i po każdej zmianie.
const dict = {};
try { new Function('window', fs.readFileSync(path.join(__dirname, 'renderer', 'lang', 'en.js'), 'utf8'))(dict); } catch (e) {}
let lang = 'pl';
const _t = s => (lang === 'en' && dict.MAJSTER_EN && dict.MAJSTER_EN[s]) || s;
ipcMain.on('lang', (e, l) => { const v = l === 'en' ? 'en' : 'pl'; if (v !== lang) { lang = v; setMenu(); } });
function setMenu() {
  if (!isMac) { Menu.setApplicationMenu(null); return; }
  const sep = { type: 'separator' }, r = (role, label) => ({ role, label });
  const t = [
    { label: 'Majster', submenu: [r('about', _t('O programie Majster')), sep, r('hide', _t('Ukryj Majstra')), r('hideOthers', _t('Ukryj pozostałe')), r('unhide', _t('Pokaż wszystkie')), sep, r('quit', _t('Zakończ Majstra'))] },
    { label: _t('Edycja'), submenu: [r('undo', _t('Cofnij')), r('redo', _t('Ponów')), sep, r('cut', _t('Wytnij')), r('copy', _t('Kopiuj')), r('paste', _t('Wklej')), r('selectAll', _t('Zaznacz wszystko'))] },
    { label: _t('Widok'), submenu: [r('togglefullscreen', _t('Pełny ekran'))] },
    { label: _t('Okno'), role: 'window', submenu: [r('minimize', _t('Minimalizuj')), r('zoom', _t('Powiększ')), r('close', _t('Zamknij')), sep, r('front', _t('Wszystkie okna na wierzch'))] },
  ];
  if (!app.isPackaged) t.push({ label: _t('Rozwój'), submenu: [r('reload', _t('Odśwież')), r('toggleDevTools', _t('Narzędzia programisty'))] });
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}
// zapamiętane położenie okna tylko wtedy, gdy wciąż leży na którymś ekranie
function boundsOnScreen(b) {
  if (!b || b.width == null) return {};
  const a = screen.getDisplayMatching(b).workArea;
  const ix = Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x), iy = Math.min(b.y + b.height, a.y + a.height) - Math.max(b.y, a.y);
  if (ix < 100 || iy < 50) return { width: Math.min(b.width, a.width), height: Math.min(b.height, a.height) };
  return b;
}

function createWindow() {
  const b = boundsOnScreen(settings.bounds), dark = nativeTheme.shouldUseDarkColors;
  const win = new BrowserWindow({
    width: b.width || 1280, height: b.height || 800, x: b.x, y: b.y,
    minWidth: 480, minHeight: 360,
    backgroundColor: dark ? '#161616' : '#f7f7f5',
    title: 'Majster', show: false,
    ...(isWin && !app.isPackaged ? { icon: path.join(__dirname, 'build', 'icon-win.png') } : {}),
    ...(isMac ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 19 } }
      : { titleBarStyle: 'hidden', titleBarOverlay: { color: dark ? '#161616' : '#f7f7f5', symbolColor: dark ? '#c4c4c1' : '#4a4945', height: 52 } }),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  if (settings.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  const remember = () => { if (!win.isMaximized() && !win.isMinimized() && !win.isFullScreen()) settings.bounds = win.getBounds(); settings.maximized = win.isMaximized(); saveSettings(); };
  win.on('resize', remember); win.on('move', remember);
  win.on('close', () => saveSettings(true));
  win.on('enter-full-screen', () => win.webContents.send('fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('fullscreen', false));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  return win;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    loadSettings(); setMenu();
    if (isMac && !app.isPackaged) try { app.dock.setIcon(path.join(__dirname, 'build', 'icon.png')); } catch (e) {}   // uruchomienie z kodu; gotowy program ma ikonę w paczce
    createWindow();
    // sprawdzian działa bez sieci
    if (!process.env.MAJSTER_SPRAWDZIAN) { setTimeout(updCheck, 15000); setInterval(updCheck, 6 * 3600 * 1000); }
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => { if (!isMac) app.quit(); });
}
