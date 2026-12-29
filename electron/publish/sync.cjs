const { createHash } = require('node:crypto');

/** Lists what AutoCV put online. Only these files are ever replaced or deleted without asking. */
const MANIFEST = 'autocv-site.json';

/** An error whose message is meant for the user. `code` lets the screen offer a way out. */
class PublishError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = 'PublishError';
    this.code = code;
    this.details = details;
  }
}

const isSafePath = (path) =>
  typeof path === 'string' && path.length < 300 && !/[\\:\0-\x1f]/.test(path) &&
  path.split('/').every((part) => part && part !== '.' && part !== '..' && part.toLowerCase() !== '.git');

const hash = (content) => createHash('sha256').update(content).digest('hex');

/** The manifest comes from the server: anything unexpected in it is ignored. */
function readManifest(content) {
  if (!content) return null;
  try {
    const { files } = JSON.parse(content.toString('utf8'));
    if (!files || typeof files !== 'object') return null;
    return new Map(Object.entries(files).filter(([path]) => isSafePath(path)));
  } catch {
    return null;
  }
}

const writeManifest = (entries) =>
  Buffer.from(`${JSON.stringify({ generator: 'AutoCV', files: Object.fromEntries(entries) }, null, 1)}\n`);

/**
 * Brings `target` up to date with `files`: sends what changed, then deletes what AutoCV had put
 * there and that is no longer part of the site. Files of other origins are left alone.
 *
 * `target` has read(path), exists(paths), write(path, content) and remove(path).
 */
async function syncSite(target, files, { overwrite = false, onProgress = () => {} } = {}) {
  const site = new Map();
  for (const { path, content } of files) {
    if (!isSafePath(path) || path === MANIFEST) throw new PublishError('INVALID', `Nom de fichier refusé : ${path}`);
    site.set(path, Buffer.from(content));
  }
  if (!site.has('index.html')) throw new PublishError('INVALID', "Le site n'a pas de page d'accueil.");

  const known = readManifest(await target.read(MANIFEST)) ?? new Map();
  const hashes = new Map([...site].map(([path, content]) => [path, hash(content)]));
  const uploads = [...site.keys()].filter((path) => known.get(path) !== hashes.get(path));
  const deletions = [...known.keys()].filter((path) => !site.has(path));

  if (!overwrite) {
    const foreign = await target.exists([...site.keys()].filter((path) => !known.has(path)));
    if (foreign.length) {
      throw new PublishError('CONFLICT', 'Cet emplacement contient déjà des fichiers du même nom, qui ne viennent pas de cette application.', foreign);
    }
  }
  const total = uploads.length + deletions.length;
  if (!total) return { uploaded: 0, deleted: 0 };

  // Written first, so that an interrupted transfer can be resumed: a file with no hash is ours but unfinished.
  const pending = new Map([...known, ...uploads.map((path) => [path, ''])]);
  await target.write(MANIFEST, writeManifest(pending));
  let done = 0;
  for (const path of uploads) {
    onProgress({ done, total, path });
    await target.write(path, site.get(path));
    done += 1;
  }
  for (const path of deletions) {
    onProgress({ done, total, path });
    await target.remove(path);
    done += 1;
  }
  await target.write(MANIFEST, writeManifest(hashes));
  onProgress({ done, total, path: '' });
  return { uploaded: uploads.length, deleted: deletions.length };
}

module.exports = { MANIFEST, PublishError, isSafePath, syncSite };
