import { Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import css from './document.css?raw';
import type { Letter } from './career';
import type { Resume } from './resume';
import { inlineFiles, type Theme, tokenCss } from './theme';

/*
 * The CV and the letter. AutoCV writes the HTML and themes only style it, so that every theme keeps
 * what applicant tracking systems need: real text, usual section titles, one fact per line,
 * and an HTML order that is the reading order.
 */

const lines = (text = '') => text.split('\n').map((line) => line.trim()).filter(Boolean);
const join = (parts: (string | undefined)[], separator: string) => parts.filter(Boolean).join(separator);

/** "2022-03" becomes "mars 2022". */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  if (!month) return String(year);
  return new Date(year, month - 1, day || 1).toLocaleDateString('fr-FR', {
    year: 'numeric', month: 'long', day: day ? 'numeric' : undefined,
  });
}

export const formatPeriod = ({ startDate, endDate }: { startDate?: string; endDate?: string }) => {
  if (!startDate) return endDate ? formatDate(endDate) : '';
  return startDate === endDate ? formatDate(startDate) : `${formatDate(startDate)} – ${endDate ? formatDate(endDate) : "aujourd'hui"}`;
};

const WebLink = ({ url }: { url: string }) => (
  <a href={url} target="_blank" rel="noopener noreferrer">{url.replace(/^https?:\/\//i, '').replace(/\/$/, '')}</a>
);

const Section = ({ name, title, children }: { name: string; title: string; children: ReactNode }) => (
  <section className={name}>
    <h2>{title}</h2>
    {children}
  </section>
);

const Entry = ({ title, place, dates, items = [], children }: {
  title?: string; place?: string; dates?: string; items?: string[]; children?: ReactNode;
}) => (
  <article>
    {title && <h3>{title}</h3>}
    {place && <p className="place">{place}</p>}
    {dates && <p className="dates">{dates}</p>}
    {children}
    {items.length > 0 && <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>}
  </article>
);

/** "Anglais : courant (C1)" on one line: some systems separate the columns of a table. */
const Pair = ({ label, value }: { label?: string; value?: string }) => (
  <p className="pair">
    {label && <strong>{label}</strong>}
    {label && value && ' : '}
    {value}
  </p>
);

function Contact({ basics }: { basics: Resume['basics'] }) {
  const { email, phone, location, url, profiles = [] } = basics;
  const items = [
    email && <a href={`mailto:${email}`}>{email}</a>,
    phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>,
    location?.city,
    url && <WebLink url={url} />,
    ...profiles.map((profile) => (profile.url ? <WebLink url={profile.url} /> : profile.network)),
  ].filter(Boolean);
  return items.length > 0 && (
    <ul className="contact">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
  );
}

function CvBody({ resume }: { resume: Resume }) {
  const { basics } = resume;
  const own = basics.custom?.autocv;
  return (
    <main className="page cv">
      <header>
        <h1>{basics.name ?? <span className="empty">Votre nom</span>}</h1>
        {basics.label && <p className="label">{basics.label}</p>}
        <Contact basics={basics} />
      </header>
      {basics.summary && (
        <Section name="summary" title="Profil"><p className="text">{basics.summary}</p></Section>
      )}
      {resume.work && (
        <Section name="work" title="Expérience professionnelle">
          {resume.work.map((item, index) => (
            <Entry key={index} title={item.position} place={join([item.name, item.location], ', ')} dates={formatPeriod(item)} items={item.highlights} />
          ))}
        </Section>
      )}
      {resume.projects && (
        <Section name="projects" title="Projets">
          {resume.projects.map((item, index) => (
            <Entry key={index} title={item.name} dates={formatPeriod(item)}>
              {item.summary && <p className="text">{item.summary}</p>}
              {item.keywords && <p>{item.keywords.join(', ')}</p>}
              {item.url && <p><WebLink url={item.url} /></p>}
            </Entry>
          ))}
        </Section>
      )}
      {resume.education && (
        <Section name="education" title="Formation">
          {resume.education.map((item, index) => (
            <Entry
              key={index}
              title={join([item.studyType, item.area], ' – ')}
              place={join([item.institution, item.location?.city], ', ')}
              dates={formatPeriod(item)}
              items={lines(item.summary)}
            />
          ))}
        </Section>
      )}
      {resume.certificates && (
        <Section name="certificates" title="Certifications">
          {resume.certificates.map((item, index) => (
            <Entry key={index} title={item.name} place={item.issuer} dates={item.date && formatDate(item.date)}>
              {item.url && <p><WebLink url={item.url} /></p>}
            </Entry>
          ))}
        </Section>
      )}
      {resume.skills && (
        <Section name="skills" title="Compétences">
          {resume.skills.map((item, index) => <Pair key={index} label={item.name} value={item.keywords?.join(', ')} />)}
        </Section>
      )}
      {resume.languages && (
        <Section name="languages" title="Langues">
          {resume.languages.map((item, index) => <Pair key={index} label={item.language} value={item.fluency} />)}
        </Section>
      )}
      {resume.volunteer && (
        <Section name="volunteer" title="Bénévolat">
          {resume.volunteer.map((item, index) => (
            <Entry key={index} title={item.position} place={item.organization} dates={formatPeriod(item)} items={item.highlights} />
          ))}
        </Section>
      )}
      {resume.awards && (
        <Section name="awards" title="Distinctions">
          {resume.awards.map((item, index) => (
            <Entry key={index} title={item.title} place={item.awarder} dates={item.date && formatDate(item.date)}>
              {item.summary && <p className="text">{item.summary}</p>}
            </Entry>
          ))}
        </Section>
      )}
      {resume.publications && (
        <Section name="publications" title="Publications">
          {resume.publications.map((item, index) => (
            <Entry key={index} title={item.name} place={item.publisher} dates={item.releaseDate && formatDate(item.releaseDate)}>
              {item.url && <p><WebLink url={item.url} /></p>}
            </Entry>
          ))}
        </Section>
      )}
      {resume.custom?.autocv.customSections.map((item) => (
        <Section key={item.id} name="custom" title={item.title || 'Autres informations'}>
          <Entry items={item.highlights} />
        </Section>
      ))}
      {resume.interests && (
        <Section name="interests" title="Centres d'intérêt">
          <p className="text">{resume.interests.map(({ name }) => name).join(', ')}</p>
        </Section>
      )}
      {own && (
        <Section name="practical" title="Informations pratiques">
          {own.drivingLicence && <Pair label="Permis" value={own.drivingLicence} />}
          {own.availability && <Pair label="Disponibilité" value={own.availability} />}
        </Section>
      )}
    </main>
  );
}

function LetterBody({ resume, letter, date }: { resume: Resume; letter: Letter; date: Date }) {
  const { basics } = resume;
  const day = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <main className="page letter">
      <header>
        <h1>{basics.name ?? <span className="empty">Votre nom</span>}</h1>
        {basics.label && <p className="label">{basics.label}</p>}
        <Contact basics={basics} />
      </header>
      {letter.recipient.trim() && <address>{letter.recipient.trim()}</address>}
      <p className="day">{basics.location ? `${basics.location.city}, le ${day}` : `Le ${day}`}</p>
      {letter.subject.trim() && <p className="subject"><strong>Objet : {letter.subject.trim()}</strong></p>}
      <div className="body">
        {letter.body.trim()
          ? letter.body.trim().split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index}>
                {paragraph.split('\n').map((line, row) => <Fragment key={row}>{row > 0 && <br />}{line}</Fragment>)}
              </p>
            ))
          : <p className="empty">Le texte de votre lettre apparaîtra ici.</p>}
      </div>
      <p className="signature">{basics.name}</p>
    </main>
  );
}

