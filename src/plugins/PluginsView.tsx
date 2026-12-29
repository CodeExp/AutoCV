import { useState } from 'react';
import type { InstalledPlugin } from './api';
import { builtInPlugins } from './index';

const RIGHTS = { 'career:read': 'lit votre carrière', 'targets:read': 'lit vos ciblages' };

export function PluginsView({ installed, disabled, onDisabledChange, onInstalledChange }: {
  installed: InstalledPlugin[];
  /** Data keys of the plugins turned off. */
  disabled: string[];
  onDisabledChange: (disabled: string[]) => void;
  onInstalledChange: () => Promise<void>;
}) {
  const [status, setStatus] = useState('');
  const install = async () => {
    setStatus('');
    const result = await window.desktop.installPackage('plugin');
    if (!result) return;
    if (result.error !== undefined) return setStatus(result.error);
    await onInstalledChange();
    setStatus('Extension installée. Elle a sa propre entrée dans le menu.');
  };
  const remove = async (plugin: InstalledPlugin) => {
    if (!(await window.desktop.confirm(`« ${plugin.name} » et ses données seront effacées.`, 'Désinstaller'))) return;
    await window.desktop.removePackage('plugin', plugin.id);
    onDisabledChange(disabled.filter((key) => key !== `installed-${plugin.id}`));
    await onInstalledChange();
  };
  const entries = [
    ...builtInPlugins.map((plugin) => ({ key: `built-in-${plugin.id}`, plugin, own: undefined })),
    ...installed.map((plugin) => ({ key: `installed-${plugin.id}`, plugin, own: plugin })),
  ];

  return (
    <div className="page-view">
      <div className="view-heading">
        <h2>Extensions</h2>
        <button type="button" onClick={install}>Installer une extension (ZIP)</button>
      </div>
      <p className="note">Une extension ajoute un écran à AutoCV. Elle ne voit que ce qui est indiqué ici.</p>
      <p className="note" role="status">{status}</p>
      {!entries.length && <p className="empty-state">Aucune extension pour le moment.</p>}
      <ul className="cards">
        {entries.map(({ key, plugin, own }) => {
          const rights = own
            ? [...own.permissions.map((name) => RIGHTS[name]), ...own.network.map((origin) => `communique avec ${origin}`)]
            : [];
          return (
            <li key={key} className="card">
              <h3>{plugin.name}</h3>
              <p>{plugin.description}</p>
              <p className="hint">
                {own ? [plugin.author, plugin.version && `version ${plugin.version}`].filter(Boolean).join(', ') : 'Fournie avec AutoCV'}
              </p>
              {own && <p className="hint">{rights.length ? `Cette extension ${rights.join(', ')}.` : 'Aucun accès à votre carrière ni à Internet.'}</p>}
              <div className="item-actions">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!disabled.includes(key)}
                    onChange={() => onDisabledChange(disabled.includes(key) ? disabled.filter((other) => other !== key) : [...disabled, key])}
                  />
                  Activée
                </label>
                {own && <button type="button" className="danger" onClick={() => remove(own)}>Désinstaller</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
