import type { ReactNode } from 'react';
import type { Cv } from './cv';

const lines = (text: string) =>
  text.split('\n').map((line) => line.trim()).filter(Boolean);
const join = (parts: string[], separator: string) =>
  parts.map((part) => part.trim()).filter(Boolean).join(separator);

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

const Section = ({ title, compact, children }: {
  title: string; compact?: boolean; children: ReactNode;
}) => (
  <section className={compact ? 'compact' : undefined}>
    <h2>{title}</h2>
    {children}
  </section>
);

const Entry = ({ dates, title, place, details }: {
  dates: string; title: string; place: string; details: string;
}) => (
  <div className="row">
    <div className="aside">{dates}</div>
    <div>
      {title.trim() && <h3>{title}</h3>}
      {place && <p className="place">{place}</p>}
      {lines(details).length > 0 && (
        <ul>{lines(details).map((line, index) => <li key={index}>{line}</li>)}</ul>
      )}
    </div>
  </div>
);

const WebLink = ({ text }: { text: string }) => {
  const url = webUrl(text);
  const label = text.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return url ? <a href={url} target="_blank" rel="noopener noreferrer">{label}</a> : <>{label}</>;
};

/** An entry counts as filled once any field other than its id has text. */
const filled = <T extends { id: string }>(items: T[]) =>
  items.filter(({ id: _id, ...fields }) => Object.values(fields).some((value) => String(value).trim()));

export function CvTemplate({ cv }: { cv: Cv }) {
  const { identity } = cv;
  const experiences = filled(cv.experiences);
  const education = filled(cv.education);
  const skills = filled(cv.skills);
  const languages = filled(cv.languages);
  const email = identity.email.trim();
  const phone = identity.phone.trim();
  const contact = [
    email && <a href={`mailto:${email}`}>{email}</a>,
    phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>,
    identity.location.trim(),
    identity.website.trim() && <WebLink text={identity.website} />,
    identity.linkedin.trim() && <WebLink text={identity.linkedin} />,
  ].filter(Boolean);

  return (
    <main className="page">
      <header>
        <h1>{identity.name.trim() || <span className="empty">Votre nom</span>}</h1>
        {identity.title.trim() && <p className="title">{identity.title}</p>}
        {contact.length > 0 && (
          <ul className="contact">{contact.map((item, index) => <li key={index}>{item}</li>)}</ul>
        )}
      </header>
      {cv.summary.trim() && (
        <Section title="Profil"><p className="text">{cv.summary.trim()}</p></Section>
      )}
      {experiences.length > 0 && (
        <Section title="Expérience professionnelle">
          {experiences.map((item) => (
            <Entry
              key={item.id}
              dates={join([item.start, item.end], ' – ')}
              title={item.role}
              place={join([item.company, item.location], ', ')}
              details={item.details}
            />
          ))}
        </Section>
      )}
      {education.length > 0 && (
        <Section title="Formation">
          {education.map((item) => (
            <Entry
              key={item.id}
              dates={join([item.start, item.end], ' – ')}
              title={item.degree}
              place={join([item.school, item.location], ', ')}
              details={item.details}
            />
          ))}
        </Section>
      )}
      {skills.length > 0 && (
        <Section title="Compétences" compact>
          {skills.map((item) => (
            <div className="row" key={item.id}>
              <div className="aside">{item.category}</div>
              <div>{item.items}</div>
            </div>
          ))}
        </Section>
      )}
      {languages.length > 0 && (
        <Section title="Langues" compact>
          {languages.map((item) => (
            <div className="row" key={item.id}>
              <div className="aside">{item.name}</div>
              <div>{item.level}</div>
            </div>
          ))}
        </Section>
      )}
      {cv.interests.trim() && (
        <Section title="Centres d'intérêt"><p className="text">{cv.interests.trim()}</p></Section>
      )}
    </main>
  );
}
