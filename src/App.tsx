import { useEffect, useMemo, useRef, useState } from 'react';
import { type Career, create, DEFAULT_THEME, emptyCareer, emptyWorkspace, newId, readWorkspace, type Target, targetName, type Workspace } from './career';
import { CareerForm } from './CareerForm';
import { cvPage, type DocumentPage, fileName, letterPage, pageHtml } from './document';
import { Select } from './fields';
import { readFirstVersion } from './firstVersion';
import type { ExportEvent, InstalledPlugin, View } from './plugins/api';
import { createHost, PluginEvents, toPluginTarget } from './plugins/host';
import { builtInPlugins } from './plugins/index';
import { PluginFrame } from './plugins/PluginFrame';
import { PluginsView } from './plugins/PluginsView';
import { Preview } from './Preview';
import { toResume } from './resume';
import { sampleCareer, sampleTarget } from './sample';
import { SiteScreen } from './site/SiteScreen';
import { TargetEditor, type TargetTab } from './TargetEditor';
import type { Theme } from './theme';
import { ThemesView } from './ThemesView';

/** "career", "targets", "site", "themes", "plugins", or the data key of a plugin. */
type Screen = string;

interface Loaded { workspace: Workspace; themes: Theme[]; plugins: InstalledPlugin[]; notice: string }

/** The default theme comes first. */
const listThemes = async () =>
  (await window.desktop.listPackages('theme'))
    .sort((a, b) => Number(b.id === DEFAULT_THEME) - Number(a.id === DEFAULT_THEME));

async function load(): Promise<Loaded> {
  const [stored, themes, plugins] = await Promise.all([
    window.desktop.loadWorkspace(), listThemes(), window.desktop.listPackages('plugin'),
  ]);
  const workspace = readWorkspace(stored.value);
  if (!stored.value && !stored.backup) {
    workspace.career = readFirstVersion(localStorage.getItem('autocv.cv')) ?? workspace.career;
  }
  return {
    workspace, themes, plugins,
    notice: stored.backup ? `Vos données n'ont pas pu être lues. Le fichier d'origine est conservé ici : ${stored.backup}` : '',
  };
}

export function App() {
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  useEffect(() => void load().then(setLoaded, () => setFailed(true)), []);
  if (failed) {
    return <p className="empty-state" role="alert">AutoCV n'a pas pu ouvrir vos données. Rien n'a été modifié. Fermez l'application, puis rouvrez-la.</p>;
  }
  return loaded ? <Main {...loaded} /> : null;
}

