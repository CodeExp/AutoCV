// @vitest-environment node
import { createServer } from 'node:http';
import { afterEach, expect, it } from 'vitest';
import { enablePages, ensureRepository } from './github.cjs';

const repository = { owner: 'lou', name: 'site', web: 'https://github.com/lou/site' };
let server;
let calls;
afterEach(() => server.close());

/** Answers like the GitHub API: `answers` maps "GET /path" to [status, body]. */
async function fakeGitHub(answers) {
  calls = [];
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const key = `${request.method} ${request.url}`;
    calls.push([key, body && JSON.parse(body)]);
    const [status, data] = answers[key] ?? [404, {}];
    response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return `http://127.0.0.1:${server.address().port}`;
}

it('turns GitHub Pages on for the branch of the site', async () => {
  const api = await fakeGitHub({ 'POST /repos/lou/site/pages': [201, { html_url: 'https://lou.github.io/site/' }] });
  const result = await enablePages(repository, 'gh-pages', 'cv', 'token', api);
  expect(result.url).toBe('https://lou.github.io/site/cv/');
  expect(calls.at(-1)).toEqual(['POST /repos/lou/site/pages', { build_type: 'legacy', source: { branch: 'gh-pages', path: '/' } }]);
});

it('does not replace a site that is already published another way', async () => {
  const api = await fakeGitHub({
    'GET /repos/lou/site/pages': [200, { html_url: 'https://lou.github.io/site/', build_type: 'workflow', source: { branch: 'main', path: '/' } }],
  });
  const result = await enablePages(repository, 'gh-pages', '', 'token', api);
  expect(result.url).toBeUndefined();
  expect(result.notes[0].url).toBe('https://github.com/lou/site/settings/pages');
  expect(calls).toHaveLength(1);
});

it('says what to do when the token cannot turn Pages on', async () => {
  const api = await fakeGitHub({ 'POST /repos/lou/site/pages': [403, {}] });
  expect((await enablePages(repository, 'gh-pages', '', 'token', api)).notes[0].text).toContain('gh-pages');
});

it('creates a repository only when the user agreed', async () => {
  const api = await fakeGitHub({ 'GET /user': [200, { login: 'Lou' }], 'POST /user/repos': [201, {}] });
  await expect(ensureRepository(repository, 'token', { api })).rejects.toMatchObject({ code: 'NO_REPOSITORY' });
  expect(calls).toHaveLength(1);
  await ensureRepository(repository, 'token', { api, create: true });
  expect(calls.at(-1)[0]).toBe('POST /user/repos');
});
