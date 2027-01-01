import { type ReactNode, useId } from 'react';
import {
  type Cv, type Identity,
  newEducation, newExperience, newLanguage, newSkill,
} from './cv';

function Field({ label, value, onChange, type = 'text', rows, hint, placeholder, wide }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  rows?: number;
  hint?: string;
  placeholder?: string;
  wide?: boolean;
}) {
  const id = useId();
  const props = {
    id,
    value,
    placeholder,
    'aria-describedby': hint ? `${id}-hint` : undefined,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className={wide || rows ? 'field wide' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {rows ? <textarea rows={rows} {...props} /> : <input type={type} {...props} />}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

function ListSection<T extends { id: string }>({ title, itemName, addLabel, items, create, onChange, children }: {
  title: string;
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
    <section>
      <h2>{title}</h2>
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
      <button type="button" onClick={() => onChange([...items, create()])}>{addLabel}</button>
    </section>
  );
}

export function CvForm({ cv, onChange }: { cv: Cv; onChange: (cv: Cv) => void }) {
  const set = (patch: Partial<Cv>) => onChange({ ...cv, ...patch });
  const identity = (key: keyof Identity) => ({
    value: cv.identity[key],
    onChange: (value: string) => set({ identity: { ...cv.identity, [key]: value } }),
  });

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <section>
        <h2>Coordonnées</h2>
        <div className="fields">
          <Field label="Nom complet" {...identity('name')} />
          <Field label="Titre du CV" placeholder="Chef de projet" {...identity('title')} />
          <Field label="E-mail" type="email" {...identity('email')} />
          <Field label="Téléphone" type="tel" {...identity('phone')} />
          <Field label="Ville" {...identity('location')} />
          <Field label="Site web" {...identity('website')} />
          <Field label="LinkedIn" wide {...identity('linkedin')} />
        </div>
      </section>

      <section>
        <h2>Profil</h2>
        <Field label="Présentation" rows={4} hint="Deux ou trois phrases suffisent." value={cv.summary} onChange={(summary) => set({ summary })} />
      </section>

      <ListSection title="Expérience professionnelle" itemName="Expérience" addLabel="Ajouter une expérience" items={cv.experiences} create={newExperience} onChange={(experiences) => set({ experiences })}>
        {(item, patch) => (
          <>
            <Field label="Poste" value={item.role} onChange={(role) => patch({ role })} />
            <Field label="Entreprise" value={item.company} onChange={(company) => patch({ company })} />
            <Field label="Début" placeholder="mars 2022" value={item.start} onChange={(start) => patch({ start })} />
            <Field label="Fin" placeholder="aujourd'hui" value={item.end} onChange={(end) => patch({ end })} />
            <Field label="Ville" wide value={item.location} onChange={(location) => patch({ location })} />
            <Field label="Réalisations" rows={4} hint="Une réalisation par ligne." value={item.details} onChange={(details) => patch({ details })} />
          </>
        )}
      </ListSection>

      <ListSection title="Formation" itemName="Formation" addLabel="Ajouter une formation" items={cv.education} create={newEducation} onChange={(education) => set({ education })}>
        {(item, patch) => (
          <>
            <Field label="Diplôme" value={item.degree} onChange={(degree) => patch({ degree })} />
            <Field label="Établissement" value={item.school} onChange={(school) => patch({ school })} />
            <Field label="Début" value={item.start} onChange={(start) => patch({ start })} />
            <Field label="Fin" value={item.end} onChange={(end) => patch({ end })} />
            <Field label="Ville" wide value={item.location} onChange={(location) => patch({ location })} />
            <Field label="Détails" rows={2} hint="Un détail par ligne." value={item.details} onChange={(details) => patch({ details })} />
          </>
        )}
      </ListSection>

      <ListSection title="Compétences" itemName="Compétences" addLabel="Ajouter des compétences" items={cv.skills} create={newSkill} onChange={(skills) => set({ skills })}>
        {(item, patch) => (
          <>
            <Field label="Catégorie" placeholder="Bureautique" value={item.category} onChange={(category) => patch({ category })} />
            <Field label="Compétences" placeholder="Excel, Word" value={item.items} onChange={(items) => patch({ items })} />
          </>
        )}
      </ListSection>

      <ListSection title="Langues" itemName="Langue" addLabel="Ajouter une langue" items={cv.languages} create={newLanguage} onChange={(languages) => set({ languages })}>
        {(item, patch) => (
          <>
            <Field label="Langue" value={item.name} onChange={(name) => patch({ name })} />
            <Field label="Niveau" placeholder="courant (C1)" value={item.level} onChange={(level) => patch({ level })} />
          </>
        )}
      </ListSection>

      <section>
        <h2>Centres d'intérêt</h2>
        <Field label="Activités" rows={2} value={cv.interests} onChange={(interests) => set({ interests })} />
      </section>
    </form>
  );
}