function Main({ workspace: initial, themes: initialThemes, plugins: initialPlugins, notice }: Loaded) {
  const [workspace, setWorkspace] = useState(initial);
  const [themes, setThemes] = useState(initialThemes);
  const [plugins, setPlugins] = useState(initialPlugins);
  const [saved, setSaved] = useState(true);
  const [screen, setScreen] = useState<Screen>('career');
  const [targetId, setTargetId] = useState(initial.targets[0]?.id);
  const [tab, setTab] = useState<TargetTab>('ad');
  const [status, setStatus] = useState('');
  const { career, targets, disabledPlugins } = workspace;
  const update = (patch: Partial<Workspace>) => setWorkspace((current) => ({ ...current, ...patch }));

  const latest = useRef(workspace);
  latest.current = workspace;
  const written = useRef(initial);
  const save = useRef(() => {
    if (written.current === latest.current) return;
    const ok = window.desktop.saveWorkspace(latest.current);
    if (ok) written.current = latest.current;
    setSaved(ok);
  });
  useEffect(() => {
    const timer = setTimeout(save.current, 300);
    return () => clearTimeout(timer);
  }, [workspace]);
  useEffect(() => {
    const flush = () => save.current();
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  const [events] = useState(() => new PluginEvents());
  useEffect(() => events.changed(), [events, career, targets]);

  const target = targets.find(({ id }) => id === targetId) ?? targets[0];
  const setTarget = (patch: Partial<Target>) =>
    setWorkspace((current) => ({
      ...current,
      targets: current.targets.map((item) => (item.id === target.id ? { ...item, ...patch } : item)),
    }));
  const addTarget = (item: Target) => {
    update({ targets: [...targets, item] });
    setTargetId(item.id);
    setTab('ad');
  };
  const removeTarget = async () => {
    if (!(await window.desktop.confirm(`« ${targetName(target)} » et sa lettre seront effacés.`, 'Supprimer'))) return;
    update({ targets: targets.filter(({ id }) => id !== target.id) });
  };

  const open = (next: Screen) => {
    setStatus('');
    setScreen(next);
  };
  const openView = (view: View) => {
    if (view.name === 'targets' && view.targetId) setTargetId(view.targetId);
    open(view.name);
  };

  const isEmpty = JSON.stringify(career) === JSON.stringify(emptyCareer()) && !targets.length;
  const replaceAll = async (next: { career: Career; targets: Target[] }, action: string) => {
    if (isEmpty || (await window.desktop.confirm('Votre carrière et vos ciblages actuels seront effacés.', action))) {
      update(next);
      setTargetId(next.targets[0]?.id);
    }
  };

  const themeOf = (id: string) => themes.find((theme) => theme.id === id) ?? themes[0];
  const theme = themeOf((screen === 'targets' && target?.theme) || workspace.theme);
  const isLetter = screen === 'targets' && tab === 'letter';
  const page = useMemo<DocumentPage>(() => {
    const shown = screen === 'targets' ? target : undefined;
    const resume = toResume(career, shown);
    return shown && isLetter ? letterPage(resume, shown.letter, theme) : cvPage(resume, theme);
  }, [career, target, theme, screen, isLetter]);

  const exportAs = async (format: 'html' | 'pdf') => {
    setStatus('');
    const event: ExportEvent = {
      document: isLetter ? 'letter' : 'cv', format, targetId: screen === 'targets' ? target.id : undefined,
    };
    const suffix = screen === 'targets' ? [target.title, target.company] : [];
    try {
      const path = await window.desktop.exportFile(format, fileName(page.title, ...suffix), pageHtml(page));
      if (!path) return;
      setStatus(`${isLetter ? 'Lettre enregistrée' : 'CV enregistré'} : ${path}`);
      events.exported(event);
    } catch {
      setStatus("L'export a échoué. Si un fichier du même nom est ouvert, fermez-le ou choisissez un autre dossier.");
    }
  };

  const pluginEntries = [
    ...builtInPlugins.map((plugin) => ({ key: `built-in-${plugin.id}`, name: plugin.name })),
    ...plugins.map((plugin) => ({ key: `installed-${plugin.id}`, name: plugin.name })),
  ].filter(({ key }) => !disabledPlugins.includes(key));
  const screens = [
    { key: 'career', name: 'Carrière' }, { key: 'targets', name: 'Ciblages' }, { key: 'site', name: 'Site' }, { key: 'themes', name: 'Thèmes' },
    ...pluginEntries, { key: 'plugins', name: 'Extensions' },
  ];
  const builtIn = builtInPlugins.find((plugin) => `built-in-${plugin.id}` === screen);
  const installed = plugins.find((plugin) => `installed-${plugin.id}` === screen);

  const openViewRef = useRef(openView);
  openViewRef.current = openView;
  const host = useMemo(
    () => createHost({
      dataKey: screen,
      permissions: installed ? installed.permissions : ['career:read', 'targets:read'],
      events,
      read: () => latest.current,
      openView: (view) => openViewRef.current(view),
    }),
    [screen, installed, events],
  );
  const pluginData = useMemo(
    () => (builtIn ? { resume: toResume(career), targets: targets.map(toPluginTarget) } : undefined),
    [builtIn, career, targets],
  );

  return (
    <>
      <header className="toolbar">
        <h1>AutoCV</h1>
        <nav>
          {screens.map(({ key, name }) => (
            <button key={key} type="button" aria-current={screen === key ? 'page' : undefined} onClick={() => open(key)}>{name}</button>
          ))}
        </nav>
      </header>
      {(notice || !saved) && (
        <p className="banner" role="alert">
          {saved ? notice : "L'enregistrement automatique a échoué. Vérifiez l'espace disque et n'éteignez pas AutoCV avant d'avoir exporté vos documents."}
        </p>
      )}

      {(screen === 'career' || screen === 'targets') && (
        <main className="workspace">
          <div className="editor" key={screen}>
            {screen === 'career' && (
              <>
                <div className="group">
                  <button type="button" onClick={() => replaceAll({ career: sampleCareer, targets: [sampleTarget] }, "Charger l'exemple")}>Charger l'exemple</button>
                  <button type="button" disabled={isEmpty} onClick={() => replaceAll({ career: emptyWorkspace().career, targets: [] }, 'Tout effacer')}>Tout effacer</button>
                </div>
                <p className="note">Notez ici tout votre parcours. Il reste sur cet ordinateur. Vous choisirez ensuite quoi montrer dans « Ciblages ».</p>
                <CareerForm career={career} onChange={(next) => update({ career: next })} />
              </>
            )}
            {screen === 'targets' && (
              <>
                <div className="group">
                  <button type="button" className={target ? undefined : 'primary'} onClick={() => addTarget(create.targets())}>Nouveau ciblage</button>
                  {target && <button type="button" onClick={() => addTarget({ ...target, id: newId() })}>Dupliquer</button>}
                  {target && <button type="button" className="danger" onClick={removeTarget}>Supprimer</button>}
                </div>
                {target ? (
                  <>
                    <Select label="Ciblage" value={target.id} options={targets.map((item) => ({ value: item.id, label: targetName(item) }))} onChange={setTargetId} />
                    <TargetEditor key={target.id} career={career} target={target} tab={tab} onTab={(next) => { setStatus(''); setTab(next); }} onChange={setTarget} />
                  </>
                ) : (
                  <p className="empty-state">Créez un ciblage pour chaque annonce ou type de poste. Vous y choisirez les éléments de votre carrière à montrer, puis vous obtiendrez le CV et la lettre.</p>
                )}
              </>
            )}
          </div>
          {(screen === 'career' || target) && (
            <div className="preview">
              <div className="preview-bar">
                <Select
                  label="Thème"
                  value={theme.id}
                  options={themes.map(({ id, name }) => ({ value: id, label: name }))}
                  onChange={(id) => (screen === 'targets' ? setTarget({ theme: id }) : update({ theme: id }))}
                />
                <div className="group">
                  <button type="button" onClick={() => exportAs('html')}>{isLetter ? 'Lettre en HTML' : 'CV en HTML'}</button>
                  <button type="button" className="primary" onClick={() => exportAs('pdf')}>{isLetter ? 'Lettre en PDF' : 'CV en PDF'}</button>
                </div>
              </div>
              <p className="note" role="status">{status}</p>
              <Preview page={page} title={isLetter ? 'Aperçu de la lettre' : 'Aperçu du CV'} />
            </div>
          )}
        </main>
      )}
      {screen === 'site' && <SiteScreen career={career} targets={targets} themes={themes} />}
      {screen === 'themes' && (
        <main className="scroll">
          <ThemesView
            career={career}
            themes={themes}
            current={themeOf(workspace.theme).id}
            onChoose={(id) => update({ theme: id })}
            onThemesChange={async () => setThemes(await listThemes())}
          />
        </main>
      )}
      {screen === 'plugins' && (
        <main className="scroll">
          <PluginsView
            installed={plugins}
            disabled={disabledPlugins}
            onDisabledChange={(next) => update({ disabledPlugins: next })}
            onInstalledChange={async () => setPlugins(await window.desktop.listPackages('plugin'))}
          />
        </main>
      )}
      {builtIn && pluginData && <main className="scroll"><builtIn.Screen key={screen} host={host} {...pluginData} /></main>}
      {installed && <main className="plugin"><PluginFrame key={`${installed.id} ${installed.version}`} plugin={installed} host={host} /></main>}
    </>
  );
}
