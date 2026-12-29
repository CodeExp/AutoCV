const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const git = require('isomorphic-git');
const http = require('isomorphic-git/http/node');
const { enablePages, ensureRepository } = require('./github.cjs');
const { PublishError, isSafePath, syncSite } = require('./sync.cjs');

/** Reads the address of a repository as people paste it. */
function readRepository(text) {
  const value = (text ?? '').trim().replace(/^git@([^:/]+):/, 'https://$1/').replace(/^ssh:\/\/git@/, 'https://');
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new PublishError('INVALID', "Indiquez l'adresse du dépôt, par exemple https://github.com/nom/mon-site.");
  }
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  const parts = url.pathname.replace(/\.git\/?$/, '').split('/').filter(Boolean);
  // A token must never travel in clear text.
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || parts.length < 2) {
    throw new PublishError('INVALID', "L'adresse du dépôt doit ressembler à https://github.com/nom/mon-site.");
  }
  const service = { 'github.com': 'github', 'gitlab.com': 'gitlab', 'codeberg.org': 'codeberg' }[url.hostname] ?? 'other';
  const web = `${url.origin}/${parts.join('/')}`;
  return { service, host: url.host, owner: parts.slice(0, -1).join('/'), name: parts.at(-1), web, url: `${web}.git` };
}

const defaultBranch = (service) => (service === 'github' ? 'gh-pages' : 'pages');

const credentials = (service, token) => {
  if (service === 'gitlab') return { username: 'oauth2', password: token };
  if (service === 'github') return { username: 'x-access-token', password: token };
  return { username: token, password: token };
};

/** Added next to the site so that GitLab puts it online by itself. */
const gitlabPipeline = (branch) => `# Written by AutoCV: puts the "public" folder online with GitLab Pages.
pages:
  stage: deploy
  script:
    - echo "Publishing the site"
  artifacts:
    paths:
      - public
  rules:
    - if: $CI_COMMIT_BRANCH == "${branch}"
`;

/** Every file of a commit, as path to { mode, oid, type }. Links and submodules are kept as they are. */
async function readFiles(repo, oid, prefix = '', files = new Map()) {
  const { tree } = await git.readTree({ ...repo, oid });
  for (const entry of tree) {
    const name = prefix + entry.path;
    if (entry.type === 'tree') await readFiles(repo, entry.oid, `${name}/`, files);
    else files.set(name, { mode: entry.mode, oid: entry.oid, type: entry.type });
  }
  return files;
}

async function writeFiles(repo, files) {
  const folders = new Map();
  const tree = [];
  for (const [name, entry] of files) {
    const [first, ...rest] = name.split('/');
    if (!rest.length) tree.push({ ...entry, path: first });
    else folders.set(first, [...(folders.get(first) ?? []), [rest.join('/'), entry]]);
  }
  for (const [name, content] of folders) {
    tree.push({ path: name, mode: '040000', type: 'tree', oid: await writeFiles(repo, content) });
  }
  return git.writeTree({ ...repo, tree });
}

function explain(error) {
  if (error instanceof PublishError) return error;
  const status = error.data?.statusCode;
  const say = (code, message) => new PublishError(code, message, error.message);
  if (status === 401 || status === 403 || error.code === 'UserCanceledError') {
    return say('AUTH', "Le jeton d'accès est refusé. Vérifiez qu'il n'a pas expiré et qu'il autorise l'écriture dans ce dépôt.");
  }
  if (status === 404) return say('NO_REPOSITORY', "Ce dépôt est introuvable, ou le jeton n'y donne pas accès.");
  if (error.code === 'PushRejectedError' || error.code === 'GitPushError') {
    return say('REJECTED', 'Le dépôt a refusé la mise à jour. Si quelqu’un vient de le modifier, publiez à nouveau. Sinon, vérifiez que la branche n’est pas protégée.');
  }
  // isomorphic-git cannot read a repository whose default branch does not exist.
  if (error.code === 'NotFoundError' && error.data?.what === 'HEAD') {
    return say('INVALID', "La branche par défaut de ce dépôt n'existe pas. Choisissez-en une dans les réglages du dépôt, puis publiez à nouveau.");
  }
  return say('NETWORK', "Le dépôt n'est pas joignable. Vérifiez votre connexion à Internet, puis publiez à nouveau.");
}

/**
 * Commits the site to a branch of a repository, on top of what is there. Nothing needs to be
 * installed on the computer, and history is never rewritten.
 */
