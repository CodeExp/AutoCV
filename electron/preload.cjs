const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  exportFile: (format, fileName, html) => ipcRenderer.invoke('export', format, fileName, html),
  confirm: (message, action) => ipcRenderer.invoke('confirm', message, action),
});
