import { describe, expect, it } from 'vitest';
import { emptyCv, newExperience, readCv } from './cv';
import { webUrl } from './CvTemplate';
import { cvFileName, renderCvBody, renderCvHtml } from './exportCv';
import { sampleCv } from './sampleCv';

describe('HTML export', () => {
  const html = renderCvHtml(sampleCv);

  it('is a complete page with its style and no external file', () => {
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<title>CV Camille Exemple</title>');
    expect(html).toContain('@media print');
    expect(html).not.toMatch(/<script|<link|<img/);
  });

  it('contains every section', () => {
    for (const text of ['Profil', 'Expérience professionnelle', 'Atelier Boréal', 'Formation', 'Compétences', 'Langues']) {
      expect(html).toContain(text);
    }
  });

  it('escapes what the user types', () => {
    const cv = { ...emptyCv(), summary: '<img src=x onerror=alert(1)>' };
    expect(renderCvBody(cv)).toContain('&lt;img');
  });

  it('leaves out empty sections and entries', () => {
    const body = renderCvBody({ ...emptyCv(), experiences: [newExperience()] });
    expect(body).not.toContain('<section');
  });
});

it('only links to web addresses', () => {
  expect(webUrl('example.com/cv')).toBe('https://example.com/cv');
  expect(webUrl('javascript:alert(1)')).toBeUndefined();
  expect(webUrl('mon site')).toBeUndefined();
});

it('builds a portable file name', () => {
  const named = (name: string) => cvFileName({ ...emptyCv(), identity: { ...emptyCv().identity, name } });
  expect(named('Éloïse d’Été / Test')).toBe('CV-Eloise-d-Ete-Test');
  expect(named('')).toBe('CV');
});

it('repairs stored data', () => {
  expect(readCv(null)).toEqual(emptyCv());
  expect(readCv(JSON.parse(JSON.stringify(sampleCv)))).toEqual(sampleCv);
  const cv = readCv({ identity: { name: 'A', phone: 3 }, experiences: [{ role: 'B' }], skills: 'x' });
  expect(cv.identity).toMatchObject({ name: 'A', phone: '' });
  expect(cv.experiences[0]).toMatchObject({ role: 'B', details: '' });
  expect(cv.skills).toEqual([]);
});
