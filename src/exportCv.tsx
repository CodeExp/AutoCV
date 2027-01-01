import { renderToStaticMarkup } from 'react-dom/server';
import type { Cv } from './cv';
import { CvTemplate } from './CvTemplate';
import css from './template.css?raw';

export const cvTitle = (cv: Cv) => {
  const name = cv.identity.name.trim();
  return name ? `CV ${name}` : 'CV';
};

export const cvFileName = (cv: Cv) =>
  cvTitle(cv)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const renderCvBody = (cv: Cv) => renderToStaticMarkup(<CvTemplate cv={cv} />);

/** A complete page with no external file: it can be hosted or emailed as is. */
export const renderCvHtml = (cv: Cv) =>
  '<!doctype html>\n' +
  renderToStaticMarkup(
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{cvTitle(cv)}</title>
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body>
        <CvTemplate cv={cv} />
      </body>
    </html>,
  );
