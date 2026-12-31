const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kigoDesktop', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('kigo-window-minimize'),
  toggleMaximize: () => ipcRenderer.send('kigo-window-toggle-maximize'),
  close: () => ipcRenderer.send('kigo-window-close'),
  installUpdate: (options) => ipcRenderer.invoke('kigo-app-update-install', options),
  onUpdateProgress: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('kigo-app-update-progress', handler);
    return () => ipcRenderer.removeListener('kigo-app-update-progress', handler);
  },
});
