import { describe, expect, it } from 'vitest';
import { examples } from '../../examples/profiles';
import type { Resume } from '../resume';
import type { Theme } from '../theme';
import { accentText, contrast, withAccent } from './accent';
import { buildSite, type SiteInput } from './build';
import { defaultSettings, readSettings } from './settings';
import { formatDate } from './text';

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const theme: Theme = {
  id: 'test', name: 'Test', version: '1', author: '', description: '', printTokens: {}, builtIn: true, cv: '', site: '/* theme */',
  fonts: '@font-face { font-family: X; src: url("fonts/x.woff2"); }',
  files: { 'fonts/x.woff2': 'data:font/woff2;base64,AAEC', 'unused.png': PIXEL },
  tokens: { accent: '#0f5c63', accentInk: '#ffffff', ink: '#111111', muted: '#555555', paper: '#ffffff', surface: '#eeeeee', line: '#cccccc', fontHeading: 'X', fontBody: 'X', radius: '0' },
};
const [, designer] = examples;
const build = (patch: Partial<SiteInput> = {}) => {
  const files = buildSite({ ...designer, theme, ...patch });
  const get = (path: string) => files.find((file) => file.path === path)?.content;
  return { files, paths: files.map((file) => file.path), html: (path: string) => String(get(path)), get };
};
const resume = (content: Partial<Resume>): Resume => ({ $schema: '', basics: {}, meta: { version: '', language: 'fr' }, ...content });

describe('the website', () => {
  it('has a page for each part of the profile and each project', () => {
    expect(build().paths).toEqual(expect.arrayContaining([
      'index.html', 'parcours.html', 'projets.html', 'projets/festival-des-marees.html', 'contact.html',
      'mentions-legales.html', '404.html', 'theme/site.css', 'theme/fonts/x.woff2', 'favicon.svg', 'robots.txt',
    ]));
  });

  it('only has links that lead to one of its files', () => {
    for (const example of examples) {
      const { files, paths } = build(example);
      for (const { path, content } of files.filter((file) => file.path.endsWith('.html'))) {
        for (const [, target] of String(content).matchAll(/(?:href|src)="([^"#]+)"/g)) {
          if (/^(https?|mailto|tel):/.test(target)) continue;
          expect(paths, `${path} -> ${target}`).toContain(new URL(target, `https://x.example/${path}`).pathname.slice(1));
        }
      }
    }
  });

  it('runs no script and asks nothing of other servers', () => {
    for (const { path, content } of build().files.filter((file) => /html|css/.test(file.path))) {
      expect(String(content).replace(/<script type="application\/ld\+json">/, ''), path).not.toMatch(/<script|@import|url\(["']?https?:/);
    }
  });

  it('shows only what there is', () => {
    const { paths, html } = build({ resume: resume({ basics: { name: 'Zoé' } }), settings: defaultSettings() });
    expect(paths.filter((path) => path.endsWith('.html'))).toEqual(['index.html', '404.html']);
    expect(html('index.html')).not.toContain('<nav');
    expect(html('index.html')).not.toContain('contact.html');
    expect(build({ resume: resume({}), settings: defaultSettings() }).paths).toContain('index.html');
  });

  it('escapes what the user types', () => {
    const attack = '</script><img src=x onerror=alert(1)>';
    const { html } = build({
      resume: resume({ basics: { name: attack, summary: `${attack} [lien](javascript:alert(1))` } }),
      settings: { ...defaultSettings(), about: attack },
    });
    expect(html('index.html')).not.toContain('<img');
    expect(html('index.html')).not.toContain('href="javascript');
  });

  it('offers the PDF only when there is one', () => {
    const pdf = new Uint8Array([1, 2]);
    expect(build().html('index.html')).not.toContain('cv.pdf');
    expect(build({ pdf }).get('cv.pdf')).toEqual(pdf);
    expect(build({ pdf, settings: { ...designer.settings, includePdf: false } }).get('cv.pdf')).toBeUndefined();
  });

  it('gives search engines a complete address only when it is known', () => {
    expect(build().paths).not.toContain('sitemap.xml');
    const settings = { ...designer.settings, baseUrl: 'lou.example.com/cv' };
    const { html } = build({ settings });
    expect(html('sitemap.xml')).toContain('<loc>https://lou.example.com/cv/projets.html</loc>');
    expect(html('sitemap.xml')).not.toContain('404');
    expect(html('404.html')).toContain('href="/cv/theme/site.css"');
    const hidden = build({ settings: { ...settings, hideFromSearch: true } });
    expect(hidden.paths).not.toContain('sitemap.xml');
    expect(hidden.html('index.html')).toContain('content="noindex"');
  });

  it('turns pictures into files and refuses anything else', () => {
    const { paths, html } = build({ settings: { ...designer.settings, photo: PIXEL } });
    expect(paths).toContain('images/portrait-1.png');
    expect(html('index.html')).toContain('src="images/portrait-1.png"');
    expect(build({ settings: { ...designer.settings, photo: 'data:image/svg+xml;base64,AAAA' } }).paths.join()).not.toContain('portrait');
  });

  it('gives different addresses to projects with the same name', () => {
    const project = (id: string) => ({ name: 'Été !', custom: { autocv: { id } } });
    const { paths } = build({ resume: resume({ projects: [project('a'), project('b')] }) });
    expect(paths).toEqual(expect.arrayContaining(['projets/ete.html', 'projets/ete-2.html']));
  });
});

it('keeps text readable on any colour', () => {
  for (const accent of ['#ffd21f', '#0f5c63', '#777777', '#ffffff', '#000000']) {
    const tokens = withAccent(theme.tokens, accent);
    expect(contrast(tokens.accent, tokens.accentInk)).toBeGreaterThan(4.5);
  }
  expect(accentText(theme.tokens)).toBe('#0f5c63');
  expect(accentText(withAccent(theme.tokens, '#ffd21f'))).toBe('#111111');
  expect(withAccent(theme.tokens, 'red;}')).toBe(theme.tokens);
});

it('writes dates for people', () => {
  expect(formatDate('2022-03', 'fr')).toBe('mars 2022');
  expect(formatDate('2022', 'fr')).toBe('2022');
  expect(formatDate(undefined, 'fr')).toBe('');
});

it('repairs stored settings', () => {
  expect(readSettings(null)).toEqual(defaultSettings());
  expect(readSettings({ about: 3, services: [null, { title: 'A' }], projects: { x: { images: [1, 'a'] } }, hidden: 'no' })).toMatchObject({
    about: '', services: [{ title: '' }, { title: 'A' }], projects: { x: { images: ['a'], body: '' } }, hidden: ['basics.phone'],
  });
});
