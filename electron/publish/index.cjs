const { mkdir, readFile, rename, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, protocol, safeStorage, shell } = require('electron');
const { publishToFolder } = require('./folder.cjs');
const { publishByFtp } = require('./ftp.cjs');
const { publishByGit, readRepository } = require('./git.cjs');
const { PublishError, isSafePath } = require('./sync.cjs');

/** Address of the preview, shown in a frame of the application. */
const SCHEME = 'autocv-site';
const methods = { ftp: publishByFtp, git: publishByGit, folder: publishToFolder };

const types = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', xml: 'application/xml', txt: 'text/plain; charset=utf-8',
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', woff2: 'font/woff2',
};
// The preview only shows the site: it runs nothing and sends nothing.
const PREVIEW_POLICY = "default-src 'none'; img-src 'self' https:; style-src 'self' 'unsafe-inline'; font-src 'self'; form-action 'none'";

const file = (name) => path.join(app.getPath('userData'), name);
const readJson = async (name) => {
  try {
    return JSON.parse(await readFile(file(name), 'utf8'));
  } catch {
    return null;
  }
};
/** Writes beside the file, then renames: a crash never leaves half a file. */
async function writeJson(name, value) {
  await mkdir(app.getPath('userData'), { recursive: true });
  await writeFile(`${file(name)}.tmp`, JSON.stringify(value), { mode: 0o600 });
  await rename(`${file(name)}.tmp`, file(name));
}

const SECRETS = 'site-secrets.json';
/** False when the system has no protected storage: the password is then asked every time. */
const canKeepSecrets = () =>
  safeStorage.isEncryptionAvailable() &&
  !(process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text');

/** A password belongs to one account of one server, and is never sent anywhere else. */
function secretName(method, settings) {
  try {
    if (method === 'ftp') return settings.host && settings.user ? `ftp:${settings.host.trim().toLowerCase()}:${settings.user.trim()}` : null;
    if (method !== 'git') return null;
    const { host, owner } = readRepository(settings.repository);
    return `git:${host}:${owner.toLowerCase()}`;
  } catch {
    return null;
  }
}

async function readSecret(name) {
  const kept = name && canKeepSecrets() ? (await readJson(SECRETS))?.[name] : undefined;
  if (!kept) return undefined;
  try {
    return safeStorage.decryptString(Buffer.from(kept, 'base64'));
  } catch {
    return undefined;
  }
}

async function writeSecret(name, value) {
  const secrets = (await readJson(SECRETS)) ?? {};
  if (value) secrets[name] = safeStorage.encryptString(value).toString('base64');
  else delete secrets[name];
  await writeJson(SECRETS, secrets);
}

/** Only the application itself may call, never a page shown inside it. */
const handle = (channel, listener) => ipcMain.handle(channel, (event, ...values) => {
  if (event.senderFrame !== event.sender.mainFrame) throw new Error('Forbidden');
  return listener(event, ...values);
});

/** The privileges that `protocol.registerSchemesAsPrivileged` needs, before the application is ready. */
const siteScheme = { scheme: SCHEME, privileges: { standard: true, secure: true } };

/** Call once the application is ready. */
function registerPublishing() {
  let preview = new Map();
  let publishing = false;

  protocol.handle(SCHEME, (request) => {
    const name = decodeURIComponent(new URL(request.url).pathname).slice(1) || 'index.html';
    const content = preview.get(name) ?? preview.get('404.html');
    if (!content) return new Response('', { status: 404 });
    return new Response(content, {
      status: preview.has(name) ? 200 : 404,
      headers: {
        'content-type': types[preview.has(name) ? name.split('.').at(-1) : 'html'] ?? 'application/octet-stream',
        'content-security-policy': PREVIEW_POLICY, 'cache-control': 'no-store',
      },
    });
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-frame-navigate', (details) => {
      if (!details.frame?.url.startsWith(`${SCHEME}:`) || details.url.startsWith(`${SCHEME}:`)) return;
      details.preventDefault();
      if (/^(https?|mailto|tel):/i.test(details.url)) shell.openExternal(details.url);
    });
  });

  handle('site:load', () => readJson('site.json'));
  handle('site:save', (_event, value) => writeJson('site.json', value));

  handle('site:preview', (event, files) => {
    preview = new Map(files.filter(({ path: name }) => isSafePath(name)).map(({ path: name, content }) => [name, content]));
    // Reloading keeps the page being read and its position.
    for (const frame of event.sender.mainFrame.framesInSubtree) {
      if (frame.url.startsWith(`${SCHEME}:`)) frame.reload();
    }
  });

  handle('site:choose-folder', async (event) => {
    const { canceled, filePaths } = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      properties: ['openDirectory', 'createDirectory'],
    });
    return canceled ? null : filePaths[0];
  });

  handle('site:has-secret', async (_event, method, settings) => ({
    kept: Boolean(await readSecret(secretName(method, settings))), canKeep: canKeepSecrets(),
  }));
  handle('site:forget-secret', async (_event, method, settings) => {
    const name = secretName(method, settings);
    if (name) await writeSecret(name, '');
  });

  handle('site:publish', async (event, method, settings, files, { password, keep, overwrite, createRepository }) => {
    if (!Object.hasOwn(methods, method)) throw new Error('Unknown method');
    if (publishing) return { ok: false, code: 'BUSY', message: 'Une mise en ligne est déjà en cours.' };
    publishing = true;
    try {
      const name = secretName(method, settings);
      const result = await methods[method](files, settings, {
        password: password || (await readSecret(name)), overwrite, createRepository,
        onProgress: (progress) => { if (!event.sender.isDestroyed()) event.sender.send('site:progress', progress); },
      });
      // Kept only once the server has accepted it.
      if (name && password && keep && canKeepSecrets()) await writeSecret(name, password).catch(() => {});
      return { ok: true, ...result };
    } catch (error) {
      if (!(error instanceof PublishError)) console.error(error);
      return error instanceof PublishError
        ? { ok: false, code: error.code, message: error.message, details: error.details }
        : { ok: false, code: 'UNKNOWN', message: "La mise en ligne a échoué. Publiez à nouveau ; si l'erreur revient, signalez-la.", details: String(error?.message) };
    } finally {
      publishing = false;
    }
  });
}

module.exports = { registerPublishing, siteScheme };
