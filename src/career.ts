/**
 * What AutoCV stores: one career, and one target per job ad or type of search.
 * Field names follow JSON Resume (https://jsonresume.org/schema). Every line that a target
 * can hide has its own id. Themes, plugins and the website never read this model: they get
 * the standard document built by `toResume` (resume.ts).
 */
export interface Item {
  id: string;
  text: string;
}

export interface Profile { id: string; network: string; url: string }

export interface Basics {
  name: string;
  label: string;
  email: string;
  phone: string;
  city: string;
  url: string;
  summary: string;
  drivingLicence: string;
  availability: string;
  profiles: Profile[];
}

/** Dates are kept as typed ("mars 2022"); an empty end date means "today". */
export interface Work {
  id: string;
  position: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: Item[];
}

export interface Volunteer {
  id: string;
  position: string;
  organization: string;
  startDate: string;
  endDate: string;
  highlights: Item[];
}

export interface Education {
  id: string;
  studyType: string;
  area: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: Item[];
}

export interface Project {
  id: string;
  name: string;
  summary: string;
  url: string;
  /** Data URL, or empty. */
  image: string;
  startDate: string;
  endDate: string;
  keywords: Item[];
}

export interface Certificate { id: string; name: string; issuer: string; date: string; url: string }
export interface Award { id: string; title: string; awarder: string; date: string; summary: string }
export interface Publication { id: string; name: string; publisher: string; releaseDate: string; url: string }
/** A section with a title chosen by the user. */
export interface CustomSection { id: string; title: string; highlights: Item[] }
export interface Skill { id: string; name: string; keywords: Item[] }
export interface Language { id: string; language: string; fluency: string }

export interface Career {
  basics: Basics;
  work: Work[];
  education: Education[];
  skills: Skill[];
  projects: Project[];
  certificates: Certificate[];
  volunteer: Volunteer[];
  awards: Award[];
  publications: Publication[];
  languages: Language[];
  interests: Item[];
  customSections: CustomSection[];
}

export interface Letter { recipient: string; subject: string; body: string }

export interface Target {
  id: string;
  /** "ad" answers one job ad; "search" is a type of job looked for. */
  kind: 'ad' | 'search';
  title: string;
  company: string;
  url: string;
  /** Text of the job ad, or keywords of the search. */
  description: string;
  /** Replace the career's title and summary when filled. */
  label: string;
  summary: string;
  /** Ids of the career entries, highlights and keywords left out, and PERSONAL_DETAILS keys. New ones are shown. */
  hidden: string[];
  /** Theme id, or empty for the default theme. */
  theme: string;
  letter: Letter;
}

export interface Workspace {
  formatVersion: 1;
  career: Career;
  targets: Target[];
  /** Default theme id. */
  theme: string;
  /** Data keys of the plugins turned off (see plugins/host.ts). */
  disabledPlugins: string[];
}

export const DEFAULT_THEME = 'sobre';

export const newId = () => crypto.randomUUID();
export const newItem = (text = ''): Item => ({ id: newId(), text });

export const create = {
  profiles: (): Profile => ({ id: newId(), network: '', url: '' }),
  work: (): Work => ({ id: newId(), position: '', name: '', location: '', startDate: '', endDate: '', highlights: [] }),
  education: (): Education => ({
    id: newId(), studyType: '', area: '', institution: '', location: '', startDate: '', endDate: '', highlights: [],
  }),
  skills: (): Skill => ({ id: newId(), name: '', keywords: [] }),
  projects: (): Project => ({
    id: newId(), name: '', summary: '', url: '', image: '', startDate: '', endDate: '', keywords: [],
  }),
  certificates: (): Certificate => ({ id: newId(), name: '', issuer: '', date: '', url: '' }),
  volunteer: (): Volunteer => ({
    id: newId(), position: '', organization: '', startDate: '', endDate: '', highlights: [],
  }),
  awards: (): Award => ({ id: newId(), title: '', awarder: '', date: '', summary: '' }),
  publications: (): Publication => ({ id: newId(), name: '', publisher: '', releaseDate: '', url: '' }),
  customSections: (): CustomSection => ({ id: newId(), title: '', highlights: [] }),
  languages: (): Language => ({ id: newId(), language: '', fluency: '' }),
  interests: (): Item => newItem(),
  targets: (): Target => ({
    id: newId(), kind: 'ad', title: '', company: '', url: '', description: '', label: '', summary: '',
    hidden: [], theme: '', letter: { recipient: '', subject: '', body: '' },
  }),
};

