// Sprawdzian w prawdziwym programie: osobne, tymczasowe ustawienia, bez sieci.
// Puszcza majsterTest.sprawdziany(), sprawdza most i zapis ustawień, robi zrzuty w obu motywach.
// Uruchomienie: electron scripts/sprawdzian-program.js [folder na wyniki]
const { app, BrowserWindow, Menu } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os');
const arg = process.argv.slice(2).find(a => !a.startsWith('-') && !a.endsWith('.js'));
const out = arg ? path.resolve(arg) : fs.mkdtempSync(path.join(os.tmpdir(), 'majster-sprawdzian-'));
fs.mkdirSync(out, { recursive: true });
const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'majster-ustawienia-'));   // zawsze nowy folder, niczego nie kasujemy
process.env.MAJSTER_SPRAWDZIAN = '1';
app.setPath('userData', ud);
require('../main.js');
const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  try {
    await wait(300);
    const w = BrowserWindow.getAllWindows()[0], js = c => w.webContents.executeJavaScript(c);
    w.webContents.on('console-message', e => { if (e.level === 'error') bad.push('konsola: ' + e.message); });
    for (let i = 0; i < 40 && !(await js('!!window.majsterTest')); i++) await wait(150);
    ok(await js('!!window.majsterTest'), 'okno się uruchamia');
    ok(await js('!api.web && typeof require === "undefined"'), 'okno działa przez most, bez dostępu do Node.js');
    ok((await js('api.updateGet()')).current === app.getVersion(), 'most zwraca wersję programu');
    if (process.platform === 'darwin') for (const [l, want] of [['en', 'Edit'], ['pl', 'Edycja']]) {
      await js(`majsterTest.lang('${l}')`); await wait(200);
      const labels = Menu.getApplicationMenu().items.map(i => i.label);
      ok(labels.includes(want), 'menu na Macu w języku ' + l + ', jest: ' + labels.join(', '));
    }
    for (const b of await js('majsterTest.sprawdziany()')) bad.push(b);
    for (const [t, f] of [['light', 'jasny'], ['dark', 'ciemny']]) {
      await js(`majsterTest.theme('${t}')`); await wait(500);
      fs.writeFileSync(path.join(out, f + '.png'), (await w.webContents.capturePage()).toPNG());
    }
    w.setSize(900, 620); await wait(900);
    const s = JSON.parse(fs.readFileSync(path.join(ud, 'ustawienia.json'), 'utf8'));
    ok(s.bounds && s.bounds.width === 900 && s.bounds.height === 620, 'rozmiar okna zapisuje się w ustawieniach, jest: ' + JSON.stringify(s.bounds));
  } catch (e) { bad.push('wyjątek: ' + (e.stack || e.message)); }
  console.log(bad.length ? 'NIE PRZESZŁO:\n- ' + bad.join('\n- ') : 'W porządku');
  console.log('Zrzuty: ' + out);
  app.exit(bad.length ? 1 : 0);
});
