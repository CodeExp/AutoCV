import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { type Resume, webUrl as safeUrl } from '../resume';
import { type Theme, tokenCss } from '../theme';
import { accentText, withAccent } from './accent';
import baseCss from './base.css?raw';
import { labelsFor } from './labels';
import { newProjectDetails, type ProjectDetails, type SiteSettings } from './settings';
import { formatDate, Markdown, shortUrl, slug } from './text';

export interface SiteFile {
  /** Relative path with forward slashes. */
  path: string;
  content: string | Uint8Array;
}

export interface SiteInput {
  /** Already limited to what the site shows: see `SiteSettings.hidden`. */
  resume: Resume;
  settings: SiteSettings;
  theme: Theme;
  /** The CV offered for download. Left out when absent or when the settings say so. */
  pdf?: Uint8Array;
}

const PDF = 'cv.pdf';
const webUrl = (text: string | undefined) => safeUrl(text ?? '');
const clean = (text: string | undefined) => (text ?? '').trim();
const texts = (list: (string | undefined)[] | undefined) => (list ?? []).map(clean).filter(Boolean);
const join = (parts: (string | undefined)[], separator = ', ') => texts(parts).join(separator);

type Project = NonNullable<Resume['projects']>[number];
interface Work {
  name?: string; position?: string; location?: string; startDate?: string; endDate?: string; highlights?: string[];
}

/** Reads a data URL into its type and bytes. */
export function readDataUrl(text: string): { type: string; content: Uint8Array } | undefined {
  const match = /^data:([a-z0-9/+.-]+)(?:;[a-z0-9=-]+)*;base64,([a-z0-9+/=\s]+)$/i.exec(text);
  if (!match) return undefined;
  return {
    type: match[1].toLowerCase(),
    content: Uint8Array.from(atob(match[2].replace(/\s/g, '')), (char) => char.charCodeAt(0)),
  };
}

const IMAGE_TYPES: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
};

/** Collects the images of the career as files, so that pages stay light. */
class Images {
  readonly files: SiteFile[] = [];
  private known = new Map<string, string>();

  /** Returns the path of the image, or undefined when it cannot be shown. */
  add(source: string | undefined, name: string): string | undefined {
    const value = clean(source);
    const known = this.known.get(value);
    if (known) return known;
    const data = readDataUrl(value);
    const extension = data && IMAGE_TYPES[data.type];
    if (!extension) return undefined;
    const path = `images/${slug(name) || 'image'}-${this.files.length + 1}.${extension}`;
    this.files.push({ path, content: data.content });
    this.known.set(value, path);
    return path;
  }
}

interface ProjectPage {
  path: string;
  name: string;
  summary: string;
  tags: string[];
  images: string[];
  source: Project;
  details: ProjectDetails;
}

interface Page {
  path: string;
  title: string;
  description: string;
  body: ReactNode;
  /** Path of the menu entry to highlight. */
  current?: string;
  /** Address of the image shown when the page is shared. */
  image?: string;
  head?: ReactNode;
  listed?: boolean;
}

