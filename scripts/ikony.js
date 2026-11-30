// Ikony programu z jednego źródła (wytyczne: ../rodzina/ikony/WYTYCZNE_IKONY.md).
// Źródłem jest projekt/logo/ikona.svg (tło 1024 × 1024 od krawędzi do krawędzi, promień 225 px).
// Skrypt robi build/icon-win.png (Windows: tło 0–1023) i build/icon.png (macOS: tło 824 px od 100 do 923,
// promień 185 px), a na koniec mierzy zasięg tła w obu plikach (punkt 7 wytycznych) i zgłasza błąd, gdy się nie zgadza.
// Układ skryptu jest z Kajetu (MIT), ale SVG rysujemy na płótnie 1024 px, a nie zrzutem okna: zrzut zależy od ekranu
// i rozmywał brzeg tła o piksel. Uruchomienie: npx electron scripts/ikony.js
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const body = fs.readFileSync(path.join(R, 'projekt/logo/ikona.svg'), 'utf8')
  .replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
function svg(mac) {
  // na Macu promień 185 px przy boku 824 px; w skali 824/1024 to 230 jednostek źródła
  const b = mac ? body.replace('rx="225"', 'rx="' + (185 * 1024 / 824).toFixed(2) + '"') : body;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">' +
    (mac ? '<g transform="translate(100,100) scale(' + 824 / 1024 + ')">' : '<g>') + b + '</g></svg>';
}
function extent(img) {   // zasięg nieprzezroczystych pikseli w środkowym wierszu i kolumnie
  const { width: w, height: h } = img.getSize(), px = img.toBitmap(), a = (x, y) => px[(y * w + x) * 4 + 3] > 250;
  const run = f => { let lo = -1, hi = -1; for (let i = 0; i < w; i++) if (f(i)) { if (lo < 0) lo = i; hi = i; } return lo + '–' + hi; };
  return [run(i => a(i, h >> 1)), run(i => a(w >> 1, i))];
}
app.whenReady().then(async () => {
  let code = 0;
  try {
    const w = new BrowserWindow({ show: false });
    await w.loadURL('about:blank');
    for (const [out, mac, want] of [['build/icon-win.png', false, '0–1023'], ['build/icon.png', true, '100–923']]) {
      const url = await w.webContents.executeJavaScript(`(async () => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(${JSON.stringify(svg(mac))}); await i.decode();
        const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(i, 0, 0, 1024, 1024); return c.toDataURL('image/png'); })()`);
      const png = Buffer.from(url.split(',')[1], 'base64'), got = extent(nativeImage.createFromBuffer(png));
      fs.mkdirSync(path.join(R, 'build'), { recursive: true }); fs.writeFileSync(path.join(R, out), png);
      const ok = got.every(g => g === want); if (!ok) code = 1;
      console.log(`${out}: wiersz ${got[0]}, kolumna ${got[1]} — ${ok ? 'zgodnie z wytycznymi' : 'ŹLE, ma być ' + want}`);
    }
  } catch (err) { console.error(err); code = 1; }
  app.exit(code);
});
