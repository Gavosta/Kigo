const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kigoDesktop', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('kigo-window-minimize'),
  toggleMaximize: () => ipcRenderer.send('kigo-window-toggle-maximize'),
  close: () => ipcRenderer.send('kigo-window-close'),
});
