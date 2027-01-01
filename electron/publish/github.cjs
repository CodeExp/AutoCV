const { PublishError } = require('./sync.cjs');

const API = 'https://api.github.com';

async function call(api, token, method, path, body) {
  let response;
  try {
    response = await fetch(`${api}${path}`, {
      method,
      headers: {
        accept: 'application/vnd.github+json', authorization: `Bearer ${token}`,
        'x-github-api-version': '2022-11-28', 'user-agent': 'AutoCV',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    throw new PublishError('NETWORK', "GitHub n'est pas joignable. Vérifiez votre connexion à Internet.", error.message);
  }
  if (response.status === 401) {
    throw new PublishError('AUTH', "Le jeton d'accès est refusé par GitHub. Il a peut-être expiré.");
  }
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

/** Checks that the repository is there, and creates it when the user agreed to. */
async function ensureRepository({ owner, name }, token, { create = false, api = API }) {
  const found = await call(api, token, 'GET', `/repos/${owner}/${name}`);
  if (found.status === 200) return;
  if (found.status !== 404) throw new PublishError('AUTH', "GitHub refuse l'accès à ce dépôt.", found.data.message);
  if (!create) {
    throw new PublishError('NO_REPOSITORY', `Le dépôt « ${owner}/${name} » n'existe pas, ou le jeton n'y donne pas accès.`, 'can-create');
  }
  const user = await call(api, token, 'GET', '/user');
  const own = user.data.login?.toLowerCase() === owner.toLowerCase();
  const created = await call(api, token, 'POST', own ? '/user/repos' : `/orgs/${owner}/repos`, {
    name, description: 'Mon site, créé avec AutoCV', private: false, has_issues: false, has_wiki: false,
  });
  if (created.status !== 201) {
    throw new PublishError('AUTH', "Le jeton ne permet pas de créer ce dépôt. Créez-le sur GitHub, puis publiez à nouveau.", created.data.message);
  }
}

/** Turns GitHub Pages on for the branch, or says how to do it by hand. */
async function enablePages({ owner, name, web }, branch, folder, token, api = API) {
  const path = `/repos/${owner}/${name}/pages`;
  const settings = `${web}/settings/pages`;
  const source = { branch, path: folder === 'docs' ? '/docs' : '/' };
  const below = folder && folder !== 'docs' ? `${folder}/` : '';
  const manual = (text) => ({ notes: [{ text, url: settings }] });

  try {
    let pages = await call(api, token, 'GET', path);
    const isNew = pages.status === 404;
    if (isNew) pages = await call(api, token, 'POST', path, { build_type: 'legacy', source });
    if (pages.status === 422) return manual("Le site est dans le dépôt, mais GitHub Pages n'a pas pu être activé. Un compte gratuit demande un dépôt public.");
    if (pages.status >= 300) return manual(`Le site est dans le dépôt. Il reste à activer GitHub Pages : choisissez la branche « ${branch} ».`);
    const current = pages.data.source;
    if (!isNew && (pages.data.build_type === 'workflow' || (current && (current.branch !== source.branch || current.path !== source.path)))) {
      return manual(`GitHub Pages publie déjà autre chose depuis ce dépôt. Pour afficher ce site, choisissez la branche « ${branch} ».`);
    }
    const url = pages.data.html_url ? `${pages.data.html_url.replace(/\/?$/, '/')}${below}` : undefined;
    return { url, notes: isNew ? [{ text: 'GitHub prépare le site. La première mise en ligne prend quelques minutes.' }] : [] };
  } catch (error) {
    // The site itself was sent: this must not look like a failure.
    return manual(`Le site est dans le dépôt, mais GitHub Pages n'a pas pu être vérifié (${error.message}).`);
  }
}

module.exports = { enablePages, ensureRepository };
