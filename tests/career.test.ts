import { validate } from '@jsonresume/schema';
import { describe, expect, it } from 'vitest';
import { create, emptyCareer, emptyWorkspace, joinItems, readWorkspace, splitItems } from '../src/career';
import { readFirstVersion } from '../src/firstVersion';
import { draftLetter, remainingBlanks } from '../src/letter';
import { skillsInAd } from '../src/match';
import { parseDate, toResume, webUrl } from '../src/resume';
import { sampleCareer, sampleTarget } from '../src/sample';
import { selectionGroups } from '../src/SelectionEditor';

const errorsOf = (resume: object) => {
  let errors: unknown = null;
  validate(resume, (found: unknown) => { errors = found; });
  return errors;
};

describe('standard document', () => {
  it('follows the JSON Resume schema', () => {
    expect(errorsOf(toResume(sampleCareer))).toBeNull();
    expect(errorsOf(toResume(sampleCareer, sampleTarget))).toBeNull();
    expect(errorsOf(toResume(emptyCareer()))).toBeNull();
  });

  it('stays valid with half-typed entries', () => {
    const career = {
      ...emptyCareer(),
      basics: { ...emptyCareer().basics, name: 'A', url: 'pas une adresse' },
      work: [{ ...create.work(), position: 'B', startDate: 'mar', endDate: '31/02/2020' }, create.work()],
      certificates: [{ ...create.certificates(), name: 'C', date: '2020-13' }],
    };
    const resume = toResume(career);
    expect(errorsOf(resume)).toBeNull();
    expect(resume.work).toHaveLength(1);
    expect(resume.work![0]).not.toHaveProperty('startDate');
    expect(resume).not.toHaveProperty('education');
  });

  it('leaves out what a target hides, and nothing else', () => {
    const resume = toResume(sampleCareer, sampleTarget);
    const text = JSON.stringify(resume);
    expect(resume.work?.map(({ name }) => name)).toEqual(['Atelier Boréal', 'Coopérative Lumen & Fils']);
    expect(resume.skills?.map(({ keywords }) => keywords)).toEqual([
      ['React', 'TypeScript', 'CSS', 'accessibilité'], ['revue de code', 'agilité'],
    ]);
    expect(resume.basics.label).toBe('Développeuse front-end React');
    expect(resume.basics.summary).toBe(sampleCareer.basics.summary);
    for (const hidden of ['Galet', 'PostgreSQL', 'vélo', 'drivingLicence']) expect(text).not.toContain(hidden);
    expect(toResume(sampleCareer, { hidden: ['basics.email', 'basics.phone'] }).basics).not.toHaveProperty('email');
  });

  it('hides a skill category once all its skills are hidden', () => {
    const hidden = sampleCareer.skills[0].keywords.map(({ id }) => id);
    expect(toResume(sampleCareer, { hidden }).skills?.map(({ name }) => name)).toEqual(['Back-end', 'Méthodes']);
  });

  it('offers a tick box for every entry', () => {
    const ids = selectionGroups(sampleCareer).flatMap(({ lines }) => lines.map(({ id }) => id));
    expect(Object.keys(toResume(sampleCareer, { hidden: ids })).sort()).toEqual(['$schema', 'basics', 'meta']);
  });
});

it('reads the usual ways to write a date', () => {
  for (const text of ['mars 2022', 'Mars 2022', '03/2022', '3/2022', '2022-03']) expect(parseDate(text)).toBe('2022-03');
  expect(parseDate('févr. 2020')).toBe('2020-02');
  expect(parseDate('juil. 2020')).toBe('2020-07');
  expect(parseDate('1er août 2020')).toBe('2020-08-01');
  expect(parseDate('29/02/2024')).toBe('2024-02-29');
  for (const text of ['', 'été 2019', 'jui 2020', '2022-13', '30/02/2024', '20222']) expect(parseDate(text)).toBeUndefined();
});

it('only links to web addresses', () => {
  expect(webUrl('example.com/cv')).toBe('https://example.com/cv');
  expect(webUrl('javascript:alert(1)')).toBeUndefined();
  expect(webUrl('mon site')).toBeUndefined();
});

