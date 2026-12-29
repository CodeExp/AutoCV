import { useState } from 'react';
import type { Career } from './career';
import { cvPage, pageHtml } from './document';
import { toResume } from './resume';
import { sampleCareer } from './sample';
import type { Theme } from './theme';

export function ThemesView({ career, themes, current, onChoose, onThemesChange }: {
  career: Career;
  themes: Theme[];
  current: string;
  onChoose: (id: string) => void;
  onThemesChange: () => Promise<void>;
}) {
  const [status, setStatus] = useState('');
  const resume = toResume(career.basics.name.trim() ? career : sampleCareer);
  const install = async () => {
    setStatus('');
    const result = await window.desktop.installPackage('theme');
    if (!result) return;
    if (result.error !== undefined) return setStatus(result.error);
    await onThemesChange();
    setStatus('Thème installé.');
  };
  const remove = async (theme: Theme) => {
    if (!(await window.desktop.confirm(`Le thème « ${theme.name} » sera désinstallé.`, 'Désinstaller'))) return;
    await window.desktop.removePackage('theme', theme.id);
    await onThemesChange();
  };

  return (
    <div className="page-view">
      <div className="view-heading">
        <h2>Thèmes</h2>
        <button type="button" onClick={install}>Installer un thème (ZIP)</button>
      </div>
      <p className="note">Un thème habille le CV, la lettre et le site avec les mêmes couleurs et les mêmes polices. Chaque ciblage peut avoir le sien.</p>
      <p className="note" role="status">{status}</p>
      <ul className="cards">
        {themes.map((theme) => (
          <li key={theme.id} className="card">
            <div className="miniature">
              <iframe title={`Aperçu du thème ${theme.name}`} tabIndex={-1} sandbox="" scrolling="no" srcDoc={pageHtml(cvPage(resume, theme))} />
            </div>
            <h3>{theme.name}</h3>
            <p>{theme.description}</p>
            <p className="hint">{theme.builtIn ? 'Fourni avec AutoCV' : [theme.author, theme.version && `version ${theme.version}`].filter(Boolean).join(', ')}</p>
            <div className="item-actions">
              <button type="button" aria-pressed={theme.id === current} disabled={theme.id === current} onClick={() => onChoose(theme.id)}>
                {theme.id === current ? 'Thème par défaut' : 'Utiliser par défaut'}
              </button>
              {!theme.builtIn && <button type="button" className="danger" onClick={() => remove(theme)}>Désinstaller</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