export interface DocumentPage { title: string; style: string; body: string }

const documentStyle = (theme: Theme) => [
  inlineFiles(theme.fonts, theme.files),
  tokenCss(theme.tokens),
  css,
  inlineFiles(theme.cv, theme.files),
  tokenCss(theme.printTokens),
].join('\n');

const title = (kind: string, resume: Resume) => join([kind, resume.basics.name], ' ');

export const cvPage = (resume: Resume, theme: Theme): DocumentPage => ({
  title: title('CV', resume),
  style: documentStyle(theme),
  body: renderToStaticMarkup(<CvBody resume={resume} />),
});

export const letterPage = (resume: Resume, letter: Letter, theme: Theme, date = new Date()): DocumentPage => ({
  title: title('Lettre de motivation', resume),
  style: documentStyle(theme),
  body: renderToStaticMarkup(<LetterBody resume={resume} letter={letter} date={date} />),
});

/** A complete page with no external file. Its security policy also blocks what a theme could request. */
export const pageHtml = (page: DocumentPage) =>
  '<!doctype html>\n' +
  renderToStaticMarkup(
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{page.title}</title>
        <style dangerouslySetInnerHTML={{ __html: page.style }} />
      </head>
      <body dangerouslySetInnerHTML={{ __html: page.body }} />
    </html>,
  );

export const fileName = (...parts: string[]) =>
  parts.join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe').replace(/Œ/g, 'Oe')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .slice(0, 100)
    .replace(/^-|-$/g, '');
