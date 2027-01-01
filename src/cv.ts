export interface Identity {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  /** One line per achievement. */
  details: string;
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  location: string;
  start: string;
  end: string;
  details: string;
}

export interface Skill {
  id: string;
  category: string;
  items: string;
}

export interface Language {
  id: string;
  name: string;
  level: string;
}

export interface Cv {
  identity: Identity;
  summary: string;
  experiences: Experience[];
  education: Education[];
  skills: Skill[];
  languages: Language[];
  interests: string;
}

// crypto.randomUUID is unavailable on plain-HTTP hosts.
export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const newExperience = (): Experience => ({
  id: newId(), role: '', company: '', location: '', start: '', end: '', details: '',
});
export const newEducation = (): Education => ({
  id: newId(), degree: '', school: '', location: '', start: '', end: '', details: '',
});
export const newSkill = (): Skill => ({ id: newId(), category: '', items: '' });
export const newLanguage = (): Language => ({ id: newId(), name: '', level: '' });

export const emptyCv = (): Cv => ({
  identity: {
    name: '', title: '', email: '', phone: '', location: '', website: '', linkedin: '',
  },
  summary: '',
  experiences: [],
  education: [],
  skills: [],
  languages: [],
  interests: '',
});

/** Copies the known text fields of `value` over `base`, ignoring anything else. */
function readFields<T extends object>(base: T, value: unknown): T {
  const source = (value ?? {}) as Record<string, unknown>;
  const result = { ...base } as Record<string, unknown>;
  for (const key of Object.keys(base)) {
    if (typeof source[key] === 'string') result[key] = source[key];
  }
  return result as T;
}

const readList = <T extends object>(value: unknown, create: () => T): T[] =>
  Array.isArray(value) ? value.map((item) => readFields(create(), item)) : [];

/** Turns stored data of any shape into a valid CV. */
export function readCv(value: unknown): Cv {
  const source = (value ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof source[key] === 'string' ? source[key] : '');
  return {
    identity: readFields(emptyCv().identity, source.identity),
    summary: text('summary'),
    experiences: readList(source.experiences, newExperience),
    education: readList(source.education, newEducation),
    skills: readList(source.skills, newSkill),
    languages: readList(source.languages, newLanguage),
    interests: text('interests'),
  };
}
