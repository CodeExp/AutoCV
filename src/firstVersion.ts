import { type Career, create, emptyCareer, newItem } from './career';

/** Converts a CV written with the first version of AutoCV, kept in localStorage. */
export function readFirstVersion(json: string | null): Career | undefined {
  let cv;
  try {
    cv = JSON.parse(json ?? 'null');
  } catch {
    return undefined;
  }
  if (!cv?.identity) return undefined;
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const split = (value: unknown, separator: string) =>
    text(value).split(separator).filter((part) => part.trim()).map((part) => newItem(part));
  const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter(Boolean) : []);
  const { identity } = cv;
  return {
    ...emptyCareer(),
    basics: {
      ...emptyCareer().basics,
      name: text(identity.name), label: text(identity.title), email: text(identity.email), phone: text(identity.phone),
      city: text(identity.location), url: text(identity.website), summary: text(cv.summary),
      profiles: text(identity.linkedin) ? [{ ...create.profiles(), network: 'LinkedIn', url: text(identity.linkedin) }] : [],
    },
    work: list(cv.experiences).map((item) => ({
      ...create.work(), position: text(item.role), name: text(item.company), location: text(item.location),
      startDate: text(item.start), endDate: text(item.end), highlights: split(item.details, '\n'),
    })),
    education: list(cv.education).map((item) => ({
      ...create.education(), studyType: text(item.degree), institution: text(item.school), location: text(item.location),
      startDate: text(item.start), endDate: text(item.end), highlights: split(item.details, '\n'),
    })),
    skills: list(cv.skills).map((item) => ({
      ...create.skills(), name: text(item.category), keywords: split(item.items, ','),
    })),
    languages: list(cv.languages).map((item) => ({
      ...create.languages(), language: text(item.name), fluency: text(item.level),
    })),
    interests: split(cv.interests, ','),
  };
}
