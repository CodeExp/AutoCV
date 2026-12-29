// Reads, checks and installs themes and plugins. Each package is a folder, or a ZIP of that folder.
const fs = require('node:fs');
const path = require('node:path');
const { unzipSync } = require('fflate');

const MAX_FILES = 500;
const MAX_BYTES = 30 * 1024 * 1024;

const THEME_FILE_TYPES = {
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
};
const TOKENS = [
  'accent', 'accentInk', 'ink', 'muted', 'paper', 'surface', 'line', 'fontHeading', 'fontBody', 'radius',
];
const PERMISSIONS = ['career:read', 'targets:read'];
const MANIFESTS = { theme: 'theme.json', plugin: 'plugin.json' };

/** An error whose message is shown to the user as is. */
class PackageError extends Error {}

const isSafePath = (name) =>
  !/[\\:\0]/.test(name) && !name.startsWith('/') && !name.split('/').some((part) => part === '..' || part === '.');

/** Contents of a ZIP: path to bytes, without the single folder that often wraps everything. */
function readZip(bytes) {
  let count = 0;
  let total = 0;
  let files;
  try {
    files = unzipSync(bytes, {
      filter: ({ name, originalSize }) => {
        if (name.endsWith('/') || name.startsWith('__MACOSX/') || /(^|\/)\./.test(name) && isSafePath(name)) return false;
        if (!isSafePath(name)) throw new PackageError('Ce fichier contient un chemin interdit.');
        count += 1;
        total += originalSize;
        if (count > MAX_FILES || total > MAX_BYTES) throw new PackageError('Ce fichier est trop volumineux (30 Mo au maximum).');
        return true;
      },
    });
  } catch (error) {
    if (error instanceof PackageError) throw error;
    throw new PackageError("Ce fichier n'est pas une archive ZIP lisible.");
  }
  const names = Object.keys(files);
  const root = names[0]?.includes('/') ? names[0].slice(0, names[0].indexOf('/') + 1) : '';
  if (!root || !names.every((name) => name.startsWith(root))) return files;
  return Object.fromEntries(names.map((name) => [name.slice(root.length), files[name]]));
}

/** Contents of a folder, in the same shape as readZip. */
function readFolder(folder) {
  const files = {};
  for (const entry of fs.readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    const file = path.join(entry.parentPath, entry.name);
    files[path.relative(folder, file).split(path.sep).join('/')] = fs.readFileSync(file);
  }
  return files;
}

const text = (files, name) => (files[name] ? Buffer.from(files[name]).toString('utf8').replace(/^\uFEFF/, '') : '');

function readManifest(files, kind) {
  const name = MANIFESTS[kind];
  if (!files[name]) throw new PackageError(`Il manque le fichier ${name}.`);
  let manifest;
  try {
    manifest = JSON.parse(text(files, name));
  } catch {
    throw new PackageError(`Le fichier ${name} n'est pas un JSON valide.`);
  }
  if (!manifest || typeof manifest !== 'object') throw new PackageError(`Le fichier ${name} n'est pas un JSON valide.`);
  if (typeof manifest.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(manifest.id)) {
    throw new PackageError(`Dans ${name}, « id » doit être en minuscules, chiffres et tirets.`);
  }
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) throw new PackageError(`Dans ${name}, « name » est vide.`);
  const field = (key) => (typeof manifest[key] === 'string' ? manifest[key].trim().slice(0, 500) : '');
  return {
    manifest,
    info: {
      id: manifest.id, name: field('name').slice(0, 60), version: field('version'),
      author: field('author'), description: field('description'),
    },
  };
}

function readTokens(value, required) {
  const tokens = {};
  for (const name of TOKENS) {
    const token = value?.[name];
    if (token === undefined && !required) continue;
    if (typeof token !== 'string' || !token.trim() || token.length > 200 || /[;{}<>\\]|url\(|\/\*/i.test(token)) {
      throw new PackageError(`Dans theme.json, la valeur « ${name} » est absente ou invalide.`);
    }
    tokens[name] = token.trim();
  }
  return tokens;
}

/** A theme only brings its own files: nothing is fetched when a CV or a site is opened. */
function readCss(files, name) {
  const css = text(files, name);
  if (/@import|<\//i.test(css) || /url\(\s*["']?\s*([a-z][a-z0-9+.-]*:)?\/\//i.test(css)) {
    throw new PackageError(`Le fichier ${name} fait appel à une ressource extérieure, ce qui n'est pas permis.`);
  }
  return css;
}

function parseTheme(files, builtIn = false) {
  const { manifest, info } = readManifest(files, 'theme');
  const assets = {};
  for (const [name, bytes] of Object.entries(files)) {
    const type = THEME_FILE_TYPES[path.posix.extname(name).toLowerCase()];
    if (type) assets[name] = `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
  }
  return {
    ...info,
    tokens: readTokens(manifest.tokens, true),
    printTokens: readTokens(manifest.printTokens, false),
    fonts: readCss(files, 'fonts.css'),
    cv: readCss(files, 'cv.css'),
    site: readCss(files, 'site.css'),
    files: assets,
    builtIn,
  };
}

function parsePlugin(files) {
  const { manifest, info } = readManifest(files, 'plugin');
  const { page, permissions = [], network = [] } = manifest;
  if (typeof page !== 'string' || !page.endsWith('.html') || !files[page]) {
    throw new PackageError('Dans plugin.json, « page » doit nommer un fichier HTML du plugin.');
  }
  const unknown = Array.isArray(permissions) && permissions.find((name) => !PERMISSIONS.includes(name));
  if (!Array.isArray(permissions) || unknown) {
    throw new PackageError(`Dans plugin.json, l'autorisation « ${unknown || permissions} » n'existe pas.`);
  }
  if (!Array.isArray(network) || !network.every((origin) => /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/.test(origin))) {
    throw new PackageError('Dans plugin.json, « network » doit lister des adresses comme https://api.exemple.fr.');
  }
  return { ...info, page, permissions, network };
}

const parse = (kind, files, builtIn) => (kind === 'theme' ? parseTheme(files, builtIn) : parsePlugin(files));

/** Every readable package of a folder. A broken one is skipped, so it cannot block the application. */
function list(kind, folder, builtIn = false) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).flatMap((entry) => {
    try {
      const item = parse(kind, readFolder(path.join(folder, entry.name)), builtIn);
      return item.id === entry.name ? [item] : [];
    } catch (error) {
      console.error(`${kind} ${entry.name}: ${error.message}`);
      return [];
    }
  });
}

/** Writes checked files in `folder`/id, replacing an earlier version only once everything is written. */
function install(folder, id, files) {
  fs.mkdirSync(folder, { recursive: true });
  const staging = fs.mkdtempSync(path.join(folder, '.install-'));
  try {
    for (const [name, bytes] of Object.entries(files)) {
      const file = path.join(staging, ...name.split('/'));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, bytes);
    }
    remove(folder, id);
    fs.renameSync(staging, path.join(folder, id));
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

function remove(folder, id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid package id');
  fs.rmSync(path.join(folder, id), { recursive: true, force: true });
}

module.exports = { PackageError, readZip, readFolder, parse, list, install, remove };
