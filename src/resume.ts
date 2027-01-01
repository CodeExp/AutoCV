import type { Career, Item, Target } from './career';

/** What AutoCV adds to a standard entry. Other tools ignore it. */
interface Custom<T = unknown> { custom: { autocv: { id: string } & T } }

interface Period { startDate?: string; endDate?: string }

/**
 * A JSON Resume 1.11 document (https://jsonresume.org/schema), already filtered for one target.
 * This is the only shape that themes, plugins and the website receive, and it is always valid:
 * empty fields are left out, dates are "2022", "2022-03" or "2022-03-15", addresses start with https://.
 * A start date without an end date means "until today".
 */
export interface Resume {
  $schema: string;
  basics: {
    name?: string;
    label?: string;
    email?: string;
    phone?: string;
    url?: string;
    summary?: string;
    location?: { city: string };
    profiles?: { network?: string; url?: string }[];
    custom?: { autocv: { drivingLicence?: string; availability?: string } };
  };
  work?: (Custom & Period & { name?: string; position?: string; location?: string; highlights?: string[] })[];
  volunteer?: (Custom & Period & { organization?: string; position?: string; highlights?: string[] })[];
  /** `summary` has one detail per line. */
  education?: (Custom & Period & {
    institution?: string; area?: string; studyType?: string; location?: { city: string }; summary?: string;
  })[];
  /** `images[].src` is a data URL. */
  projects?: (Custom<{ images?: { src: string }[] }> & Period & {
    name?: string; summary?: string; url?: string; keywords?: string[];
  })[];
  certificates?: (Custom & { name?: string; issuer?: string; date?: string; url?: string })[];
  awards?: (Custom & { title?: string; awarder?: string; date?: string; summary?: string })[];
  publications?: (Custom & { name?: string; publisher?: string; releaseDate?: string; url?: string })[];
  skills?: (Custom & { name?: string; keywords?: string[] })[];
  languages?: (Custom & { language?: string; fluency?: string })[];
  interests?: (Custom & { name?: string })[];
  meta: { version: string; language: string };
  custom?: { autocv: { customSections: { id: string; title?: string; highlights?: string[] }[] } };
}

