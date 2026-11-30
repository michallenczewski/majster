// Majster — most między oknem a procesem głównym. Wersja przeglądarkowa ma ten sam zestaw w renderer/web-api.js.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  web: false,
  chromeColors: (bg, fg) => ipcRenderer.send('chrome-colors', bg, fg),
  lang: l => ipcRenderer.send('lang', l),   // język menu programu (Mac)
  onFullscreen: cb => ipcRenderer.on('fullscreen', (e, v) => cb(v)),
  updateGet: () => ipcRenderer.invoke('update-get'),
  updateCheck: () => ipcRenderer.invoke('update-check'),
  updateInstall: () => ipcRenderer.invoke('update-install'),
  onUpdateStatus: cb => ipcRenderer.on('update-status', (e, s) => cb(s)),
});
