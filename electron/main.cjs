const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require('electron');
const { readJson, writeJson } = require('./jsonFile.cjs');
const packages = require('./packages.cjs');
const { registerPublishing, siteScheme } = require('./publish/index.cjs');

const devUrl = process.env.AUTOCV_DEV_URL;
const PLUGIN_SCHEME = 'autocv-plugin';
const builtInThemes = path.join(__dirname, '..', 'themes');
const inUserData = (...parts) => path.join(app.getPath('userData'), ...parts);
const folderOf = (kind) => inUserData(kind === 'theme' ? 'themes' : 'plugins');

protocol.registerSchemesAsPrivileged([
  { scheme: PLUGIN_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
  siteScheme,
]);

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
  // A plugin that could load another address in its frame would send data there despite its limits.
  window.webContents.on('will-frame-navigate', (event) => {
    const allowed = [`${PLUGIN_SCHEME}:`, `${siteScheme.scheme}:`].some((scheme) => event.url.startsWith(scheme));
    if (!event.isMainFrame && !allowed && event.url !== 'about:srcdoc') event.preventDefault();
  });

  if (devUrl) window.loadURL(devUrl);
  else window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

/** Renders a page in a hidden window, so the PDF has real text and links. */
async function toPdf(html) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'autocv-'));
  const page = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    // A file, because embedded fonts can exceed the length allowed for a data URL.
    const file = path.join(folder, 'document.html');
    fs.writeFileSync(file, html, { mode: 0o600 });
    await page.loadFile(file);
    return await page.webContents.printToPDF({
      preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true,
    });
  } finally {
    page.destroy();
    fs.rmSync(folder, { recursive: true, force: true });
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
  await fs.promises.writeFile(filePath, await render(html));
  return filePath;
});

ipcMain.handle('render-pdf', (_event, html) => toPdf(html));

const confirm = async (window, message, action, detail) => {
  const { response } = await dialog.showMessageBox(window, {
    type: 'warning',
    message,
    detail,
    buttons: [action, 'Annuler'],
    defaultId: 1,
    cancelId: 1,
  });
  return response === 0;
};
ipcMain.handle('confirm', (event, message, action) =>
  confirm(BrowserWindow.fromWebContents(event.sender), message, action));

// Career and targets ---------------------------------------------------------

ipcMain.handle('workspace:load', () =>
  readJson(inUserData('workspace.json'), (value) => value?.formatVersion === 1));

// Synchronous, so that the last change is written even when the window is closing.
ipcMain.on('workspace:save', (event, workspace) => {
  try {
    writeJson(inUserData('workspace.json'), workspace);
    event.returnValue = true;
  } catch (error) {
    console.error(error);
    event.returnValue = false;
  }
});

// Themes and plugins ---------------------------------------------------------

ipcMain.handle('packages:list', (_event, kind) => {
  if (kind !== 'theme') return packages.list('plugin', folderOf('plugin'));
  const own = packages.list('theme', builtInThemes, true);
  const ids = new Set(own.map(({ id }) => id));
  return [...own, ...packages.list('theme', folderOf('theme')).filter(({ id }) => !ids.has(id))];
});

const permissionTexts = {
  'career:read': 'lire toute votre carrière, coordonnées comprises',
  'targets:read': 'lire vos ciblages et les annonces enregistrées',
};

function describePlugin(plugin) {
  const rights = [
    ...plugin.permissions.map((name) => permissionTexts[name]),
    ...plugin.network.map((origin) => `échanger des données avec ${origin}`),
  ];
  return [
    [plugin.description, plugin.author && `Auteur : ${plugin.author}`].filter(Boolean).join('\n'),
    rights.length
      ? `Cette extension pourra :\n${rights.map((right) => `• ${right}`).join('\n')}`
      : "Cette extension n'a accès ni à votre carrière ni à Internet.",
    "AutoCV ne vérifie pas les extensions : n'installez que celles dont vous connaissez l'origine.",
  ].filter(Boolean).join('\n\n');
}

/** Returns { id }, { error } with a message for the user, or null when the user cancels. */
ipcMain.handle('packages:install', async (event, kind) => {
  if (kind !== 'theme' && kind !== 'plugin') throw new Error('Unknown package kind');
  const window = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    title: kind === 'theme' ? 'Installer un thème' : 'Installer une extension',
    filters: [{ name: 'Archive ZIP', extensions: ['zip'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths[0]) return null;
  try {
    const files = packages.readZip(fs.readFileSync(filePaths[0]));
    const item = packages.parse(kind, files);
    if (kind === 'theme' && fs.existsSync(path.join(builtInThemes, item.id))) {
      return { error: `Un thème fourni avec AutoCV porte déjà l'identifiant « ${item.id} ».` };
    }
    if (kind === 'plugin' && !(await confirm(window, `Installer « ${item.name} » ?`, 'Installer', describePlugin(item)))) {
      return null;
    }
    packages.install(folderOf(kind), item.id, files);
    return { id: item.id };
  } catch (error) {
    if (error instanceof packages.PackageError) return { error: error.message };
    console.error(error);
    return { error: "L'installation a échoué." };
  }
});

ipcMain.handle('packages:remove', (_event, kind, id) => {
  packages.remove(folderOf(kind), id);
  if (kind === 'plugin') fs.rmSync(pluginData(`installed-${id}`), { force: true });
});

const pluginData = (key) => {
  if (!/^(built-in|installed)-[a-z0-9-]+$/.test(key)) throw new Error('Invalid plugin key');
  return inUserData('plugin-data', `${key}.json`);
};
ipcMain.handle('plugin-data:load', (_event, key) => readJson(pluginData(key)).value);
ipcMain.handle('plugin-data:save', (_event, key, value) => writeJson(pluginData(key), value));

/** Serves the files of installed plugins, with the network limits announced at installation. */
async function servePlugin(request) {
  const url = new URL(request.url);
  const folder = path.join(folderOf('plugin'), url.hostname);
  const refused = new Response('Not found', { status: 404 });
  if (!/^[a-z0-9-]+$/.test(url.hostname) || !fs.existsSync(folder)) return refused;
  let plugin;
  try {
    plugin = packages.parse('plugin', packages.readFolder(folder));
  } catch {
    return refused;
  }
  const name = decodeURIComponent(url.pathname);
  const file = name === '/autocv.js' ? path.join(__dirname, 'pluginClient.js') : path.join(folder, name);
  const isInside = file.startsWith(folder + path.sep) || name === '/autocv.js';
  if (!isInside || !fs.existsSync(file) || !fs.statSync(file).isFile()) return refused;

  const own = `${PLUGIN_SCHEME}://${plugin.id}`;
  const response = await net.fetch(pathToFileURL(file).href);
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Content-Security-Policy', [
    "default-src 'none'",
    `script-src ${own}`,
    `style-src ${own} 'unsafe-inline'`,
    `img-src ${own} data: blob:`,
    `media-src ${own} data: blob:`,
    `font-src ${own} data:`,
    `connect-src ${[own, ...plugin.network].join(' ')}`,
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; '));
  return new Response(response.body, { headers });
}

app.whenReady().then(() => {
  protocol.handle(PLUGIN_SCHEME, servePlugin);
  registerPublishing();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
