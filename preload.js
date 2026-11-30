// Majster — most między oknem a procesem głównym. Wersja przeglądarkowa ma ten sam zestaw w renderer/web-api.js.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  web: false,
  chromeColors: (bg, fg) => ipcRenderer.send('chrome-colors', bg, fg),
  lang: l => ipcRenderer.send('lang', l),   // język menu programu (Mac)
  onFullscreen: cb => ipcRenderer.on('fullscreen', (e, v) => cb(v)),
  // pliki (okno dostaje tylko to, co wybrał użytkownik)
  ready: () => ipcRenderer.invoke('ready'),
  fileOpen: () => ipcRenderer.invoke('file-open'),
  fileRead: f => ipcRenderer.invoke('file-read', f),
  fileSave: (f, text, znany) => ipcRenderer.invoke('file-save', f, text, znany),
  fileSaveAs: (name, text) => ipcRenderer.invoke('file-save-as', name, text),
  fileCurrent: f => ipcRenderer.invoke('file-current', f),
  askSave: name => ipcRenderer.invoke('ask-save', name),
  export3mf: (name, data) => ipcRenderer.invoke('export-3mf', name, data),
  exportStl: files => ipcRenderer.invoke('export-stl', files),
  onOpenPath: cb => ipcRenderer.on('open-path', (e, f) => cb(f)),
  onMenuCmd: cb => ipcRenderer.on('menu-cmd', (e, c) => cb(c)),
  updateGet: () => ipcRenderer.invoke('update-get'),
  updateCheck: () => ipcRenderer.invoke('update-check'),
  updateInstall: () => ipcRenderer.invoke('update-install'),
  onUpdateStatus: cb => ipcRenderer.on('update-status', (e, s) => cb(s)),
});
