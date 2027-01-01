const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');

const devUrl = process.env.AUTOCV_DEV_URL;

function createWindow() {
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 480,
    minHeight: 480,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  });

  // Links of the CV open in the user's browser, never inside the application.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());

  if (devUrl) window.loadURL(devUrl);
  else window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

/** Renders the exported page in a hidden window, so the PDF has real text and links. */
async function toPdf(html) {
  const page = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await page.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    return await page.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true });
  } finally {
    page.destroy();
  }
}

const formats = {
  html: { name: 'Page HTML', render: async (html) => html },
  pdf: { name: 'Document PDF', render: toPdf },
};

/** Returns the path of the saved file, or null when the user cancels. */
ipcMain.handle('export', async (event, format, fileName, html) => {
  if (!Object.hasOwn(formats, format)) throw new Error('Unknown export format');
  const { name, render } = formats[format];
  const { canceled, filePath } = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
    defaultPath: path.join(app.getPath('documents'), `${path.basename(fileName)}.${format}`),
    filters: [{ name, extensions: [format] }],
  });
  if (canceled || !filePath) return null;
  await writeFile(filePath, await render(html));
  return filePath;
});

ipcMain.handle('confirm', async (event, message, action) => {
  const { response } = await dialog.showMessageBox(BrowserWindow.fromWebContents(event.sender), {
    type: 'warning',
    message,
    buttons: [action, 'Annuler'],
    defaultId: 1,
    cancelId: 1,
  });
  return response === 0;
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
