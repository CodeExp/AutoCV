import type { Career, Target } from './career';
import { Field, Select } from './fields';
import { draftLetter, remainingBlanks } from './letter';
import { skillsInAd } from './match';
import { toResume } from './resume';
import { SelectionEditor } from './SelectionEditor';

export type TargetTab = 'ad' | 'content' | 'letter';
const TABS: { id: TargetTab; label: string }[] = [
  { id: 'ad', label: 'Annonce' }, { id: 'content', label: 'Contenu du CV' }, { id: 'letter', label: 'Lettre' },
];

function SkillMatch({ career, target, onChange }: {
  career: Career; target: Target; onChange: (patch: Partial<Target>) => void;
}) {
  const found = skillsInAd(career, target.description);
  if (!target.description.trim()) return null;
  // A skill is also hidden with its whole category.
  const parent = (id: string) => career.skills.find((skill) => skill.keywords.some((item) => item.id === id))!.id;
  const missing = found.filter(({ id }) => target.hidden.includes(id) || target.hidden.includes(parent(id)));
  const shown = found.filter((item) => !missing.includes(item));
  const showMissing = () => {
    const wanted = new Set(missing.map(({ id }) => id));
    const parents = new Set(missing.map(({ id }) => parent(id)).filter((id) => target.hidden.includes(id)));
    // Showing a category again must not bring back its other skills.
    const others = career.skills.filter(({ id }) => parents.has(id))
      .flatMap((skill) => skill.keywords.map(({ id }) => id)).filter((id) => !wanted.has(id));
    onChange({
      hidden: [...new Set([...target.hidden.filter((id) => !wanted.has(id) && !parents.has(id)), ...others])],
    });
  };
  const names = (items: typeof found) => items.map(({ text }) => text.trim()).join(', ');
  return (
    <div className="match">
      {!found.length && <p>Aucune de vos compétences n'est nommée telle quelle dans l'annonce. Reprenez ses mots quand ils décrivent vraiment ce que vous savez faire.</p>}
      {shown.length > 0 && <p><strong>Dans l'annonce et dans le CV :</strong> {names(shown)}</p>}
      {missing.length > 0 && (
        <>
          <p><strong>Dans l'annonce mais masquées :</strong> {names(missing)}</p>
          <button type="button" onClick={showMissing}>Les afficher</button>
        </>
      )}
    </div>
  );
}

export function TargetEditor({ career, target, tab, onTab, onChange }: {
  career: Career;
  target: Target;
  tab: TargetTab;
  onTab: (tab: TargetTab) => void;
  onChange: (patch: Partial<Target>) => void;
}) {
  const { letter } = target;
  const setLetter = (patch: Partial<Target['letter']>) => onChange({ letter: { ...letter, ...patch } });
  const draft = async () => {
    if (letter.body.trim() && !(await window.desktop.confirm('Le texte actuel de la lettre sera remplacé.', 'Remplacer'))) return;
    onChange({ letter: draftLetter(toResume(career, target), target) });
  };
  const blanks = remainingBlanks(letter.body);

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <div className="tabs" role="group" aria-label="Étapes du ciblage">
        {TABS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'ad' && (
        <>
          <Select
            label="Type"
            value={target.kind}
            options={[{ value: 'ad', label: 'Réponse à une annonce' }, { value: 'search', label: 'Recherche ciblée ou candidature spontanée' }]}
            onChange={(kind) => onChange({ kind: kind === 'search' ? 'search' : 'ad' })}
          />
          <div className="fields">
            <Field label="Poste visé" value={target.title} onChange={(title) => onChange({ title })} />
            <Field label="Entreprise" value={target.company} onChange={(company) => onChange({ company })} />
            <Field label={target.kind === 'ad' ? "Adresse de l'annonce" : 'Adresse web'} wide value={target.url} onChange={(url) => onChange({ url })} />
            <Field
              label={target.kind === 'ad' ? "Texte de l'annonce" : 'Mots-clés recherchés'}
              rows={10}
              hint="AutoCV y repère les compétences de votre carrière. Rien n'est envoyé."
              value={target.description}
              onChange={(description) => onChange({ description })}
            />
          </div>
          <SkillMatch career={career} target={target} onChange={onChange} />
        </>
      )}

      {tab === 'content' && (
        <>
          <div className="fields">
            <Field label="Titre du CV" wide placeholder={career.basics.label} hint="Vide : le titre de votre carrière." value={target.label} onChange={(label) => onChange({ label })} />
            <Field label="Présentation" rows={4} placeholder={career.basics.summary} hint="Vide : la présentation de votre carrière." value={target.summary} onChange={(summary) => onChange({ summary })} />
          </div>
          <p className="note">Décochez ce qui n'aide pas cette candidature. Votre carrière reste intacte.</p>
          <SelectionEditor career={career} hidden={target.hidden} onChange={(hidden) => onChange({ hidden })} />
        </>
      )}

      {tab === 'letter' && (
        <>
          <button type="button" onClick={draft}>Préparer une lettre à partir du CV</button>
          <p className="note">Le brouillon reprend le poste, l'entreprise et ce que vous montrez dans ce CV. Complétez les passages entre crochets.</p>
          <div className="fields">
            <Field label="Destinataire" rows={3} placeholder={'Entreprise\nAdresse'} value={letter.recipient} onChange={(recipient) => setLetter({ recipient })} />
            <Field label="Objet" wide value={letter.subject} onChange={(subject) => setLetter({ subject })} />
            <Field label="Lettre" rows={18} value={letter.body} onChange={(body) => setLetter({ body })} />
          </div>
          {blanks > 0 && <p className="hint error" role="status">{blanks > 1 ? `${blanks} passages entre crochets restent` : 'Un passage entre crochets reste'} à compléter.</p>}
        </>
      )}
    </form>
  );
}
