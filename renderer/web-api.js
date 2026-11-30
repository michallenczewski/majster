// Wersja przeglądarkowa do testów: ten sam zestaw co preload.js. W programie window.api już istnieje i ten plik nic nie robi.
'use strict';
if (!window.api) window.api = {
  platform: /Mac/.test(navigator.platform) ? 'darwin' : 'win32', web: true,
  chromeColors() {}, lang() {}, onFullscreen() {},
  async updateGet() { return { state: 'none', current: '0.1.0' }; },
  async updateCheck() { return { state: 'none', current: '0.1.0' }; },
  async updateInstall() { return false; }, onUpdateStatus() {},
};