/** Builds the whole site: static pages with no script, which any web host can serve. */
export function buildSite({ resume, settings, theme, pdf }: SiteInput): SiteFile[] {
  const basics = resume.basics ?? {};
  const language = clean(resume.meta?.language) || 'fr';
  const t = labelsFor(language);
  const voice = t[settings.audience];
  const name = clean(basics.name) || 'AutoCV';
  const images = new Images();
  const base = webUrl(settings.baseUrl)?.replace(/[?#].*$/, '').replace(/\/?$/, '/');
  const hasPdf = Boolean(pdf && settings.includePdf);

  const period = (item: { startDate?: string; endDate?: string }) => {
    const start = formatDate(item.startDate, language);
    const end = formatDate(item.endDate, language);
    if (start && end) return start === end ? start : `${start} – ${end}`;
    return start ? `${start} – ${t.present}` : end;
  };

  const work = (resume.work ?? []).filter((item) => clean(item.position) || clean(item.name));
  const volunteer: Work[] = (resume.volunteer ?? [])
    .map((item) => ({ ...item, name: item.organization }))
    .filter((item) => clean(item.position) || clean(item.name));
  const education = (resume.education ?? []).filter((item) => join([item.studyType, item.area, item.institution]));
  const certificates = (resume.certificates ?? []).filter((item) => clean(item.name));
  const awards = (resume.awards ?? []).filter((item) => clean(item.title));
  const publications = (resume.publications ?? []).filter((item) => clean(item.name));
  const sections = (resume.custom?.autocv.customSections ?? []).filter((item) => texts(item.highlights).length);
  const skills = (resume.skills ?? []).filter((item) => clean(item.name) || texts(item.keywords).length);
  const languages = (resume.languages ?? []).filter((item) => clean(item.language));
  const interests = (resume.interests ?? []).filter((item) => clean(item.name));
  const services = settings.services.filter((item) => clean(item.title));

  const slugs = new Set<string>();
  const projects: ProjectPage[] = (settings.showPortfolio ? resume.projects ?? [] : [])
    .filter((item) => clean(item.name))
    .map((source) => {
      const details = settings.projects[source.custom.autocv.id] ?? newProjectDetails();
      const title = clean(source.name);
      const root = slug(title) || 'projet';
      let id = root;
      for (let index = 2; slugs.has(id); index += 1) id = `${root}-${index}`;
      slugs.add(id);
      const pictures = [...(source.custom.autocv.images ?? []).map((image) => image.src), ...details.images];
      return {
        path: `projets/${id}.html`,
        name: title,
        summary: clean(source.summary),
        tags: texts([details.type, ...(source.keywords ?? [])])
          .filter((tag, index, all) => all.findIndex((other) => slug(other) === slug(tag)) === index),
        images: pictures.flatMap((picture, index) => images.add(picture, `${id}-${index + 1}`) ?? []),
        details,
        source,
      };
    });

  const hasCareer = settings.showCareer &&
    [work, volunteer, education, certificates, awards, publications, skills, languages, interests, sections].some((list) => list.length > 0);
  const photo = images.add(settings.photo, 'portrait');
  const email = clean(basics.email);
  const phone = clean(basics.phone);
  const place = clean(basics.location?.city);
  const formUrl = /^https:\/\//i.test(clean(settings.formUrl)) ? webUrl(settings.formUrl) : undefined;
  const profiles = [
    ...(basics.profiles ?? []).map((item) => ({ url: webUrl(item.url), label: clean(item.network) || shortUrl(clean(item.url)) })),
    { url: webUrl(basics.url), label: shortUrl(clean(basics.url)) },
  ].flatMap(({ url, label }) => (url && url.replace(/\/$/, '') !== base?.replace(/\/$/, '') ? [{ url, label }] : []));
  const hasContact = Boolean(email || phone || formUrl || profiles.length);
  const tagline = clean(settings.tagline);
  const availability = clean(basics.custom?.autocv?.availability);

  const menu = [
    { path: 'index.html', label: t.home },
    ...(hasCareer ? [{ path: 'parcours.html', label: t.career }] : []),
    ...(projects.length ? [{ path: 'projets.html', label: t.projects }] : []),
    ...(hasContact ? [{ path: 'contact.html', label: t.contact }] : []),
  ];

  /* Pieces used by several pages. `to` turns a site path into a link from the current page. */
  type Link = (path: string) => string;

  const Tags = ({ items }: { items: string[] }) =>
    items.length > 0 && <ul className="tags">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;

  const Lines = ({ items }: { items: string[] | undefined }) =>
    texts(items).length > 0 && <ul>{texts(items).map((line, index) => <li key={index}>{line}</li>)}</ul>;

  const Step = ({ item, full = true }: { item: Work; full?: boolean }) => {
    const company = clean(item.name);
    return (
      <li className="step">
        <p className="dates">{period(item)}</p>
        <div>
          <h3>{clean(item.position) || company}</h3>
          {clean(item.position) && (
            <p className="place">{join([company, item.location])}</p>
          )}
          {full && <Lines items={item.highlights} />}
        </div>
      </li>
    );
  };

  const Skills = () => (
    <dl className="skills">
      {skills.map((item, index) => (
        <div key={index}>
          <dt>{clean(item.name)}</dt>
          <dd><Tags items={texts(item.keywords)} /></dd>
        </div>
      ))}
    </dl>
  );

  const Card = ({ project, to, level: Title }: { project: ProjectPage; to: Link; level: 'h2' | 'h3' }) => {
    const [cover] = project.images;
    return (
      <li className="card" data-tags={project.tags.map(slug).join(' ')}>
        {cover
          ? <img src={to(cover)} alt="" loading="lazy" />
          : <div className="cover" aria-hidden="true">{project.name.slice(0, 1)}</div>}
        <div className="card-text">
          <Title><a href={to(project.path)}>{project.name}</a></Title>
          {project.summary && <p>{project.summary}</p>}
          <Tags items={project.tags.slice(0, 4)} />
        </div>
      </li>
    );
  };

  const Section = ({ id, title, children, more }: { id: string; title: string; children: ReactNode; more?: ReactNode }) => (
    <section className={`section ${id}`} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="section-body">
        {children}
        {more && <p className="more">{more}</p>}
      </div>
    </section>
  );

  /** Dated distinctions: certificates, awards and publications. */
  const Marks = ({ id, title, items }: {
    id: string; title: string; items: { name?: string; date?: string; url?: string; by?: string; summary?: string }[];
  }) => items.length > 0 && (
    <Section id={id} title={title}>
      <ol className="steps">
        {items.map((item, index) => {
          const url = webUrl(item.url);
          return (
            <li className="step" key={index}>
              <p className="dates">{formatDate(item.date, language)}</p>
              <div>
                <h3>{url ? <a href={url}>{clean(item.name)}</a> : clean(item.name)}</h3>
                {clean(item.by) && <p className="place">{clean(item.by)}</p>}
                {clean(item.summary) && <p>{clean(item.summary)}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );

  const pages: ((to: Link) => Page)[] = [];

  const featured = projects.some(({ details }) => details.featured) ? projects.filter(({ details }) => details.featured) : projects;
  pages.push((to) => ({
    path: 'index.html',
    title: join([name, basics.label], ' – '),
    description: tagline || clean(basics.summary) || join([name, basics.label, place]),
    current: 'index.html',
    image: photo,
    body: (
      <>
        <section className={photo ? 'hero with-photo' : 'hero'}>
          <div className="hero-text">
            <h1>{name}</h1>
            {clean(basics.label) && <p className="label">{clean(basics.label)}</p>}
            {tagline && <p className="tagline">{tagline}</p>}
            {(availability || place) && <p className="facts">{texts([availability, place]).map((item) => <span key={item}>{item}</span>)}</p>}
            <p className="actions">
              {hasContact && <a className="button" href={to('contact.html')}>{voice.cta}</a>}
              {hasPdf && <a className="button secondary" href={to(PDF)} download={`CV-${slug(name)}.pdf`}>{t.pdf}</a>}
            </p>
          </div>
          {photo && <img className="photo" src={to(photo)} alt={name} />}
        </section>
        {(clean(basics.summary) || clean(settings.about)) && (
          <Section id="about" title={t.about}>
            {clean(basics.summary) && <div className="lead"><Markdown text={clean(basics.summary)} /></div>}
            <Markdown text={clean(settings.about)} />
          </Section>
        )}
        {services.length > 0 && (
          <Section id="services" title={t.services}>
            <ul className="services-list">
              {services.map((item) => (
                <li key={item.id}><h3>{clean(item.title)}</h3><Markdown text={clean(item.description)} /></li>
              ))}
            </ul>
          </Section>
        )}
        {projects.length > 0 && (
          <Section id="selected" title={t.selected} more={projects.length > 3 && <a href={to('projets.html')}>{t.allProjects}</a>}>
            <ul className="cards">{featured.slice(0, 3).map((project) => <Card key={project.path} project={project} to={to} level="h3" />)}</ul>
          </Section>
        )}
        {hasCareer && work.length > 0 && (
          <Section id="recent" title={t.recent} more={<a href={to('parcours.html')}>{t.allCareer}</a>}>
            <ol className="steps">{work.slice(0, 3).map((item, index) => <Step key={index} item={item} full={false} />)}</ol>
          </Section>
        )}
        {hasContact && (
          <section className="closing">
            <h2>{voice.closing}</h2>
            <p><a className="button" href={to('contact.html')}>{voice.cta}</a></p>
          </section>
        )}
      </>
    ),
    head: <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd() }} />,
  }));

  if (hasCareer) {
    pages.push((to) => ({
      path: 'parcours.html',
      title: `${t.career} – ${name}`,
      description: join([`${t.career} – ${name}`, basics.label]),
      current: 'parcours.html',
      body: (
        <>
          <header className="page-title">
            <h1>{t.career}</h1>
            {hasPdf && <p><a className="button secondary" href={to(PDF)} download={`CV-${slug(name)}.pdf`}>{t.pdf}</a></p>}
          </header>
          {work.length > 0 && (
            <Section id="work" title={t.work}><ol className="steps">{work.map((item, index) => <Step key={index} item={item} />)}</ol></Section>
          )}
          {skills.length > 0 && <Section id="skills" title={t.skills}><Skills /></Section>}
          {education.length > 0 && (
            <Section id="education" title={t.education}>
              <ol className="steps">
                {education.map((item, index) => (
                  <li className="step" key={index}>
                    <p className="dates">{item.startDate ? period(item) : formatDate(item.endDate, language)}</p>
                    <div>
                      <h3>{join([item.studyType, item.area], ' ') || clean(item.institution)}</h3>
                      {join([item.studyType, item.area]) && (
                        <p className="place">{join([item.institution, item.location?.city])}</p>
                      )}
                      <Lines items={clean(item.summary).split('\n')} />
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          )}
          <Marks id="certificates" title={t.certificates} items={certificates.map((item) => ({ ...item, by: item.issuer }))} />
          <Marks id="awards" title={t.awards} items={awards.map((item) => ({ ...item, name: item.title, by: item.awarder }))} />
          <Marks
            id="publications"
            title={t.publications}
            items={publications.map((item) => ({ ...item, date: item.releaseDate, by: item.publisher }))}
          />
          {volunteer.length > 0 && (
            <Section id="volunteer" title={t.volunteer}><ol className="steps">{volunteer.map((item, index) => <Step key={index} item={item} />)}</ol></Section>
          )}
          {languages.length > 0 && (
            <Section id="languages" title={t.languages}>
              <dl className="pairs">
                {languages.map((item, index) => <div key={index}><dt>{clean(item.language)}</dt><dd>{clean(item.fluency)}</dd></div>)}
              </dl>
            </Section>
          )}
          {interests.length > 0 && (
            <Section id="interests" title={t.interests}>
              <Tags items={interests.map((item) => clean(item.name))} />
            </Section>
          )}
          {sections.map((item, index) => (
            <Section key={item.id} id={`section-${index + 1}`} title={clean(item.title) || t.more}><Lines items={item.highlights} /></Section>
          ))}
        </>
      ),
    }));
  }

  if (projects.length > 0) {
    const filters = projectFilters(projects);
    pages.push((to) => ({
      path: 'projets.html',
      title: `${t.projects} – ${name}`,
      description: join([`${t.projects} – ${name}`, ...projects.slice(0, 4).map((project) => project.name)]),
      current: 'projets.html',
      body: (
        <>
          <header className="page-title"><h1>{t.projects}</h1></header>
          {filters.length > 1 && (
            <fieldset className="filters">
              <legend>{t.filter}</legend>
              {[{ id: 'all', label: t.all }, ...filters].map(({ id, label }) => (
                <label key={id}><input type="radio" name="filter" value={id} defaultChecked={id === 'all'} />{label}</label>
              ))}
            </fieldset>
          )}
          <ul className="cards">{projects.map((project) => <Card key={project.path} project={project} to={to} level="h2" />)}</ul>
        </>
      ),
      // Filtering needs no script: the checked choice hides the other cards.
      head: filters.length > 1 && (
        <style dangerouslySetInnerHTML={{
          __html: filters.map(({ id }) => `main:has(input[value="${id}"]:checked) .card:not([data-tags~="${id}"])`).join(',') + '{display:none}',
        }} />
      ),
    }));

    projects.forEach((project, index) => {
      const { source, details } = project;
      const url = webUrl(source.url);
      const facts = ([
        [t.clientName, clean(details.client)],
        [t.period, source.startDate || source.endDate ? period(source) : ''],
      ] as const).filter(([, value]) => value);
      const [previous, next] = [projects[index - 1], projects[index + 1]];
      pages.push((to) => ({
        path: project.path,
        title: `${project.name} – ${name}`,
        description: project.summary || `${project.name} – ${name}`,
        current: 'projets.html',
        image: project.images[0],
        body: (
          <article className="project">
            <header className="page-title">
              <p className="back"><a href={to('projets.html')}>{t.backToProjects}</a></p>
              <h1>{project.name}</h1>
              {project.summary && <p className="tagline">{project.summary}</p>}
              {url && <p><a className="button" href={url}>{t.visit}</a></p>}
            </header>
            {project.images.length > 0 && (
              <div className="gallery">
                {project.images.map((image) => <img key={image} src={to(image)} alt={project.name} />)}
              </div>
            )}
            <div className="project-body">
              <div className="prose">
                <Markdown text={clean(details.body) || project.summary} />
              </div>
              {(facts.length > 0 || project.tags.length > 0) && (
                <aside>
                  <dl className="pairs">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                  <Tags items={project.tags} />
                </aside>
              )}
            </div>
            {(previous || next) && (
              <nav className="siblings" aria-label={t.projects}>
                {previous && <a href={to(previous.path)}><span>{t.previous}</span>{previous.name}</a>}
                {next && <a className="next" href={to(next.path)}><span>{t.next}</span>{next.name}</a>}
              </nav>
            )}
          </article>
        ),
      }));
    });
  }

  if (hasContact) {
    pages.push(() => ({
      path: 'contact.html',
      title: `${t.contact} – ${name}`,
      description: voice.contact,
      current: 'contact.html',
      body: (
        <>
          <header className="page-title"><h1>{t.contact}</h1><p className="tagline">{voice.contact}</p></header>
          <div className="contact">
            {formUrl && (
              <form action={formUrl} method="post">
                <label>{t.formName}<input name="name" autoComplete="name" required /></label>
                <label>{t.formEmail}<input name="email" type="email" autoComplete="email" required /></label>
                <label>{t.formMessage}<textarea name="message" rows={7} required /></label>
                <button className="button" type="submit">{t.formSend}</button>
              </form>
            )}
            <dl className="pairs">
              {email && <div><dt>{t.email}</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>}
              {phone && <div><dt>{t.phone}</dt><dd><a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></dd></div>}
              {place && <div><dt>{t.place}</dt><dd>{place}</dd></div>}
              {profiles.length > 0 && (
                <div>
                  <dt>{t.elsewhere}</dt>
                  <dd><ul className="plain">{profiles.map((item) => <li key={item.url}><a href={item.url} rel="me">{item.label}</a></li>)}</ul></dd>
                </div>
              )}
            </dl>
          </div>
        </>
      ),
    }));
  }

  if (clean(settings.legal)) {
    pages.push(() => ({
      path: 'mentions-legales.html',
      title: `${t.legal} – ${name}`,
      description: `${t.legal} – ${name}`,
      body: (
        <><header className="page-title"><h1>{t.legal}</h1></header><div className="prose"><Markdown text={clean(settings.legal)} /></div></>
      ),
    }));
  }

  pages.push((to) => ({
    path: '404.html',
    title: `${t.notFound} – ${name}`,
    description: t.notFoundText,
    listed: false,
    body: (
      <header className="page-title">
        <h1>{t.notFound}</h1><p className="tagline">{t.notFoundText}</p>
        <p><a className="button" href={to('index.html')}>{t.backHome}</a></p>
      </header>
    ),
  }));

  function jsonLd() {
    const current = work.find((item) => !clean(item.endDate) && clean(item.name));
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name,
      jobTitle: clean(basics.label) || undefined,
      description: clean(basics.summary) || undefined,
      email: email || undefined,
      address: place ? { '@type': 'PostalAddress', addressLocality: place } : undefined,
      worksFor: current && { '@type': 'Organization', name: clean(current.name) },
      knowsAbout: skills.length ? skills.flatMap((item) => (texts(item.keywords).length ? texts(item.keywords) : [clean(item.name)])) : undefined,
      sameAs: profiles.length ? profiles.map((item) => item.url) : undefined,
      url: base,
    }).replace(/</g, '\\u003c');
  }

  function render(create: (to: Link) => Page): SiteFile & { listed: boolean } {
    // The error page is shown at any address, so its links cannot be relative to it.
    const { path } = create((target) => target);
    const root = path === '404.html' && base ? new URL(base).pathname : '../'.repeat(path.split('/').length - 1);
    const to: Link = (target) => (/^https?:/.test(target) ? target : `${root}${target}`);
    const page = create(to);
    const absolute = (target: string) => (/^https?:/.test(target) ? target : base && `${base}${target}`);
    const address = base && `${base}${path === 'index.html' ? '' : path}`;
    const shared = page.image && absolute(page.image);
    const content = '<!doctype html>\n' + renderToStaticMarkup(
      <html lang={language}>
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{page.title}</title>
          <meta name="description" content={page.description.replace(/\s+/g, ' ').slice(0, 300)} />
          {(settings.hideFromSearch || page.listed === false) && <meta name="robots" content="noindex" />}
          {address && page.listed !== false && <link rel="canonical" href={address} />}
          <meta property="og:type" content={path === 'index.html' ? 'profile' : 'article'} />
          <meta property="og:title" content={page.title} />
          <meta property="og:description" content={page.description.replace(/\s+/g, ' ').slice(0, 300)} />
          {address && page.listed !== false && <meta property="og:url" content={address} />}
          {shared && <meta property="og:image" content={shared} />}
          <meta name="generator" content="AutoCV" />
          <link rel="icon" href={to('favicon.svg')} type="image/svg+xml" />
          <link rel="stylesheet" href={to('theme/site.css')} />
          {page.head}
        </head>
        <body className={path === 'index.html' ? 'home' : undefined}>
          <a className="skip" href="#content">{t.skip}</a>
          <header className="site-header">
            <a className="brand" href={to('index.html')}>{name}</a>
            {menu.length > 1 && (
              <nav aria-label={t.menu}>
                <ul>
                  {menu.map((item) => (
                    <li key={item.path}>
                      <a href={to(item.path)} aria-current={item.path === path ? 'page' : item.path === page.current ? 'true' : undefined}>{item.label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </header>
          <main id="content" tabIndex={-1}>{page.body}</main>
          <footer className="site-footer">
            <p>{name}</p>
            {clean(settings.legal) && <p><a href={to('mentions-legales.html')}>{t.legal}</a></p>}
          </footer>
        </body>
      </html>,
    ) + '\n';
    return { path: page.path, content, listed: page.listed !== false };
  }

  const tokens = withAccent(theme.tokens, settings.accent);
  const css = [tokenCss(tokens), `:root {--accent-text: ${accentText(tokens)}}`, theme.fonts, baseCss, theme.site].join('\n');
  const rendered = pages.map(render);
  const listed = rendered.filter((page) => page.listed).map((page) => (page.path === 'index.html' ? '' : page.path));
  return [
    ...images.files,
    ...(hasPdf ? [{ path: PDF, content: pdf! }] : []),
    ...Object.entries(theme.files).flatMap(([path, url]) => {
      const file = readDataUrl(url);
      return file && css.includes(path) ? [{ path: `theme/${path}`, content: file.content }] : [];
    }),
    { path: 'theme/site.css', content: css },
    { path: 'favicon.svg', content: favicon(name, tokens.accent, tokens.accentInk) },
    { path: 'robots.txt', content: robots(settings.hideFromSearch, base) },
    ...(base && !settings.hideFromSearch ? [{ path: 'sitemap.xml', content: sitemap(base, listed) }] : []),
    ...rendered.map(({ path, content }) => ({ path, content })),
  ];
}

/** Project types when there are several, otherwise the tags shared by at least two projects. */
function projectFilters(projects: ProjectPage[]): { id: string; label: string }[] {
  const count = (lists: string[][]) => {
    const found = new Map<string, { label: string; total: number }>();
    for (const label of lists.flat()) {
      const id = slug(label);
      if (id && id !== 'all') found.set(id, { label: found.get(id)?.label ?? label, total: (found.get(id)?.total ?? 0) + 1 });
    }
    return [...found].map(([id, value]) => ({ id, ...value }));
  };
  const types = count(projects.map((project) => texts([project.details.type])));
  if (types.length > 1) return types;
  return count(projects.map((project) => project.tags))
    .filter(({ total }) => total > 1 && total < projects.length)
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const favicon = (name: string, background: string, ink: string) => {
  const initials = name.split(/\s+/).map((word) => [...word][0] ?? '').join('').slice(0, 2).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="${escapeXml(background)}"/>` +
    `<text x="32" y="43" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="30" fill="${escapeXml(ink)}">${escapeXml(initials)}</text></svg>\n`;
};

// Search engines must be able to read a page to see its noindex mark, so nothing is disallowed here.
const robots = (hidden: boolean, base: string | undefined) =>
  `User-agent: *\nAllow: /\n${!hidden && base ? `Sitemap: ${base}sitemap.xml\n` : ''}`;

const sitemap = (base: string, paths: string[]) =>
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  paths.map((path) => `  <url><loc>${escapeXml(base + path)}</loc></url>\n`).join('') + '</urlset>\n';

