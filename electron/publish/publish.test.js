// @vitest-environment node
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { publishToFolder } from './folder.cjs';
import { publishByGit, readRepository } from './git.cjs';
import { MANIFEST, isSafePath, syncSite } from './sync.cjs';

const site = (extra = {}) => Object.entries({ 'index.html': 'home', 'theme/site.css': 'css', ...extra })
  .map(([name, content]) => ({ path: name, content }));
const root = mkdtempSync(path.join(tmpdir(), 'autocv-test-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
let folder;
let count = 0;
beforeEach(() => { mkdirSync(folder = path.join(root, `case-${count += 1}`)); });
const read = (name) => readFileSync(path.join(folder, name), 'utf8');

describe('sending the site to a folder', () => {
  it('sends only what changed and deletes only its own files', async () => {
    expect(await publishToFolder(site({ 'old.html': 'old' }), { folder }, {})).toMatchObject({ uploaded: 3, deleted: 0 });
    writeFileSync(path.join(folder, 'mine.txt'), 'mine');
    expect(await publishToFolder(site({ 'index.html': 'new' }), { folder }, {})).toMatchObject({ uploaded: 1, deleted: 1 });
    expect(read('index.html')).toBe('new');
    expect(readdirSync(folder).sort()).toEqual([MANIFEST, 'index.html', 'mine.txt', 'theme'].sort());
    expect(await publishToFolder(site({ 'index.html': 'new' }), { folder }, {})).toMatchObject({ uploaded: 0, deleted: 0 });
  });

  it('asks before replacing files it did not write', async () => {
    writeFileSync(path.join(folder, 'index.html'), 'someone else');
    await expect(publishToFolder(site(), { folder }, {})).rejects.toMatchObject({ code: 'CONFLICT', details: ['index.html'] });
    expect(read('index.html')).toBe('someone else');
    await publishToFolder(site(), { folder }, { overwrite: true });
    expect(read('index.html')).toBe('home');
  });
});

it('resumes an interrupted transfer without asking', async () => {
  const stored = new Map();
  let failing = true;
  const target = {
    read: async (name) => stored.get(name) ?? null,
    exists: async (names) => names.filter((name) => stored.has(name)),
    write: async (name, content) => {
      if (failing && name === 'theme/site.css') throw new Error('cut');
      stored.set(name, content);
    },
    remove: async (name) => { stored.delete(name); },
  };
  await expect(syncSite(target, site())).rejects.toThrow('cut');
  failing = false;
  expect(await syncSite(target, site())).toEqual({ uploaded: 2, deleted: 0 });
});

it('never follows a tampered manifest out of the site', async () => {
  const removed = [];
  const target = {
    read: async () => Buffer.from(JSON.stringify({ files: { '../secret': 'x', '/etc/passwd': 'x', '.git/config': 'x', 'old.html': 'x' } })),
    exists: async () => [],
    write: async () => {},
    remove: async (name) => { removed.push(name); },
  };
  await syncSite(target, site());
  expect(removed).toEqual(['old.html']);
  expect(['a/../b', 'a//b', 'C:/x', 'a\\b', ''].some(isSafePath)).toBe(false);
});

it('reads the address of a repository as people paste it', () => {
  expect(readRepository('git@github.com:lou/site.git')).toMatchObject({ service: 'github', owner: 'lou', name: 'site', url: 'https://github.com/lou/site.git' });
  expect(readRepository(' https://gitlab.com/group/sub/site/ ')).toMatchObject({ service: 'gitlab', owner: 'group/sub', name: 'site' });
  for (const text of ['', 'site', 'http://github.com/lou/site', 'https://token@github.com/lou/site', 'https://github.com/lou']) {
    expect(() => readRepository(text)).toThrow();
  }
});

/** A real git server, with the program that ships with git. */
describe('sending the site to a repository', () => {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const bare = path.join(root, 'server', 'lou', 'site.git');
  const show = (name, branch = 'pages') => git('-C', bare, 'show', `${branch}:${name}`);
  let server;
  let address;

  beforeAll(async () => {
    const backend = path.join(git('--exec-path'), 'git-http-backend');
    server = createServer((request, response) => {
      const [name, query = ''] = request.url.split('?');
      if (request.headers.authorization !== `Basic ${Buffer.from('good:good').toString('base64')}`) {
        response.writeHead(401, { 'www-authenticate': 'Basic' }).end();
        return;
      }
      const child = spawn(backend, { env: {
        ...process.env, GIT_PROJECT_ROOT: path.join(root, 'server'), GIT_HTTP_EXPORT_ALL: '1', REMOTE_USER: 'good',
        PATH_INFO: name, QUERY_STRING: query, REQUEST_METHOD: request.method,
        CONTENT_TYPE: request.headers['content-type'] ?? '', GIT_PROTOCOL: request.headers['git-protocol'] ?? '',
      } });
      request.pipe(child.stdin);
      const chunks = [];
      child.stdout.on('data', (chunk) => chunks.push(chunk));
      child.on('close', () => {
        const output = Buffer.concat(chunks);
        const end = output.indexOf('\r\n\r\n');
        const headers = Object.fromEntries(output.subarray(0, end).toString().split('\r\n').map((line) => line.split(/:\s*/, 2)));
        response.writeHead(parseInt(headers.Status ?? '200', 10), headers).end(output.subarray(end + 4));
      });
    });
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    address = `http://127.0.0.1:${server.address().port}/lou/site`;
  });
  afterAll(() => server?.close());
  beforeEach(() => {
    rmSync(bare, { recursive: true, force: true });
    git('init', '-q', '--bare', '--initial-branch=pages', bare);
  });
  const publish = (files, settings = {}, options = {}) =>
    publishByGit(files, { repository: address, ...settings }, { password: 'good', ...options });

  it('starts a branch in an empty repository, then adds to its history', async () => {
    expect(await publish(site({ 'old.html': 'old' }))).toMatchObject({ uploaded: 3 });
    await publish(site({ 'index.html': 'new' }));
    await publish(site({ 'index.html': 'new' }));
    expect(show('index.html')).toBe('new');
    expect(show('theme/site.css')).toBe('css');
    expect(git('-C', bare, 'ls-tree', '--name-only', 'pages')).not.toContain('old.html');
    expect(git('-C', bare, 'rev-list', '--count', 'pages')).toBe('2');
    git('-C', bare, 'fsck', '--strict');
  });

  it('keeps the other files and branches of the repository', async () => {
    const clone = path.join(root, `clone-${count}`);
    git('clone', '-q', bare, clone);
    mkdirSync(path.join(clone, 'src'));
    writeFileSync(path.join(clone, 'src', 'code.js'), 'code');
    writeFileSync(path.join(clone, 'index.html'), 'theirs');
    git('-C', clone, 'add', '.');
    git('-C', clone, '-c', 'user.name=T', '-c', 'user.email=t@example.com', 'commit', '-qm', 'Start');
    git('-C', clone, 'push', '-q', 'origin', 'HEAD:pages', 'HEAD:other');
    await expect(publish(site())).rejects.toMatchObject({ code: 'CONFLICT' });
    await publish(site(), { folder: 'cv' });
    expect(show('index.html')).toBe('theirs');
    expect(show('cv/index.html')).toBe('home');
    expect(show('src/code.js')).toBe('code');
    expect(git('-C', bare, 'rev-list', '--count', 'other')).toBe('1');
  });

  it('explains a refused token and an unknown repository', async () => {
    await expect(publish(site(), {}, { password: 'bad' })).rejects.toMatchObject({ code: 'AUTH' });
    await expect(publish(site(), { repository: address.replace('site', 'nothing') })).rejects.toMatchObject({ code: 'NO_REPOSITORY' });
  });

  it('leaves nothing in the temporary folder', async () => {
    const left = () => readdirSync(tmpdir()).filter((name) => name.startsWith('autocv-site-'));
    const before = left();
    await publish(site());
    expect(left()).toEqual(before);
    expect(existsSync(bare)).toBe(true);
  });
});
