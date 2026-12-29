import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cvPage, fileName, letterPage, pageHtml } from '../src/document';
import packages from '../electron/packages.cjs';
import jsonFile from '../electron/jsonFile.cjs';
import { create, emptyCareer } from '../src/career';
import { toResume } from '../src/resume';
import { sampleCareer, sampleTarget } from '../src/sample';
import type { Theme } from '../src/theme';

const themesFolder = path.join(__dirname, '..', 'themes');
const builtIn = packages.list('theme', themesFolder, true) as Theme[];
const sobre = builtIn.find(({ id }) => id === 'sobre')!;

const zip = (files: Record<string, string>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])));
const themeJson = (change = {}) => JSON.stringify({ id: 'mon-theme', name: 'Mon thème', tokens: sobre.tokens, ...change });
const pluginJson = (change = {}) => JSON.stringify({ id: 'mon-plugin', name: 'Mon plugin', page: 'index.html', ...change });
const theme = (files: Record<string, string>) => packages.parse('theme', packages.readZip(zip(files)));
const plugin = (change = {}) => packages.parse('plugin', packages.readZip(zip({ 'plugin.json': pluginJson(change), 'index.html': '' })));

describe('documents', () => {
  const html = pageHtml(cvPage(toResume(sampleCareer), sobre));

  it('are complete pages with no external file', () => {
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<title>CV Camille Exemple</title>');
    expect(html).toContain('url("data:font/woff2;base64,');
    expect(html).not.toMatch(/<script|<link|<img|url\("fonts/);
  });

  it('keep each fact on its own line, with usual section titles', () => {
    for (const text of ['Profil', 'Expérience professionnelle', 'Formation', 'Compétences', 'Langues']) expect(html).toContain(`<h2>${text}</h2>`);
    expect(html).toContain("mars 2022 – aujourd&#x27;hui");
    expect(html).toContain('<strong>Anglais</strong> : courant (C1)');
  });

  it('escape what the user types', () => {
    const career = { ...emptyCareer(), basics: { ...emptyCareer().basics, summary: '<img src=x onerror=alert(1)>' } };
    expect(cvPage(toResume(career), sobre).body).toContain('&lt;img');
    expect(cvPage(toResume(emptyCareer()), sobre).body).not.toContain('<section');
  });

  it('build the letter', () => {
    const letter = { recipient: 'Maison Exemple', subject: 'Candidature', body: 'Un\nDeux\n\nTrois' };
    const { body } = letterPage(toResume(sampleCareer, sampleTarget), letter, sobre, new Date(2026, 11, 29));
    expect(body).toContain('Nantes, le 29 décembre 2026');
    expect(body).toContain('<p>Un<br/>Deux</p><p>Trois</p>');
    expect(letterPage(toResume(emptyCareer()), create.targets().letter, sobre).body).not.toContain('undefined');
  });

  it('have portable file names', () => {
    expect(fileName('CV Éloïse d’Été / Test')).toBe('CV-Eloise-d-Ete-Test');
    expect(fileName('CV', '')).toBe('CV');
  });
});

describe('themes', () => {
  it('delivered with AutoCV are all valid and hold the files they name', () => {
    expect(builtIn.map(({ id }) => id).sort()).toEqual(fs.readdirSync(themesFolder).sort());
    for (const item of builtIn) expect(pageHtml(cvPage(toResume(sampleCareer), item))).not.toMatch(/url\(\s*["']?(?!["']?data:)/);
  });

  it('are read from a ZIP, with or without a wrapping folder', () => {
    expect(theme({ 'theme.json': themeJson(), 'cv.css': 'h1 { color: red }' })).toMatchObject({ id: 'mon-theme', cv: 'h1 { color: red }', builtIn: false });
    expect(theme({ 'dossier/theme.json': themeJson(), 'dossier/cv.css': '' })).toMatchObject({ id: 'mon-theme' });
  });

  it('are refused when they could load something from outside or break the page', () => {
    for (const css of ['@import "x.css"', 'a { background: url(https://e.com/x) }', "a { background: url( '//e.com/x') }", '</style><script>']) {
      expect(() => theme({ 'theme.json': themeJson(), 'cv.css': css })).toThrow('extérieure');
    }
    expect(() => theme({ 'theme.json': themeJson({ tokens: { ...sobre.tokens, ink: 'red; } body { display: none' } }) })).toThrow('ink');
    expect(() => theme({ 'theme.json': themeJson({ tokens: {} }) })).toThrow('accent');
  });
});

describe('packages', () => {
  it('are refused with a reason', () => {
    expect(() => packages.readZip(strToU8('x'))).toThrow('ZIP');
    expect(() => packages.readZip(zip({ '../evil.js': '' }))).toThrow('interdit');
    expect(() => packages.readZip(zip({ 'a\\..\\..\\evil.js': '' }))).toThrow('interdit');
    expect(() => theme({ 'autre.txt': '' })).toThrow('theme.json');
    expect(() => theme({ 'theme.json': '{' })).toThrow('JSON');
    for (const id of ['../x', 'A', '', 3]) expect(() => theme({ 'theme.json': themeJson({ id }) })).toThrow('id');
  });

  it('announce the rights of a plugin', () => {
    expect(plugin()).toMatchObject({ permissions: [], network: [] });
    expect(plugin({ permissions: ['career:read'], network: ['https://api.example.com'] })).toMatchObject({ permissions: ['career:read'] });
    expect(() => plugin({ permissions: ['files:write'] })).toThrow('files:write');
    for (const origin of ['http://e.com', 'https://*', "https://e.com; script-src *", 'https://e.com/chemin']) {
      expect(() => plugin({ network: [origin] })).toThrow('network');
    }
    expect(() => plugin({ page: 'absent.html' })).toThrow('page');
  });
});

describe('files', () => {
  let folder: string;
  beforeEach(() => { folder = fs.mkdtempSync(path.join(os.tmpdir(), 'autocv-test-')); });
  afterEach(() => fs.rmSync(folder, { recursive: true }));

  it('of a package are replaced by an update and removed', () => {
    packages.install(folder, 'mon-theme', packages.readZip(zip({ 'theme.json': themeJson(), 'fonts/old.txt': 'x' })));
    packages.install(folder, 'mon-theme', packages.readZip(zip({ 'theme.json': themeJson({ name: 'Deux' }) })));
    fs.mkdirSync(path.join(folder, 'casse'));
    expect(packages.list('theme', folder)).toMatchObject([{ name: 'Deux' }]);
    expect(fs.existsSync(path.join(folder, 'mon-theme', 'fonts'))).toBe(false);
    packages.remove(folder, 'mon-theme');
    expect(packages.list('theme', folder)).toEqual([]);
    expect(() => packages.remove(folder, '../x')).toThrow();
  });

  it('that cannot be read are kept aside', () => {
    const file = path.join(folder, 'workspace.json');
    expect(jsonFile.readJson(file)).toEqual({ value: null });
    jsonFile.writeJson(file, { a: 1 });
    expect(jsonFile.readJson(file)).toEqual({ value: { a: 1 } });
    fs.writeFileSync(file, '{"a":');
    const { value, backup } = jsonFile.readJson(file);
    expect(value).toBeNull();
    expect(fs.readFileSync(backup!, 'utf8')).toBe('{"a":');
  });
});
