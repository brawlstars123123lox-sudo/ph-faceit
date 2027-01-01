'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('ph:info');
contextBridge.exposeInMainWorld('PHDesktop', {
  version: info.version,
  platform: info.platform,
  minimize: () => ipcRenderer.send('ph:min'),
  toggleMaximize: () => ipcRenderer.send('ph:max'),
  close: () => ipcRenderer.send('ph:close'),
  reload: () => ipcRenderer.send('ph:reload'),
  retry: () => ipcRenderer.send('ph:retry'),
  openExternal: u => ipcRenderer.send('ph:external', u),
  zoom: d => ipcRenderer.send('ph:zoom', d),
  onStatus: cb => ipcRenderer.on('ph:status', (_e, s) => cb(s))
});
