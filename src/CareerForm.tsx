import { type ReactNode, useState } from 'react';
import { type Basics, type Career, create } from './career';
import { DateField, Field, ItemsField } from './fields';

type ListKey = 'work' | 'education' | 'skills' | 'projects' | 'certificates' | 'volunteer'
  | 'awards' | 'publications' | 'languages' | 'customSections';

function List<T extends { id: string }>({ itemName, addLabel, items, create: createItem, onChange, children }: {
  itemName: string;
  addLabel: string;
  items: T[];
  create: () => T;
  onChange: (items: T[]) => void;
  children: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const move = (index: number, offset: number) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  };
  return (
    <>
      {items.map((item, index) => {
        const name = `${itemName} ${index + 1}`;
        return (
          <fieldset key={item.id}>
            <legend>{name}</legend>
            <div className="fields">
              {children(item, (patch) =>
                onChange(items.map((other) => (other.id === item.id ? { ...other, ...patch } : other))),
              )}
            </div>
            <div className="item-actions">
              <button type="button" disabled={index === 0} aria-label={`Monter : ${name}`} onClick={() => move(index, -1)}>Monter</button>
              <button type="button" disabled={index === items.length - 1} aria-label={`Descendre : ${name}`} onClick={() => move(index, 1)}>Descendre</button>
              <button type="button" className="danger" aria-label={`Supprimer : ${name}`} onClick={() => onChange(items.filter((other) => other.id !== item.id))}>Supprimer</button>
            </div>
          </fieldset>
        );
      })}
      <button type="button" onClick={() => onChange([...items, createItem()])}>{addLabel}</button>
    </>
  );
}

/** Sections that few people need stay folded until they hold something. */
function Section({ title, folded, children }: { title: string; folded?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(!folded);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><h2>{title}</h2></summary>
      {children}
    </details>
  );
}

/** Reads a picture, reduced to what a web page needs, as a data URL. */
async function readImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}

function ImageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [error, setError] = useState('');
  return (
    <div className="field wide">
      <label>
        Image pour le site
        <input
          type="file"
          accept="image/*"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            try {
              onChange(await readImage(file));
              setError('');
            } catch {
              setError("Cette image n'a pas pu être lue. Essayez un fichier JPEG ou PNG.");
            }
          }}
        />
      </label>
      {error && <p className="hint error" role="alert">{error}</p>}
      {value && (
        <div className="thumbnail">
          <img src={value} alt="Image du projet" />
          <button type="button" onClick={() => onChange('')}>Retirer l'image</button>
        </div>
      )}
    </div>
  );
}