/** Returns a safe http(s) URL, or undefined when the text is not one. */
export function webUrl(text: string): string | undefined {
  const value = text.trim();
  if (!value || /\s/.test(value)) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.hostname.includes('.') ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const MONTHS = [
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre',
];
const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase().trim();
const isToday = (text: string) => /^(aujourd'hui|en cours|present|a ce jour|actuel(lement)?)$/.test(plain(text));

/** Reads "mars 2022", "03/2022", "15/03/2022", "2022-03" or "2022". Returns undefined for anything else. */
export function parseDate(text: string): string | undefined {
  const value = plain(text);
  const match =
    /^(?<y>[12]\d{3})(?:-(?<m>\d{2})(?:-(?<d>\d{2}))?)?$/.exec(value) ??
    /^(?:(?<d>\d{1,2})[/.-])?(?<m>\d{1,2})[/.-](?<y>[12]\d{3})$/.exec(value) ??
    /^(?:(?<d>\d{1,2})(?:er)? )?(?<name>[a-z]{3,})\.? (?<y>[12]\d{3})$/.exec(value);
  if (!match) return undefined;
  const { y, m, d, name } = match.groups!;
  // "jui" could be June or July, so an abbreviation must fit only one month.
  const months = MONTHS.flatMap((month, index) => (name && month.startsWith(name) ? [index + 1] : []));
  if (name && months.length !== 1) return undefined;
  const month = name ? months[0] : m === undefined ? undefined : Number(m);
  if (month === undefined) return y;
  if (month < 1 || month > 12) return undefined;
  const yearMonth = `${y}-${String(month).padStart(2, '0')}`;
  if (d === undefined) return yearMonth;
  const day = Number(d);
  return day >= 1 && day <= new Date(Number(y), month, 0).getDate()
    ? `${yearMonth}-${String(day).padStart(2, '0')}` : undefined;
}

/** False when the text would be left out of the CV because it cannot be read as a date. */
export const isDateUnderstood = (text: string) => !text.trim() || isToday(text) || parseDate(text) !== undefined;

const isEmpty = (value: unknown) =>
  value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

/** A copy without its empty fields, or undefined when nothing is left. */
function compact<T extends object>(value: T): T | undefined {
  const entries = Object.entries(value).filter(([, field]) => !isEmpty(field));
  return entries.length ? (Object.fromEntries(entries) as T) : undefined;
}

/** What one output shows. A target is a selection; the website has its own. */
export type Selection = Pick<Target, 'hidden'> & Partial<Pick<Target, 'label' | 'summary'>>;

/** Personal details have no id: `hidden` names them this way. */
export const PERSONAL_DETAILS = {
  'basics.email': 'E-mail',
  'basics.phone': 'Téléphone',
  'basics.city': 'Ville',
  'basics.url': 'Site web',
  'basics.drivingLicence': 'Permis',
  'basics.availability': 'Disponibilité',
};

/** The career as a standard document, limited to what `selection` shows. Without one, everything. */
export function toResume(career: Career, selection?: Selection): Resume {
  const hidden = new Set(selection?.hidden);
  const text = (value: string) => value.trim();
  const texts = (items: Item[]) =>
    items.filter(({ id }) => !hidden.has(id)).map((item) => text(item.text)).filter(Boolean);
  const period = (entry: { startDate: string; endDate: string }) => ({
    startDate: parseDate(entry.startDate), endDate: parseDate(entry.endDate),
  });
  const city = (value: string) => (text(value) ? { city: text(value) } : undefined);

  /** Leaves out hidden and empty entries, and empty fields. `extra` holds AutoCV's own fields. */
  function list<T extends { id: string }, R extends object, E extends object>(
    entries: T[], fields: (entry: T) => R, extra?: (entry: T) => E,
  ) {
    const result = entries.filter(({ id }) => !hidden.has(id)).flatMap((entry) => {
      const content = compact(fields(entry));
      return content ? [{ ...content, custom: { autocv: { id: entry.id, ...compact(extra?.(entry) ?? {}) } } }] : [];
    });
    return result.length ? result : undefined;
  }

  const basics = { ...career.basics };
  for (const id of Object.keys(PERSONAL_DETAILS)) {
    if (hidden.has(id)) basics[id.replace('basics.', '') as 'email'] = '';
  }
  const own = compact({ drivingLicence: text(basics.drivingLicence), availability: text(basics.availability) });
  const customSections = career.customSections
    .filter(({ id }) => !hidden.has(id))
    .map((item) => ({ id: item.id, title: text(item.title), highlights: texts(item.highlights) }))
    .filter((item) => item.highlights.length);

  return compact({
    $schema: 'https://raw.githubusercontent.com/jsonresume/jsonresume.org/master/packages/schema/schema.json',
    basics: compact({
      name: text(basics.name),
      label: text(selection?.label ?? '') || text(basics.label),
      email: text(basics.email),
      phone: text(basics.phone),
      url: webUrl(basics.url),
      summary: text(selection?.summary ?? '') || text(basics.summary),
      location: city(basics.city),
      profiles: basics.profiles.filter(({ id }) => !hidden.has(id))
        .flatMap((item) => compact({ network: text(item.network), url: webUrl(item.url) }) ?? []),
      custom: own && { autocv: own },
    }) ?? {},
    work: list(career.work, (item) => ({
      name: text(item.name), position: text(item.position), location: text(item.location),
      ...period(item), highlights: texts(item.highlights),
    })),
    volunteer: list(career.volunteer, (item) => ({
      organization: text(item.organization), position: text(item.position),
      ...period(item), highlights: texts(item.highlights),
    })),
    education: list(career.education, (item) => ({
      institution: text(item.institution), area: text(item.area), studyType: text(item.studyType),
      location: city(item.location), ...period(item), summary: texts(item.highlights).join('\n'),
    })),
    projects: list(career.projects, (item) => ({
      name: text(item.name), summary: text(item.summary), url: webUrl(item.url),
      ...period(item), keywords: texts(item.keywords),
    }), (item) => ({ images: item.image ? [{ src: item.image }] : [] })),
    certificates: list(career.certificates, (item) => ({
      name: text(item.name), issuer: text(item.issuer), date: parseDate(item.date), url: webUrl(item.url),
    })),
    awards: list(career.awards, (item) => ({
      title: text(item.title), awarder: text(item.awarder), date: parseDate(item.date), summary: text(item.summary),
    })),
    publications: list(career.publications, (item) => ({
      name: text(item.name), publisher: text(item.publisher),
      releaseDate: parseDate(item.releaseDate), url: webUrl(item.url),
    })),
    // A category whose skills are all hidden is hidden too.
    skills: list(
      career.skills.filter((item) => texts(item.keywords).length || !item.keywords.some((skill) => text(skill.text))),
      (item) => ({ name: text(item.name), keywords: texts(item.keywords) }),
    ),
    languages: list(career.languages, (item) => ({ language: text(item.language), fluency: text(item.fluency) })),
    interests: list(career.interests, (item) => ({ name: text(item.text) })),
    meta: { version: 'v1.11.0', language: 'fr' },
    custom: customSections.length ? { autocv: { customSections } } : undefined,
  }) as Resume;
}
