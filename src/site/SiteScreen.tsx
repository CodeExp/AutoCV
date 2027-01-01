import { useEffect, useMemo, useRef, useState } from 'react';
import { type Career, type Target, targetName } from '../career';
import { cvPage, pageHtml } from '../document';
import { toResume } from '../resume';
import type { Theme } from '../theme';
import { buildSite } from './build';
import { type Publishing, readPublishing } from './desktop';
import { PublishForm } from './PublishForm';
import { readSettings, type SiteSettings } from './settings';
import { SiteForm } from './SiteForm';

interface Props { career: Career; targets: Target[]; themes: Theme[] }
interface Stored { settings: SiteSettings; publishing: Publishing; pdfTarget: string }

const PREVIEW = 'autocv-site://site/index.html';

export function SiteScreen(props: Props) {
  const [stored, setStored] = useState<Stored>();
  const [notice, setNotice] = useState('');
  useEffect(() => {
    window.desktop.site.load().then(({ value, backup }) => {
      const source = (value ?? {}) as Record<string, unknown>;
      setStored({
        settings: readSettings(source.settings),
        publishing: readPublishing(source.publishing),
        pdfTarget: typeof source.pdfTarget === 'string' ? source.pdfTarget : '',
      });
      if (backup) setNotice(`Les réglages du site n'ont pas pu être lus. Le fichier d'origine est conservé ici : ${backup}`);
    }, () => setNotice("Les réglages du site n'ont pas pu être ouverts. Rien n'a été modifié. Fermez l'application, puis rouvrez-la."));
  }, []);
  if (!stored) return notice ? <p className="empty-state" role="alert">{notice}</p> : null;
  return <Editor {...props} initial={stored} notice={notice} />;
}

function Editor({ career, targets, themes, initial, notice }: Props & { initial: Stored; notice: string }) {
  const [stored, setStored] = useState(initial);
  const [saved, setSaved] = useState(true);
  const [tab, setTab] = useState<'content' | 'publish'>('content');
  const { settings, publishing, pdfTarget } = stored;
  const update = (patch: Partial<Stored>) => setStored((current) => ({ ...current, ...patch }));

  // Saved shortly after the last change, and at once when leaving the screen or the application.
  const latest = useRef(stored);
  latest.current = stored;
  const written = useRef(initial);
  const save = useRef(() => {
    const value = latest.current;
    if (written.current === value) return;
    written.current = value;
    window.desktop.site.save(value).then(() => setSaved(true), () => {
      written.current = initial;
      setSaved(false);
    });
  });
  useEffect(() => {
    const timer = setTimeout(save.current, 300);
    return () => clearTimeout(timer);
  }, [stored]);
  useEffect(() => {
    const flush = () => save.current();
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  const theme = themes.find(({ id }) => id === settings.themeId) ?? themes[0];
  const target = targets.find(({ id }) => id === pdfTarget);
  const resume = useMemo(() => toResume(career, { hidden: settings.hidden }), [career, settings.hidden]);

  /** The document offered for download shows no contact detail that the site hides. */
  const pdfHtml = useMemo(() => {
    const personal = settings.hidden.filter((id) => id.startsWith('basics.'));
    const selection = target ? { ...target, hidden: [...target.hidden, ...personal] } : { hidden: settings.hidden };
    const look = themes.find(({ id }) => id === target?.theme) ?? theme;
    return settings.includePdf ? pageHtml(cvPage(toResume(career, selection), look)) : '';
  }, [career, target, theme, themes, settings.hidden, settings.includePdf]);

  const build = async () =>
    buildSite({ resume, settings, theme, pdf: pdfHtml ? new Uint8Array(await window.desktop.renderPdf(pdfHtml)) : undefined });

  // The preview does not wait for the PDF: a placeholder is enough to show its button.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      const pdf = settings.includePdf ? new Uint8Array(1) : undefined;
      window.desktop.site.preview(buildSite({ resume, settings, theme, pdf })).then(() => setReady(true), console.error);
    }, ready ? 400 : 0);
    return () => clearTimeout(timer);
  }, [resume, settings, theme, ready]);

  return (
    <main className="workspace">
      <div className="editor">
        <p className="note">Votre site présente votre profil sur plusieurs pages. Il se crée à partir de votre carrière.</p>
        {(notice || !saved) && (
          <p className="hint error" role="alert">
            {saved ? notice : "Les réglages du site n'ont pas pu être enregistrés. Vérifiez l'espace disque."}
          </p>
        )}
        <div className="tabs">
          <button type="button" aria-pressed={tab === 'content'} onClick={() => setTab('content')}>Contenu du site</button>
          <button type="button" aria-pressed={tab === 'publish'} onClick={() => setTab('publish')}>Mise en ligne</button>
        </div>
        {tab === 'content' ? (
          <SiteForm
            career={career}
            themes={themes}
            settings={settings}
            onChange={(patch) => setStored((current) => ({ ...current, settings: { ...current.settings, ...patch } }))}
            pdfOptions={[{ value: '', label: 'Toute la carrière visible sur le site' }, ...targets.map((item) => ({ value: item.id, label: targetName(item) }))]}
            pdfTarget={target?.id ?? ''}
            onPdfTarget={(id) => update({ pdfTarget: id })}
          />
        ) : (
          <PublishForm
            publishing={publishing}
            onChange={(next) => update({ publishing: next })}
            baseUrl={settings.baseUrl}
            onBaseUrl={(baseUrl) => setStored((current) => ({ ...current, settings: { ...current.settings, baseUrl } }))}
            hasName={Boolean(career.basics.name.trim())}
            build={build}
          />
        )}
      </div>
      <div className="preview">
        <p className="note">Aperçu : le menu et les liens fonctionnent.</p>
        {ready && <iframe title="Aperçu du site" className="site-preview" src={PREVIEW} />}
      </div>
    </main>
  );
}
