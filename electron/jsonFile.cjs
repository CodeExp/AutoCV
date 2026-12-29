const fs = require('node:fs');
const path = require('node:path');

/** Replaces the file in one step, so that a crash never leaves half of the data. */
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value));
  fs.renameSync(temporary, file);
}

/**
 * Returns { value } or, when the file exists but cannot be used, { backup }: the file is then
 * kept under another name, so that saving again does not erase it.
 */
function readJson(file, isValid = () => true) {
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { value: null };
    throw error;
  }
  try {
    const value = JSON.parse(content);
    if (isValid(value)) return { value };
  } catch {
    // Handled below, like valid JSON of the wrong kind.
  }
  const backup = file.replace(/\.json$/, `-illisible-${Date.now()}.json`);
  fs.renameSync(file, backup);
  return { value: null, backup };
}

module.exports = { readJson, writeJson };