describe('lists edited as text', () => {
  const before = splitItems('a\nb\nc', '\n', []);
  const ids = (text: string) => splitItems(text, '\n', before).map((item) => before.findIndex(({ id }) => id === item.id));

  it('keeps the identity of lines, so that hidden ones stay hidden', () => {
    expect(ids('a\nb corrigé\nc')).toEqual([0, 1, 2]);
    expect(ids('a\nc')).toEqual([0, 2]);
    expect(ids('nouveau\na\nb\nc')).toEqual([-1, 0, 1, 2]);
    expect(ids('a\nb\n\nc')).toEqual([0, 1, -1, 2]);
    expect(ids('')).toEqual([]);
  });

  it('never changes the typed text nor repeats an id', () => {
    for (const text of ['a\na\nb\nc', 'c\nb\na', ' a \n\n', 'x', 'a\nb\nc\nd\ne', 'c', 'a\nc\nc']) {
      const items = splitItems(text, '\n', before);
      expect(joinItems(items, '\n')).toBe(text);
      expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
    }
  });
});

describe('stored data', () => {
  it('comes back unchanged', () => {
    const workspace = { ...emptyWorkspace(), career: sampleCareer, targets: [sampleTarget], disabledPlugins: ['built-in-x'] };
    expect(readWorkspace(JSON.parse(JSON.stringify(workspace)))).toEqual(workspace);
  });

  it('is repaired when it has another shape', () => {
    expect(readWorkspace(null)).toEqual(emptyWorkspace());
    const { career, targets } = readWorkspace({
      career: { basics: { name: 'A', phone: 3 }, work: [{ position: 'B', highlights: [{ text: 'C' }, 4] }], skills: 'x' },
      targets: [{ title: 'D', hidden: [1, 'id'] }],
    });
    expect(career.basics).toMatchObject({ name: 'A', phone: '' });
    expect(career.work[0].highlights.map(({ text }) => text)).toEqual(['C', '']);
    expect(career.skills).toEqual([]);
    expect(targets[0]).toMatchObject({ title: 'D', kind: 'ad', hidden: ['id'] });
  });

  it('converts a CV of the first version', () => {
    const career = readFirstVersion(JSON.stringify({
      identity: { name: 'A', title: 'B', linkedin: 'l.example.com' },
      experiences: [{ role: 'C', company: 'D', start: 'mars 2022', end: "aujourd'hui", details: 'e\nf' }],
      skills: [{ category: 'G', items: 'h, i' }], interests: 'j, k',
    }))!;
    expect(toResume(career)).toMatchObject({
      basics: { name: 'A', label: 'B', profiles: [{ url: 'https://l.example.com/' }] },
      work: [{ position: 'C', name: 'D', startDate: '2022-03', highlights: ['e', 'f'] }],
      skills: [{ name: 'G', keywords: ['h', 'i'] }],
    });
    expect(readFirstVersion(null)).toBeUndefined();
    expect(readFirstVersion('{')).toBeUndefined();
  });
});

it('finds the skills that a job ad names', () => {
  const names = (ad: string) => skillsInAd(sampleCareer, ad).map(({ text }) => text.trim());
  expect(names(sampleTarget.description)).toEqual(['React', 'TypeScript', 'accessibilité', 'tests automatisés']);
  expect(names('Connaissance de Node.js. Réactivité.')).toEqual(['Node.js']);
  expect(names('')).toEqual([]);
});

it('drafts a letter from what the target shows', () => {
  const letter = draftLetter(toResume(sampleCareer, sampleTarget), sampleTarget);
  expect(letter.subject).toBe('Candidature au poste de Développeuse front-end');
  expect(letter.body).toContain('chez Maison Exemple');
  expect(letter.body).toContain('Temps de chargement');
  expect(letter.body).not.toMatch(/PostgreSQL|undefined/);
  expect(remainingBlanks(letter.body)).toBe(2);
  expect(draftLetter(toResume(emptyCareer()), create.targets()).body).not.toMatch(/undefined|  /);
});
