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
  site: {
    load: () => ipcRenderer.invoke('site:load'),
    save: (value) => ipcRenderer.invoke('site:save', value),
    preview: (files) => ipcRenderer.invoke('site:preview', files),
    chooseFolder: () => ipcRenderer.invoke('site:choose-folder'),
    hasSecret: (method, settings) => ipcRenderer.invoke('site:has-secret', method, settings),
    forgetSecret: (method, settings) => ipcRenderer.invoke('site:forget-secret', method, settings),
    publish: (method, settings, files, options) => ipcRenderer.invoke('site:publish', method, settings, files, options),
    onProgress: (listener) => {
      const forward = (_event, progress) => listener(progress);
      ipcRenderer.on('site:progress', forward);
      return () => ipcRenderer.off('site:progress', forward);
    },
  },
});
