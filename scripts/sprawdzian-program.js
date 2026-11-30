// Sprawdzian w prawdziwym programie: osobne, tymczasowe ustawienia, bez sieci.
// Puszcza majsterTest.sprawdziany(), sprawdza most i zapis ustawień, robi zrzuty w obu motywach.
// Uruchomienie: electron scripts/sprawdzian-program.js [folder na wyniki]
const { app, BrowserWindow, Menu, dialog } = require('electron');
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
    w.webContents.on('console-message', e => { if (e.level === 'error' && !/file:\/\/\S*\/tajne\.txt/.test(e.message)) bad.push('konsola: ' + e.message); });   // tajne.txt: celowa próba z punktu 7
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
    // pliki na dysku; okienka systemowe podstawiamy, reszta działa naprawdę
    const dir = fs.mkdtempSync(path.join(out, 'pliki-')), plik = path.join(dir, 'Moja lampa ą.majster'), czytaj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
    let wybor = plik, odp = 1; const pytania = [];
    dialog.showSaveDialog = async () => ({ canceled: !wybor, filePath: wybor }); dialog.showOpenDialog = async () => ({ canceled: !wybor, filePaths: wybor ? [wybor] : [] });
    dialog.showMessageBox = async (w0, o) => { pytania.push(o.message); return { response: odp }; };
    await js("majsterTest.zmien('kat_scianki', 52, false)"); ok(await js('majsterTest.zapisz(true)'), 'Zapisz jako działa');
    ok(czytaj(plik).parametry.kat_scianki === 52 && czytaj(plik).format === 'majster', 'plik .majster ma zmieniony wymiar'); ok(!fs.readdirSync(dir).some(f => f.endsWith('.tmp')), 'po zapisie nie zostają pliki tymczasowe');
    ok((await js('majsterTest.state()')).plik.name === 'Moja lampa ą.majster' && !(await js('majsterTest.state()')).zmieniony, 'po zapisie plik jest bieżący i bez zmian');
    ok((await js("api.fileRead('/etc/hosts')")).error && (await js(`api.fileSave(${JSON.stringify(path.join(dir, 'obcy.majster'))}, 'x')`)).error && !fs.existsSync(path.join(dir, 'obcy.majster')), 'okno nie czyta ani nie zapisuje plików, których nikt nie wybrał');
    // rozszerzenie dopisane po wyborze nazwy nie zastępuje cicho innego pliku
    fs.writeFileSync(path.join(dir, 'stary.majster'), 'cenne'); wybor = path.join(dir, 'stary'); odp = 1;
    ok(!(await js('majsterTest.zapisz(true)')) && fs.readFileSync(path.join(dir, 'stary.majster'), 'utf8') === 'cenne' && pytania.length === 1, 'dopisane rozszerzenie nie nadpisuje pliku bez pytania');
    // dwuklik pliku przy otwartym programie, z niezapisanymi zmianami
    const drugi = path.join(dir, 'druga.majster'), d2 = czytaj(plik); d2.parametry.klosz_d = 158.4; fs.writeFileSync(drugi, JSON.stringify(d2));
    const dwuklik = async f => { app.emit('open-file', { preventDefault() {} }, f); await wait(700); await js('majsterTest.gotowe()'); return js('majsterTest.state()'); };
    await js("majsterTest.zmien('hak', 1.2, false)"); odp = 2; ok((await dwuklik(drugi)).p.hak === 1.2, 'Anuluj zostawia niezapisaną pracę');
    odp = 0; let s2 = await dwuklik(drugi); ok(s2.p.klosz_d === 158.4 && s2.plik.name === 'druga.majster' && czytaj(plik).parametry.hak === 1.2, 'Zapisz zapisuje bieżący plik i otwiera kliknięty, jest: ' + JSON.stringify(s2.plik));
    // ponowne wczytanie okna (jak nowe uruchomienie): wraca plik i niezapisane zmiany
    await js("majsterTest.zmien('grid_h', 12, false)"); await js('majsterTest.gotowe()');
    const wczytaj = async () => { const p = new Promise(r => w.webContents.once('did-finish-load', r)); w.webContents.reload(); await p; await js('majsterTest.gotowe()'); return js('majsterTest.state()'); };
    s2 = await wczytaj(); ok(s2.p.grid_h === 12 && s2.zmieniony && s2.plik && s2.plik.name === 'druga.majster', 'po ponownym uruchomieniu wracają plik i niezapisane zmiany');
    ok(await js('majsterTest.zapisz(false)') && czytaj(drugi).parametry.grid_h === 12, 'przywrócony plik da się zapisać');
    d2.parametry.grid_h = 9; fs.writeFileSync(drugi, JSON.stringify(d2)); s2 = await wczytaj(); ok(s2.p.grid_h === 9 && !s2.zmieniony, 'plik zmieniony poza programem wczytuje się od nowa');
    fs.renameSync(drugi, drugi + '.x'); s2 = await wczytaj(); ok(s2.p.grid_h === 9 && !s2.plik && s2.zmieniony, 'gdy pliku już nie ma, wymiary zostają jako niezapisane');
    // --- przypadki z recenzji 0.2: nie zgubić i nie nadpisać pracy ---
    const pA = path.join(dir, 'A.majster'), pB = path.join(dir, 'B.majster'), baza = () => JSON.parse(JSON.stringify(d2));
    const zapiszPlik = (f, o, reszta = {}) => { const d = { ...baza(), ...reszta }; Object.assign(d.parametry, { klosz_d: 160, hak: 1 }, o); fs.writeFileSync(f, JSON.stringify(d)); };
    const otworzA = async () => { odp = 1; await dwuklik(pA); };
    // 1. ten sam plik otwarty ponownie i „Zapisz”: panel ma pokazywać to, co właśnie zapisano
    zapiszPlik(pA, { hak: 0.5 }); await otworzA(); await js("majsterTest.zmien('hak', 1.2, false)"); odp = 0; s2 = await dwuklik(pA);
    ok(czytaj(pA).parametry.hak === 1.2 && s2.p.hak === 1.2 && !s2.zmieniony, '1: po „Zapisz” i ponownym otwarciu tego samego pliku zostają zapisane wymiary, w panelu hak ' + s2.p.hak);
    // 3. plik otwarty, gdy poprzedni jeszcze się wczytuje przy starcie
    zapiszPlik(pA, { hak: 0.5 }); await otworzA(); zapiszPlik(pA, { hak: 0.6 }); zapiszPlik(pB, { hak: 1.4 });
    const rf = fs.promises.readFile; fs.promises.readFile = async (f, ...a) => { if (String(f).endsWith('A.majster')) await wait(900); return rf.call(fs.promises, f, ...a); };
    { const p = new Promise(r => w.webContents.once('did-finish-load', r)); w.webContents.reload(); await p; await wait(250); app.emit('open-file', { preventDefault() {} }, pB); await wait(2200); }
    fs.promises.readFile = rf; await js('majsterTest.gotowe()'); s2 = await js('majsterTest.state()');
    ok(s2.plik && s2.plik.name === 'B.majster' && s2.p.hak === 1.4, '3: plik otwarty podczas startu ma swoje wymiary, jest: ' + (s2.plik && s2.plik.name) + ' hak ' + s2.p.hak);
    // 5. ostatni plik z nowszej wersji albo uszkodzony: po starcie nie da się go nadpisać
    for (const [nazwa, psuj] of [['z nowszej wersji', () => zapiszPlik(pA, { hak: 0.9 }, { wersjaPrzepisu: 99 })], ['uszkodzony', () => fs.writeFileSync(pA, '{"format":"maj')]]) {
      zapiszPlik(pA, { hak: 0.5 }); await otworzA(); psuj(); const przed = fs.readFileSync(pA, 'utf8'); s2 = await wczytaj(); wybor = null; await js('majsterTest.zapisz(false)');
      ok(!s2.plik && s2.zmieniony && fs.readFileSync(pA, 'utf8') === przed, '5: plik ' + nazwa + ' nie zostaje podpięty ani nadpisany po starcie');
    }
    // 6. plik zmieniony poza programem: pytanie przed zastąpieniem (w trakcie pracy i po ponownym uruchomieniu)
    for (const restart of [false, true]) {
      zapiszPlik(pA, { hak: 0.5 }); await otworzA(); await js("majsterTest.zmien('grid_h', 20, false)"); zapiszPlik(pA, { hak: 0.6 }); if (restart) await wczytaj();
      const n = pytania.length; odp = 1; const z = await js('majsterTest.zapisz(false)');
      ok(!z && czytaj(pA).parametry.hak === 0.6 && pytania.length === n + 1, '6: zmiany w pliku spoza programu nie giną bez pytania' + (restart ? ' (po starcie)' : ''));
      odp = 0; ok(await js('majsterTest.zapisz(false)') && czytaj(pA).parametry.grid_h === 20, '6: po zgodzie plik się zapisuje' + (restart ? ' (po starcie)' : ''));
    }
    // 7. okno nie czyta plików z dysku z pominięciem listy wybranych
    const obcy = path.join(dir, 'tajne.txt'); fs.writeFileSync(obcy, 'TAJNE');
    const adres = require('url').pathToFileURL(obcy).href, proba = u => js(`fetch(${JSON.stringify(u)}).then(r => r.ok ? r.text() : 'odmowa', () => 'odmowa')`);
    ok(!(await proba(adres)).includes('TAJNE'), '7: okno nie czyta obcego pliku przez fetch');
    for (const u of ['../main.js', '%2e%2e/main.js', '..%2fmain.js', '%2e%2e%2fmain.js', '..%5cmain.js']) ok(!(await proba(await js(`new URL(${JSON.stringify('/' + u)}, location.href).href`))).includes('BrowserWindow'), '7: okno nie wychodzi poza swój folder: ' + u);
    // 8. bardzo długa nazwa projektu: dwa osobne pliki STL
    const stlDir = path.join(dir, 'stl'); fs.mkdirSync(stlDir); wybor = path.join(dir, 'x'.repeat(100) + '.majster'); await js('majsterTest.zapisz(true)'); wybor = stlDir; await js("majsterTest.eksport('stl')");
    ok(fs.readdirSync(stlDir).length === 2, '8: długa nazwa nie łączy dwóch plików STL w jeden, jest: ' + fs.readdirSync(stlDir).length);
    // 9. dwa pliki kliknięte szybko po sobie: otwiera się drugi; ⌘S w trakcie eksportu nie przepada
    zapiszPlik(pA, { hak: 0.5 }); zapiszPlik(pB, { hak: 1.4 }); odp = 1; app.emit('open-file', { preventDefault() {} }, pA); s2 = await dwuklik(pB);
    ok(s2.plik && s2.plik.name === 'B.majster', '9: drugi szybki dwuklik nie przepada, jest: ' + (s2.plik && s2.plik.name));
    wybor = path.join(dir, 'w-trakcie.3mf'); await js("majsterTest.zmien('hak', 1.1, true); window.__e = majsterTest.eksport('3mf'); window.__z = majsterTest.zapisz(false); Promise.all([__e, __z])");
    ok(czytaj(pB).parametry.hak === 1.1, '9: zapis wydany w trakcie eksportu się wykonuje, w pliku hak ' + czytaj(pB).parametry.hak);
    // eksport na dysk
    wybor = path.join(dir, 'lampa.3mf'); ok(await js("majsterTest.eksport('3mf')") && fs.readFileSync(wybor).subarray(0, 2).toString() === 'PK', '3MF zapisuje się na dysku');
    wybor = dir; ok(await js("majsterTest.eksport('stl')") && fs.readdirSync(dir).filter(f => f.endsWith('.stl')).length === 2, 'dwa pliki STL zapisują się na dysku');
    const n0 = pytania.length; odp = 1; ok(!(await js("majsterTest.eksport('stl')")) && pytania.length === n0 + 1, 'STL: program pyta przed zastąpieniem plików');
    odp = 1; await js('majsterTest.nowy()'); await js('majsterTest.gotowe()');
    await js("majsterTest.przekroj(true, { kat: 30 })"); await wait(500); fs.writeFileSync(path.join(out, 'przekroj.png'), (await w.webContents.capturePage()).toPNG()); await js('majsterTest.przekroj(false)');
    await js("majsterTest.widok('stol')"); await wait(400); fs.writeFileSync(path.join(out, 'stol.png'), (await w.webContents.capturePage()).toPNG()); await js("majsterTest.widok('zlozone')"); await wait(600);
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
