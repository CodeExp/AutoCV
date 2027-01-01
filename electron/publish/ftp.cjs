const path = require('node:path').posix;
const { Readable, Writable } = require('node:stream');
const { Client, FTPError } = require('basic-ftp');
const { PublishError, syncSite } = require('./sync.cjs');

function explain(error, secure) {
  if (error instanceof PublishError) return error;
  const code = String(error.code ?? '');
  const say = (kind, message) => new PublishError(kind, message, error.message);
  if (code === '530') return say('AUTH', "L'identifiant ou le mot de passe est refusé.");
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return say('NETWORK', "Ce serveur est introuvable. Vérifiez son adresse et votre connexion à Internet.");
  if (code === 'ECONNREFUSED') return say('NETWORK', 'Le serveur refuse la connexion. Vérifiez son adresse et son port.');
  if (/CERT|SELF_SIGNED|UNABLE_TO/.test(code)) {
    return say('CERTIFICATE', "Le certificat du serveur ne correspond pas à son adresse. Utilisez l'adresse FTP exacte donnée par votre hébergeur.");
  }
  if (secure !== 'none' && ['500', '502', '504', '534'].includes(code)) {
    return say('NO_TLS', "Ce serveur n'accepte pas de connexion chiffrée. Demandez à votre hébergeur s'il propose le FTPS.");
  }
  if (code === '550' || code === '553') return say('WRITE', "Le serveur refuse l'accès à ce dossier. Vérifiez son nom et vos droits.");
  if (code === '552' || code === '452') return say('FULL', "Il n'y a plus de place sur l'hébergement.");
  return say('NETWORK', 'La connexion a été interrompue. Publiez à nouveau pour reprendre là où elle s’est arrêtée.');
}

/** Sends the site to a web host by FTP. `secure` is "explicit" (usual FTPS), "implicit" or "none". */
async function publishByFtp(files, { host, port, user, folder, secure = 'explicit' }, options) {
  const { password } = options;
  if (!host?.trim() || !user?.trim()) throw new PublishError('INVALID', "Indiquez l'adresse du serveur et votre identifiant.");
  const client = new Client(30_000);
  try {
    await client.access({
      host: host.trim().replace(/^ftps?:\/\//i, '').replace(/\/.*$/, ''),
      port: Number(port) || (secure === 'implicit' ? 990 : 21),
      user: user.trim(),
      password,
      secure: secure === 'implicit' ? 'implicit' : secure !== 'none',
    });
    if (folder?.trim()) await client.ensureDir(folder.trim());
    const root = await client.pwd();
    const full = (name) => path.join(root, name);

    const listings = new Map();
    /** Names of the files in a remote folder, or none when it does not exist. */
    const list = (directory) => {
      if (!listings.has(directory)) {
        listings.set(directory, client.list(directory).then(
          (items) => new Set(items.map((item) => item.name)),
          (error) => {
            if (error instanceof FTPError) return new Set();
            throw error;
          },
        ));
      }
      return listings.get(directory);
    };
    const exists = async (name) => (await list(path.dirname(full(name)))).has(path.basename(name));
    const ready = new Set([root]);

    const result = await syncSite({
      read: async (name) => {
        if (!(await exists(name))) return null;
        const chunks = [];
        await client.downloadTo(new Writable({
          write(chunk, _encoding, callback) { chunks.push(chunk); callback(); },
        }), full(name));
        return Buffer.concat(chunks);
      },
      exists: async (names) => {
        const found = [];
        for (const name of names) if (await exists(name)) found.push(name);
        return found;
      },
      write: async (name, content) => {
        const directory = path.dirname(full(name));
        if (!ready.has(directory)) {
          await client.ensureDir(directory);
          await client.cd(root);
          ready.add(directory);
        }
        await client.uploadFrom(Readable.from([content]), full(name));
      },
      remove: async (name) => {
        // Already gone is fine.
        if (await exists(name)) await client.remove(full(name));
      },
    }, files, options);
    return { ...result, notes: [] };
  } catch (error) {
    throw explain(error, secure);
  } finally {
    client.close();
  }
}

module.exports = { publishByFtp };
