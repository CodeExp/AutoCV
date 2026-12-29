const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  exportFile: (format, fileName, html) => ipcRenderer.invoke('export', format, fileName, html),
  renderPdf: (html) => ipcRenderer.invoke('render-pdf', html),
  confirm: (message, action) => ipcRenderer.invoke('confirm', message, action),
  loadWorkspace: () => ipcRenderer.invoke('workspace:load'),
  saveWorkspace: (workspace) => ipcRenderer.sendSync('workspace:save', workspace),
  listPackages: (kind) => ipcRenderer.invoke('packages:list', kind),
  installPackage: (kind) => ipcRenderer.invoke('packages:install', kind),
  removePackage: (kind, id) => ipcRenderer.invoke('packages:remove', kind, id),
  loadPluginData: (key) => ipcRenderer.invoke('plugin-data:load', key),
  savePluginData: (key, value) => ipcRenderer.invoke('plugin-data:save', key, value),
});