export function CareerForm({ career, onChange }: { career: Career; onChange: (career: Career) => void }) {
  const { basics } = career;
  const setBasics = (patch: Partial<Basics>) => onChange({ ...career, basics: { ...basics, ...patch } });
  const basic = (key: Exclude<keyof Basics, 'profiles'>) => ({
    value: basics[key],
    onChange: (value: string) => setBasics({ [key]: value }),
  });
  const list = <K extends ListKey>(key: K) => ({
    items: career[key] as Career[K][number][],
    create: create[key] as () => Career[K][number],
    onChange: (items: Career[K][number][]) => onChange({ ...career, [key]: items }),
  });

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Section title="Coordonnées">
        <div className="fields">
          <Field label="Nom complet" {...basic('name')} />
          <Field label="Titre du CV" placeholder="Chef de projet" {...basic('label')} />
          <Field label="E-mail" type="email" {...basic('email')} />
          <Field label="Téléphone" type="tel" {...basic('phone')} />
          <Field label="Ville" {...basic('city')} />
          <Field label="Site web" {...basic('url')} />
          <Field label="Permis" placeholder="B" {...basic('drivingLicence')} />
          <Field label="Disponibilité" placeholder="immédiate" {...basic('availability')} />
        </div>
        <div className="sublist">
          <List itemName="Réseau" addLabel="Ajouter un réseau professionnel" items={basics.profiles} create={create.profiles} onChange={(profiles) => setBasics({ profiles })}>
            {(item, set) => (
              <>
                <Field label="Réseau" placeholder="LinkedIn" value={item.network} onChange={(network) => set({ network })} />
                <Field label="Adresse" value={item.url} onChange={(url) => set({ url })} />
              </>
            )}
          </List>
        </div>
      </Section>

      <Section title="Profil">
        <Field label="Présentation" rows={4} hint="Deux ou trois phrases suffisent. Vous pourrez l'adapter à chaque ciblage." {...basic('summary')} />
      </Section>

      <Section title="Expérience professionnelle">
        <List itemName="Expérience" addLabel="Ajouter une expérience" {...list('work')}>
          {(item, set) => (
            <>
              <Field label="Poste" value={item.position} onChange={(position) => set({ position })} />
              <Field label="Entreprise" value={item.name} onChange={(name) => set({ name })} />
              <DateField label="Début" placeholder="mars 2022" value={item.startDate} onChange={(startDate) => set({ startDate })} />
              <DateField label="Fin" hint="Vide pour un poste actuel." value={item.endDate} onChange={(endDate) => set({ endDate })} />
              <Field label="Ville" wide value={item.location} onChange={(location) => set({ location })} />
              <ItemsField label="Réalisations" rows={5} separator={'\n'} hint="Une par ligne. Notez-les toutes : vous choisirez lesquelles montrer." items={item.highlights} onChange={(highlights) => set({ highlights })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Formation">
        <List itemName="Formation" addLabel="Ajouter une formation" {...list('education')}>
          {(item, set) => (
            <>
              <Field label="Diplôme" placeholder="Master" value={item.studyType} onChange={(studyType) => set({ studyType })} />
              <Field label="Domaine" placeholder="Informatique" value={item.area} onChange={(area) => set({ area })} />
              <Field label="Établissement" value={item.institution} onChange={(institution) => set({ institution })} />
              <Field label="Ville" value={item.location} onChange={(location) => set({ location })} />
              <DateField label="Début" value={item.startDate} onChange={(startDate) => set({ startDate })} />
              <DateField label="Fin" value={item.endDate} onChange={(endDate) => set({ endDate })} />
              <ItemsField label="Détails" rows={2} separator={'\n'} hint="Un détail par ligne." items={item.highlights} onChange={(highlights) => set({ highlights })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Compétences">
        <List itemName="Groupe" addLabel="Ajouter un groupe de compétences" {...list('skills')}>
          {(item, set) => (
            <>
              <Field label="Catégorie" placeholder="Bureautique" value={item.name} onChange={(name) => set({ name })} />
              <ItemsField label="Compétences" separator="," placeholder="Excel, Word" hint="Séparées par des virgules." items={item.keywords} onChange={(keywords) => set({ keywords })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Langues">
        <List itemName="Langue" addLabel="Ajouter une langue" {...list('languages')}>
          {(item, set) => (
            <>
              <Field label="Langue" value={item.language} onChange={(language) => set({ language })} />
              <Field label="Niveau" placeholder="courant (C1)" value={item.fluency} onChange={(fluency) => set({ fluency })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Projets et portfolio" folded={!career.projects.length}>
        <List itemName="Projet" addLabel="Ajouter un projet" {...list('projects')}>
          {(item, set) => (
            <>
              <Field label="Nom" value={item.name} onChange={(name) => set({ name })} />
              <Field label="Adresse web" value={item.url} onChange={(url) => set({ url })} />
              <DateField label="Début" value={item.startDate} onChange={(startDate) => set({ startDate })} />
              <DateField label="Fin" value={item.endDate} onChange={(endDate) => set({ endDate })} />
              <Field label="Présentation" rows={3} value={item.summary} onChange={(summary) => set({ summary })} />
              <ItemsField label="Mots-clés" wide separator="," hint="Séparés par des virgules." items={item.keywords} onChange={(keywords) => set({ keywords })} />
              <ImageField value={item.image} onChange={(image) => set({ image })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Certifications" folded={!career.certificates.length}>
        <List itemName="Certification" addLabel="Ajouter une certification" {...list('certificates')}>
          {(item, set) => (
            <>
              <Field label="Nom" value={item.name} onChange={(name) => set({ name })} />
              <Field label="Organisme" value={item.issuer} onChange={(issuer) => set({ issuer })} />
              <DateField label="Date" value={item.date} onChange={(date) => set({ date })} />
              <Field label="Adresse web" value={item.url} onChange={(url) => set({ url })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Bénévolat" folded={!career.volunteer.length}>
        <List itemName="Engagement" addLabel="Ajouter un engagement" {...list('volunteer')}>
          {(item, set) => (
            <>
              <Field label="Rôle" value={item.position} onChange={(position) => set({ position })} />
              <Field label="Association" value={item.organization} onChange={(organization) => set({ organization })} />
              <DateField label="Début" value={item.startDate} onChange={(startDate) => set({ startDate })} />
              <DateField label="Fin" value={item.endDate} onChange={(endDate) => set({ endDate })} />
              <ItemsField label="Réalisations" rows={3} separator={'\n'} hint="Une par ligne." items={item.highlights} onChange={(highlights) => set({ highlights })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Distinctions" folded={!career.awards.length}>
        <List itemName="Distinction" addLabel="Ajouter une distinction" {...list('awards')}>
          {(item, set) => (
            <>
              <Field label="Intitulé" value={item.title} onChange={(title) => set({ title })} />
              <Field label="Attribuée par" value={item.awarder} onChange={(awarder) => set({ awarder })} />
              <DateField label="Date" value={item.date} onChange={(date) => set({ date })} />
              <Field label="Précisions" value={item.summary} onChange={(summary) => set({ summary })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Publications" folded={!career.publications.length}>
        <List itemName="Publication" addLabel="Ajouter une publication" {...list('publications')}>
          {(item, set) => (
            <>
              <Field label="Titre" value={item.name} onChange={(name) => set({ name })} />
              <Field label="Éditeur ou revue" value={item.publisher} onChange={(publisher) => set({ publisher })} />
              <DateField label="Date" value={item.releaseDate} onChange={(releaseDate) => set({ releaseDate })} />
              <Field label="Adresse web" value={item.url} onChange={(url) => set({ url })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Rubriques libres" folded={!career.customSections.length}>
        <List itemName="Rubrique" addLabel="Ajouter une rubrique" {...list('customSections')}>
          {(item, set) => (
            <>
              <Field label="Titre" wide value={item.title} onChange={(title) => set({ title })} />
              <ItemsField label="Contenu" rows={3} separator={'\n'} hint="Un élément par ligne." items={item.highlights} onChange={(highlights) => set({ highlights })} />
            </>
          )}
        </List>
      </Section>

      <Section title="Centres d'intérêt">
        <ItemsField label="Activités" wide separator="," hint="Séparées par des virgules." items={career.interests} onChange={(interests) => onChange({ ...career, interests })} />
      </Section>
    </form>
  );
}