async function publishByGit(files, settings, options) {
  const { password: token, onProgress = () => {}, overwrite, createRepository, githubApi } = options;
  const repository = readRepository(settings.repository);
  const { service } = repository;
  const branch = settings.branch?.trim() || defaultBranch(service);
  const folder = (settings.folder ?? '').trim().replace(/^\/+|\/+$/g, '');
  if (!/^[\w][\w./-]*$/.test(branch) || branch.includes('..')) throw new PublishError('INVALID', 'Ce nom de branche ne convient pas.');
  if (folder && !isSafePath(folder)) throw new PublishError('INVALID', 'Ce nom de dossier ne convient pas.');
  if (!token) throw new PublishError('AUTH', "Indiquez un jeton d'accès.");
  const prefix = [service === 'gitlab' ? 'public' : '', folder].filter(Boolean).map((part) => `${part}/`).join('');

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'autocv-site-'));
  const repo = { fs, dir, cache: {} };
  let asked = false;
  const remote = {
    ...repo, http, url: repository.url, remote: 'origin',
    onAuth: () => credentials(service, token),
    // Without this, a refused token would be tried again and again.
    onAuthFailure: () => { asked = true; return { cancel: true }; },
  };
  try {
    if (service === 'github') await ensureRepository(repository, token, { create: createRepository, api: githubApi });
    onProgress({ step: 'Lecture du dépôt' });
    const { refs } = await git.getRemoteInfo({ http, url: repository.url, onAuth: remote.onAuth, onAuthFailure: remote.onAuthFailure });
    await git.init({ ...repo, defaultBranch: branch });
    await git.addRemote({ ...repo, remote: 'origin', url: repository.url });

    const online = refs?.heads && branch.split('/').reduce((value, part) => value?.[part], refs.heads);
    let parent;
    let content = new Map();
    if (typeof online === 'string') {
      parent = (await git.fetch({ ...remote, ref: branch, singleBranch: true, depth: 1, tags: false })).fetchHead;
      content = await readFiles(repo, parent);
    }

    const write = async (name, data) => {
      content.set(name, { mode: '100644', type: 'blob', oid: await git.writeBlob({ ...repo, blob: data }) });
    };
    const result = await syncSite({
      read: async (name) => {
        const entry = content.get(prefix + name);
        return entry?.type === 'blob' ? Buffer.from((await git.readBlob({ ...repo, oid: entry.oid })).blob) : null;
      },
      exists: async (names) => names.filter((name) => content.has(prefix + name)),
      write: (name, data) => write(prefix + name, data),
      remove: async (name) => { content.delete(prefix + name); },
    }, files, { overwrite });

    // Tells GitHub to serve the files as they are.
    if (service === 'github' && !content.has('.nojekyll')) await write('.nojekyll', Buffer.alloc(0));
    if (service === 'gitlab') {
      const name = '.gitlab-ci.yml';
      const existing = content.get(name);
      const text = existing && Buffer.from((await git.readBlob({ ...repo, oid: existing.oid })).blob).toString('utf8');
      if (text && !text.startsWith('# Written by AutoCV') && !overwrite) {
        throw new PublishError('CONFLICT', 'Cette branche a déjà sa propre procédure de mise en ligne.', [name]);
      }
      if (text !== gitlabPipeline(branch)) await write(name, Buffer.from(gitlabPipeline(branch)));
    }

    const tree = await writeFiles(repo, content);
    const before = parent && (await git.readCommit({ ...repo, oid: parent })).commit.tree;
    if (tree !== before) {
      onProgress({ step: 'Envoi vers le dépôt' });
      await git.commit({
        ...repo, tree, parent: parent ? [parent] : [], ref: `refs/heads/${branch}`, message: 'Mise à jour du site avec AutoCV\n',
        // Commits are public: the user's own address stays out of them.
        author: { name: 'AutoCV', email: 'autocv@example.invalid' },
      });
      const pushed = await git.push({ ...remote, ref: branch, remoteRef: branch });
      if (!pushed.ok) throw new PublishError('REJECTED', 'Le dépôt a refusé la mise à jour.', JSON.stringify(pushed.refs));
    }
    return { ...result, ...(await describe(repository, branch, folder, token, { githubApi, onProgress })) };
  } catch (error) {
    throw asked ? explain({ code: 'UserCanceledError', message: error.message }) : explain(error);
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
}

/** The public address of the site when it is known, and what is left for the user to do. */
async function describe({ service, owner, name, web }, branch, folder, token, { githubApi, onProgress }) {
  const below = folder ? `${folder}/` : '';
  if (service === 'github') {
    onProgress({ step: 'Activation de GitHub Pages' });
    return enablePages({ owner, name, web }, branch, folder, token, githubApi);
  }
  if (service === 'gitlab') {
    return { notes: [{ text: "GitLab met le site en ligne dans quelques minutes. Son adresse s'affiche dans les réglages Pages du dépôt.", url: `${web}/pages` }] };
  }
  if (service === 'codeberg') {
    return {
      url: `https://${owner.toLowerCase()}.codeberg.page/${name === 'pages' ? '' : `${name}/`}${below}`,
      notes: [{
        text: `La première fois, ajoutez au dépôt un webhook de type « git-pages », avec le filtre de branche « ${branch} ». Codeberg publiera ensuite chaque mise à jour.`,
        url: `${web}/settings/hooks`,
      }],
    };
  }
  return { notes: [{ text: `Le site est dans la branche « ${branch} ». Reliez-la à votre hébergeur pour que chaque mise à jour soit publiée.`, url: web }] };
}

module.exports = { publishByGit, readRepository };
