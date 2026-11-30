// Wersja przeglądarkowa do testów: ten sam zestaw co preload.js, a pliki żyją w pamięci karty (_pliki).
// _wybor: odpowiedzi „okienek” w testach: nazwa pliku do otwarcia albo zapisu (null = anulowano) i odpowiedź na pytanie o zapis.
'use strict';
if (!window.api) window.api = {
  platform: /Mac/.test(navigator.platform) ? 'darwin' : 'win32', web: true,
  _pliki: new Map(), _eksport: [], _wybor: { open: null, saveAs: 'test.majster', ask: 'discard', replace: false, fail: false },
  chromeColors() {}, lang() {}, onFullscreen() {},
  async ready() { return { open: null, last: null }; },
  async fileOpen() { return this._wybor.open === null ? null : this.fileRead(this._wybor.open); },
  async fileRead(f) { return this._pliki.has(f) ? { path: f, name: f, text: this._pliki.get(f), odcisk: this._pliki.get(f) } : { error: 'nie ma', missing: true }; },
  async fileSave(f, text, znany) { if (this._wybor.fail) return { error: 'EPERM' }; const jest = this._pliki.get(f); if (jest !== undefined && jest !== znany && jest !== text && !this._wybor.replace) return null; this._pliki.set(f, text); return { path: f, name: f, odcisk: text }; },
  async fileSaveAs(name, text) { const f = this._wybor.saveAs; return f === null ? null : this.fileSave(f, text, this._pliki.get(f)); },
  async fileCurrent() {}, async askSave() { return this._wybor.ask; },
  async export3mf(name, data) { this._eksport.push({ name: name + '.3mf', data }); return { path: name, name: name + '.3mf' }; },
  async exportStl(files) { this._eksport.push(...files.map(x => ({ name: x.name + '.stl', data: x.data }))); return { path: 'folder', name: 'folder', count: files.length }; },
  onOpenPath() {}, onMenuCmd() {},
  async updateGet() { return { state: 'none', current: '0.2.0' }; },
  async updateCheck() { return { state: 'none', current: '0.2.0' }; },
  async updateInstall() { return false; }, onUpdateStatus() {},
};