export const emptyCareer = (): Career => ({
  basics: { name: '', label: '', email: '', phone: '', city: '', url: '', summary: '', drivingLicence: '', availability: '', profiles: [] },
  work: [], education: [], skills: [], projects: [], certificates: [], volunteer: [], awards: [], publications: [],
  languages: [], interests: [], customSections: [],
});

export const emptyWorkspace = (): Workspace => ({
  formatVersion: 1, career: emptyCareer(), targets: [], theme: DEFAULT_THEME, disabledPlugins: [],
});

/** Name of a target in lists and file names. */
export const targetName = (target: Target) =>
  [target.title, target.company].map((part) => part.trim()).filter(Boolean).join(' – ') || 'Sans titre';

/**
 * Splits edited text into items while keeping the ids of the lines that did not move,
 * so that correcting a line does not show it again in the targets that hide it.
 */
export function splitItems(text: string, separator: string, previous: Item[]): Item[] {
  if (!text) return [];
  const parts = text.split(separator);
  let start = 0;
  while (start < parts.length && start < previous.length && parts[start] === previous[start].text) start++;
  let end = 0;
  while (
    end < parts.length - start && end < previous.length - start &&
    parts[parts.length - 1 - end] === previous[previous.length - 1 - end].text
  ) end++;
  return parts.map((part, index) => {
    if (index < start) return previous[index];
    if (index >= parts.length - end) return previous[previous.length - (parts.length - index)];
    // Edited zone: the lines are paired in order, extra ones are new.
    return index < previous.length - end ? { ...previous[index], text: part } : newItem(part);
  });
}
export const joinItems = (items: Item[], separator: string) => items.map(({ text }) => text).join(separator);

type Source = Record<string, unknown>;
const asSource = (value: unknown): Source =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Source) : {};

const readItems = (value: unknown): Item[] =>
  Array.isArray(value) ? value.map((item) => read(newItem(), item)) : [];

/** Copies the known text fields and item lists of `value` over `base`, ignoring anything else. */
function read<T extends object>(base: T, value: unknown): T {
  const source = asSource(value);
  const result = { ...base } as Source;
  for (const [key, initial] of Object.entries(base)) {
    if (typeof initial === 'string' && typeof source[key] === 'string') result[key] = source[key];
    else if ((key === 'highlights' || key === 'keywords') && Array.isArray(initial)) result[key] = readItems(source[key]);
  }
  return result as T;
}

const readList = <T extends { id: string }>(value: unknown, base: () => T): T[] =>
  Array.isArray(value) ? value.map((item) => read(base(), item)) : [];

const readTexts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((text) => typeof text === 'string') : [];

function readTarget(value: unknown): Target {
  const source = asSource(value);
  const target = read(create.targets(), value);
  return {
    ...target,
    kind: source.kind === 'search' ? 'search' : 'ad',
    hidden: readTexts(source.hidden),
    letter: read(target.letter, source.letter),
  };
}

/** Turns stored data of any shape into a valid workspace. */
export function readWorkspace(value: unknown): Workspace {
  const source = asSource(value);
  const career = asSource(source.career);
  const basics = asSource(career.basics);
  return {
    formatVersion: 1,
    career: {
      basics: { ...read(emptyCareer().basics, basics), profiles: readList(basics.profiles, create.profiles) },
      work: readList(career.work, create.work),
      education: readList(career.education, create.education),
      skills: readList(career.skills, create.skills),
      projects: readList(career.projects, create.projects),
      certificates: readList(career.certificates, create.certificates),
      volunteer: readList(career.volunteer, create.volunteer),
      awards: readList(career.awards, create.awards),
      publications: readList(career.publications, create.publications),
      languages: readList(career.languages, create.languages),
      interests: readItems(career.interests),
      customSections: readList(career.customSections, create.customSections),
    },
    targets: Array.isArray(source.targets) ? source.targets.map(readTarget) : [],
    theme: typeof source.theme === 'string' && source.theme ? source.theme : DEFAULT_THEME,
    disabledPlugins: readTexts(source.disabledPlugins),
  };
}
