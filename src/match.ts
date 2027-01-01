import type { Career, Item } from './career';

const plain = (text: string) =>
  ` ${text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').replace(/\.( |$)/g, ' ').trim()} `;

/** Skills of the career that the job ad names, hidden or not. */
export function skillsInAd(career: Career, ad: string): Item[] {
  const words = plain(ad);
  return career.skills.flatMap((skill) => skill.keywords)
    .filter(({ text }) => plain(text).trim() && words.includes(plain(text)));
}
