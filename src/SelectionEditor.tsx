import type { Career, Item } from './career';
import { PERSONAL_DETAILS } from './resume';

interface Line { id: string; label: string; items?: Item[] }

const label = (...parts: string[]) => parts.map((part) => part.trim()).filter(Boolean).join(', ');

/** The career as a tree of lines that can be shown or hidden. */
export function selectionGroups(career: Career): { title: string; lines: Line[] }[] {
  const { basics } = career;
  return [
    {
      title: 'Coordonnées',
      lines: [
        ...Object.entries(PERSONAL_DETAILS)
          .map(([id, name]) => ({ id, name, value: basics[id.replace('basics.', '') as 'email'] }))
          .filter(({ value }) => value.trim())
          .map(({ id, name, value }) => ({ id, label: `${name} : ${value}` })),
        ...basics.profiles.map((item) => ({ id: item.id, label: label(item.network || item.url) })),
      ],
    },
    { title: 'Expérience professionnelle', lines: career.work.map((item) => ({ id: item.id, label: label(item.position, item.name), items: item.highlights })) },
    { title: 'Formation', lines: career.education.map((item) => ({ id: item.id, label: label(item.studyType, item.area, item.institution), items: item.highlights })) },
    { title: 'Compétences', lines: career.skills.map((item) => ({ id: item.id, label: label(item.name) || 'Compétences', items: item.keywords })) },
    { title: 'Langues', lines: career.languages.map((item) => ({ id: item.id, label: label(item.language) })) },
    { title: 'Projets', lines: career.projects.map((item) => ({ id: item.id, label: label(item.name), items: item.keywords })) },
    { title: 'Certifications', lines: career.certificates.map((item) => ({ id: item.id, label: label(item.name, item.issuer) })) },
    { title: 'Bénévolat', lines: career.volunteer.map((item) => ({ id: item.id, label: label(item.position, item.organization), items: item.highlights })) },
    { title: 'Distinctions', lines: career.awards.map((item) => ({ id: item.id, label: label(item.title) })) },
    { title: 'Publications', lines: career.publications.map((item) => ({ id: item.id, label: label(item.name) })) },
    { title: 'Rubriques libres', lines: career.customSections.map((item) => ({ id: item.id, label: label(item.title), items: item.highlights })) },
    { title: "Centres d'intérêt", lines: career.interests.map((item) => ({ id: item.id, label: item.text.trim() })) },
  ].map((group) => ({ ...group, lines: group.lines.filter((line) => line.label) })).filter(({ lines }) => lines.length);
}

/** Ticks what one output shows. Usable for a target as well as for the website. */
export function SelectionEditor({ career, hidden, onChange }: {
  career: Career; hidden: string[]; onChange: (hidden: string[]) => void;
}) {
  const isShown = (id: string) => !hidden.includes(id);
  const toggle = (id: string) => onChange(isShown(id) ? [...hidden, id] : hidden.filter((other) => other !== id));
  const groups = selectionGroups(career);
  if (!groups.length) return <p className="empty-state">Votre carrière est encore vide. Remplissez-la d'abord dans « Carrière ».</p>;

  return groups.map(({ title, lines }) => (
    <fieldset key={title} className="selection">
      <legend>{title}</legend>
      {lines.map((line) => (
        <div key={line.id}>
          <label className="check">
            <input type="checkbox" checked={isShown(line.id)} onChange={() => toggle(line.id)} />
            {line.label}
          </label>
          {isShown(line.id) && line.items?.some(({ text }) => text.trim()) && (
            <div className="nested">
              {line.items.filter(({ text }) => text.trim()).map((item) => (
                <label className="check" key={item.id}>
                  <input type="checkbox" checked={isShown(item.id)} onChange={() => toggle(item.id)} />
                  {item.text.trim()}
                </label>
              ))}
            </div>
          )}
        </div>
      ))}
    </fieldset>
  ));
}
