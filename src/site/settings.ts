export interface Service { id: string; title: string; description: string }

/** What a project's own page adds to the career entry. */
export interface ProjectDetails {
  /** Kind of project, used by the filter of the portfolio. */
  type: string;
  client: string;
  /** Longer text, in Markdown. */
  body: string;
  featured: boolean;
  /** Pictures shown after the one of the career, as data URLs. */
  images: string[];
}

/** What the user chooses for the site, on top of the career itself. */
export interface SiteSettings {
  audience: 'recruiter' | 'client';
  themeId: string;
  /** Empty to keep the theme's own colour. */
  accent: string;
  /** Portrait, as a data URL. */
  photo: string;
  /** Sentence shown under the name. */
  tagline: string;
  /** Longer presentation, in Markdown. */
  about: string;
  services: Service[];
  /** Keyed by the id of the project in the career. */
  projects: Record<string, ProjectDetails>;
  /** Parts of the career left out of the site: ids of entries, or keys such as "basics.phone". */
  hidden: string[];
  showCareer: boolean;
  showPortfolio: boolean;
  includePdf: boolean;
  /** Address of a form service that receives messages, such as Formspree. */
  formUrl: string;
  /** Public address of the site. Fills the sitemap and sharing previews. */
  baseUrl: string;
  hideFromSearch: boolean;
  /** Legal notice, in Markdown. Its page exists only when there is a text. */
  legal: string;
}

export const newProjectDetails = (): ProjectDetails => ({ type: '', client: '', body: '', featured: false, images: [] });

export const defaultSettings = (): SiteSettings => ({
  audience: 'recruiter',
  themeId: 'quai',
  accent: '',
  photo: '',
  tagline: '',
  about: '',
  services: [],
  projects: {},
  // A phone number on a public page attracts cold calls: publishing it is a choice.
  hidden: ['basics.phone'],
  showCareer: true,
  showPortfolio: true,
  includePdf: true,
  formUrl: '',
  baseUrl: '',
  hideFromSearch: false,
  legal: '',
});

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (value && typeof value === 'object' ? (value as Fields) : {});
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []);

/** Copies the simple fields of `value` that have the expected type over `base`. */
function readFields<T extends object>(base: T, value: unknown): T {
  const source = fields(value);
  const result = { ...base } as Fields;
  for (const [key, initial] of Object.entries(base)) {
    if (typeof initial !== 'object' && typeof source[key] === typeof initial) result[key] = source[key];
  }
  return result as T;
}

/** Turns stored data of any shape into valid settings. */
export function readSettings(value: unknown): SiteSettings {
  const source = fields(value);
  const result = readFields(defaultSettings(), source);
  if (result.audience !== 'client') result.audience = 'recruiter';
  if (Array.isArray(source.hidden)) result.hidden = strings(source.hidden);
  if (Array.isArray(source.services)) {
    result.services = source.services.map((item, index) =>
      readFields({ id: `service-${index}`, title: '', description: '' }, item));
  }
  result.projects = Object.fromEntries(Object.entries(fields(source.projects)).map(([id, item]) =>
    [id, { ...readFields(newProjectDetails(), item), images: strings(fields(item).images) }]));
  return result;
}
