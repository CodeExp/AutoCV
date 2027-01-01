import { useId } from 'react';
import { type Career, newId } from '../career';
import { Section } from '../CareerForm';
import { Field, Select } from '../fields';
import { ImageField } from '../ImageField';
import { SelectionEditor } from '../SelectionEditor';
import type { Theme } from '../theme';
import { newProjectDetails, type ProjectDetails, type SiteSettings } from './settings';

const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) => (
  <label className="check">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    {label}
  </label>
);

const FORMAT_HINT = 'Une ligne vide sépare les paragraphes. **gras**, *italique*, - liste, [texte](adresse).';

export function SiteForm({ career, themes, settings, onChange, pdfOptions, pdfTarget, onPdfTarget }: {
  career: Career;
  themes: Theme[];
  settings: SiteSettings;
  onChange: (patch: Partial<SiteSettings>) => void;
  pdfOptions: { value: string; label: string }[];
  pdfTarget: string;
  onPdfTarget: (id: string) => void;
}) {
  const colorId = useId();
  const theme = themes.find(({ id }) => id === settings.themeId) ?? themes[0];
  const projects = career.projects.filter(({ id, name }) => name.trim() && !settings.hidden.includes(id));
  const setService = (id: string, patch: object) =>
    onChange({ services: settings.services.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const setProject = (id: string, patch: Partial<ProjectDetails>) =>
    onChange({ projects: { ...settings.projects, [id]: { ...newProjectDetails(), ...settings.projects[id], ...patch } } });

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Section title="Style">
        <fieldset className="theme-choice">
          <legend>Thème</legend>
          {themes.map(({ id, name, description, tokens }) => (
            <label key={id} className="check">
              <input type="radio" name="site-theme" checked={id === theme.id} onChange={() => onChange({ themeId: id, accent: '' })} />
              <span className="swatch" aria-hidden="true" style={{ background: tokens.paper, color: tokens.ink, borderColor: tokens.accent, fontFamily: tokens.fontHeading }}>Aa</span>
              <span><strong>{name}</strong><span className="hint">{description}</span></span>
            </label>
          ))}
        </fieldset>
        <div className="color-choice">
          <label htmlFor={colorId}>Couleur principale</label>
          <input id={colorId} type="color" value={settings.accent || theme.tokens.accent} onChange={(event) => onChange({ accent: event.target.value })} />
          {settings.accent && <button type="button" onClick={() => onChange({ accent: '' })}>Reprendre celle du thème</button>}
        </div>
      </Section>

      <Section title="Accueil">
        <Select
          label="Le site s'adresse à"
          value={settings.audience}
          options={[{ value: 'recruiter', label: 'des recruteurs' }, { value: 'client', label: 'des clients' }]}
          onChange={(audience) => onChange({ audience: audience === 'client' ? 'client' : 'recruiter' })}
        />
        <div className="fields">
          <Field label="Phrase d'accroche" wide hint="Une phrase sous votre nom : ce que vous apportez." value={settings.tagline} onChange={(tagline) => onChange({ tagline })} />
          <Field label="À propos" rows={5} hint={`Complète la présentation de votre carrière. ${FORMAT_HINT}`} value={settings.about} onChange={(about) => onChange({ about })} />
          <ImageField label="Votre photo" alt="Votre photo" value={settings.photo} onChange={(photo) => onChange({ photo })} />
        </div>
      </Section>

      <Section title="Services" folded={!(settings.audience === 'client' || settings.services.length > 0)}>
        <p className="note">Ce que vous proposez à vos clients, si vous travaillez à votre compte.</p>
        {settings.services.map((service, index) => (
          <fieldset key={service.id}>
            <legend>{`Service ${index + 1}`}</legend>
            <div className="fields">
              <Field label="Nom" wide value={service.title} onChange={(title) => setService(service.id, { title })} />
              <Field label="Description" rows={2} value={service.description} onChange={(description) => setService(service.id, { description })} />
            </div>
            <div className="item-actions">
              <button type="button" className="danger" aria-label={`Supprimer le service ${index + 1}`} onClick={() => onChange({ services: settings.services.filter(({ id }) => id !== service.id) })}>Supprimer</button>
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={() => onChange({ services: [...settings.services, { id: newId(), title: '', description: '' }] })}>Ajouter un service</button>
      </Section>

      <Section title="Portfolio" folded={!(projects.length > 0)}>
        <Check label="Afficher le portfolio" checked={settings.showPortfolio} onChange={(showPortfolio) => onChange({ showPortfolio })} />
        {settings.showPortfolio && !projects.length && (
          <p className="note">Ajoutez des projets dans « Carrière » : chacun aura sa page.</p>
        )}
        {settings.showPortfolio && projects.map((project) => {
          const details = settings.projects[project.id] ?? newProjectDetails();
          return (
            <fieldset key={project.id}>
              <legend>{project.name}</legend>
              <div className="fields">
                <Field label="Type" placeholder="Site web, affiche…" hint="Sert à trier les projets." value={details.type} onChange={(type) => setProject(project.id, { type })} />
                <Field label="Client" value={details.client} onChange={(client) => setProject(project.id, { client })} />
                <Field label="Texte de la page" rows={5} hint={FORMAT_HINT} value={details.body} onChange={(body) => setProject(project.id, { body })} />
                {details.images.map((image, index) => (
                  <ImageField
                    key={index}
                    label={`Image supplémentaire ${index + 1}`}
                    alt={`Image supplémentaire ${index + 1} de ${project.name}`}
                    value={image}
                    onChange={(next) => setProject(project.id, {
                      images: details.images.flatMap((other, item) => (item !== index ? [other] : next ? [next] : [])),
                    })}
                  />
                ))}
                <ImageField
                  key={`new-${details.images.length}`}
                  label="Ajouter une image"
                  alt=""
                  value=""
                  onChange={(image) => setProject(project.id, { images: [...details.images, image] })}
                />
              </div>
              <Check label="Mettre en avant sur l'accueil" checked={details.featured} onChange={(featured) => setProject(project.id, { featured })} />
            </fieldset>
          );
        })}
      </Section>

      <Section title="Informations visibles" folded>
        <p className="note">Ces choix ne concernent que le site. Un numéro de téléphone publié attire le démarchage : il est masqué au départ.</p>
        <Check label="Afficher la page Parcours" checked={settings.showCareer} onChange={(showCareer) => onChange({ showCareer })} />
        <SelectionEditor career={career} hidden={settings.hidden} onChange={(hidden) => onChange({ hidden })} />
      </Section>

      <Section title="Contact et CV à télécharger" folded>
        <Check label="Proposer le CV en PDF" checked={settings.includePdf} onChange={(includePdf) => onChange({ includePdf })} />
        {settings.includePdf && (
          <>
            <Select label="CV proposé" value={pdfTarget} options={pdfOptions} onChange={onPdfTarget} />
            <p className="hint">Les coordonnées masquées sur le site le sont aussi dans ce PDF.</p>
          </>
        )}
        <Field
          label="Adresse du formulaire de contact"
          type="url"
          placeholder="https://formspree.io/f/…"
          hint="Facultatif. Un site sans serveur ne peut pas envoyer de message : créez un formulaire chez un service comme Formspree et collez son adresse. Sinon, vos visiteurs utilisent votre e-mail."
          value={settings.formUrl}
          onChange={(formUrl) => onChange({ formUrl })}
        />
      </Section>

      <Section title="Référencement et mentions légales" folded>
        <Check label="Demander aux moteurs de recherche de ne pas afficher le site" checked={settings.hideFromSearch} onChange={(hideFromSearch) => onChange({ hideFromSearch })} />
        <Field
          label="Mentions légales"
          rows={5}
          hint="Obligatoires en France pour un site professionnel : votre identité, vos coordonnées et celles de l'hébergeur."
          value={settings.legal}
          onChange={(legal) => onChange({ legal })}
        />
      </Section>
    </form>
  );
}
