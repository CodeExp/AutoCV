const { mkdir, readFile, rm, stat, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { PublishError, syncSite } = require('./sync.cjs');

/** Writes the site into a folder of this computer. */
async function publishToFolder(files, { folder }, options) {
  if (!folder || !path.isAbsolute(folder)) throw new PublishError('INVALID', 'Choisissez un dossier.');
  const full = (name) => path.join(folder, ...name.split('/'));
  try {
    const result = await syncSite({
      read: (name) => readFile(full(name)).catch(() => null),
      exists: async (names) => {
        const found = await Promise.all(names.map((name) => stat(full(name)).then(() => true, () => false)));
        return names.filter((_, index) => found[index]);
      },
      write: async (name, content) => {
        await mkdir(path.dirname(full(name)), { recursive: true });
        await writeFile(full(name), content);
      },
      remove: (name) => rm(full(name), { force: true }),
    }, files, options);
    return { ...result, folder, notes: [] };
  } catch (error) {
    if (error instanceof PublishError) throw error;
    throw new PublishError('WRITE', "Impossible d'écrire dans ce dossier. Vérifiez qu'il existe et que vous pouvez le modifier.", error.message);
  }
}

module.exports = { publishToFolder };
