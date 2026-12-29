// Builds one example site per theme, and a page that lists them: npm run examples [folder]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const output = path.resolve(process.argv[2] ?? path.join(root, 'examples-dist'));

async function loadTheme(id) {
  const folder = path.join(root, 'themes', id);
  const text = (name) => readFile(path.join(folder, name), 'utf8').catch(() => '');
  const fonts = (await readdir(path.join(folder, 'fonts'))).filter((name) => name.endsWith('.woff2'));
  const files = await Promise.all(fonts.map(async (name) =>
    [`fonts/${name}`, `data:font/woff2;base64,${(await readFile(path.join(folder, 'fonts', name))).toString('base64')}`]));
  return {
    printTokens: {}, ...JSON.parse(await text('theme.json')), builtIn: true, files: Object.fromEntries(files),
    fonts: await text('fonts.css'), cv: await text('cv.css'), site: await text('site.css'),
  };
}

const server = await createServer({ root, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { buildSite } = await server.ssrLoadModule('/src/site/build.tsx');
  const { examples } = await server.ssrLoadModule('/examples/profiles.ts');
  const cards = [];
  for (const { resume, settings } of examples) {
    const theme = await loadTheme(settings.themeId);
    for (const file of buildSite({ resume, settings, theme })) {
      const target = path.join(output, theme.id, file.path);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, file.content);
    }
    const { accent, accentInk } = theme.tokens;
    cards.push(`<li><a href="${theme.id}/index.html" style="background:${accent};color:${accentInk}"><strong>${theme.name}</strong><span>${theme.description}</span><span>${resume.basics.label}</span></a></li>`);
  }
  await writeFile(path.join(output, 'index.html'), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Exemples de sites AutoCV</title>
<style>
body { max-width: 60rem; margin: 0 auto; padding: 3rem 1.25rem; font: 1.0625rem/1.6 system-ui, sans-serif; color: #1c2b2d; background: #fff; }
h1 { line-height: 1.15; }
ul { display: grid; gap: 1rem; padding: 0; list-style: none; }
li a { display: grid; gap: .25rem; padding: 1.75rem; border-radius: 6px; text-decoration: none; }
li a:hover strong { text-decoration: underline; }
:focus-visible { outline: 3px solid #1c2b2d; outline-offset: 3px; }
strong { font-size: 1.75rem; line-height: 1.2; }
</style>
</head>
<body>
<main>
<h1>Cinq thèmes, cinq exemples de sites</h1>
<p>Chaque site est créé par AutoCV à partir d'un parcours fictif.</p>
<ul>
${cards.join('\n')}
</ul>
</main>
</body>
</html>
`);
  console.log(output);
} finally {
  await server.close();
}
