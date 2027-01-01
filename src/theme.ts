/**
 * A theme is a folder with plain CSS and no script, so it is safe to install:
 *   theme.json   id, name, version, author, description, tokens and optional printTokens
 *   fonts.css    optional, @font-face rules shared by the documents and the website
 *   cv.css       optional, style of the CV and the cover letter
 *   site.css     optional, style of the website
 *   fonts/ …     files that the style sheets name with relative URLs
 */
export interface ThemeTokens {
  accent: string;
  /** Text on top of the accent colour. */
  accentInk: string;
  ink: string;
  muted: string;
  paper: string;
  surface: string;
  line: string;
  fontHeading: string;
  fontBody: string;
  radius: string;
}

/** A theme as the application receives it from electron/packages.cjs. */
export interface Theme {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  tokens: ThemeTokens;
  /** Tokens that change in the CV and the letter, which are always on white: a dark theme needs a dark ink there. */
  printTokens: Partial<ThemeTokens>;
  /** Contents of fonts.css, cv.css and site.css. Empty when the file is absent. */
  fonts: string;
  cv: string;
  site: string;
  /** Fonts and images of the theme: path in the folder to data URL. */
  files: Record<string, string>;
  /** Delivered with AutoCV, so it cannot be uninstalled. */
  builtIn: boolean;
}

/** CSS variables: --accent, --accent-ink, --ink, --muted, --paper, --surface, --line, --font-heading… */
export const tokenCss = (tokens: Partial<ThemeTokens>) =>
  `:root {${Object.entries(tokens)
    .map(([name, value]) => `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}`)
    .join('; ')}}\n`;

/** Replaces the relative URLs of a style sheet with the files themselves. */
export const inlineFiles = (css: string, files: Theme['files']) =>
  css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (match, _quote, path: string) => {
    const file = files[path.trim().replace(/^\.\//, '')];
    return file ? `url("${file}")` : match;
  });
