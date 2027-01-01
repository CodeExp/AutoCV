import { useEffect, useId, useState } from 'react';
import { webUrl } from '../resume';
import { Field, Select } from '../fields';
import type { SiteFile } from './build';
import type { FtpSettings, GitSettings, Progress, Publishing, PublishOptions, PublishResult } from './desktop';

const METHODS: { id: Publishing['method']; name: string; text: string }[] = [
  { id: 'git', name: 'Dépôt git', text: 'Gratuit avec GitHub Pages, GitLab Pages ou Codeberg Pages.' },
  { id: 'ftp', name: 'Hébergement web (FTP)', text: 'Chez OVH, Free, o2switch ou tout autre hébergeur.' },
  { id: 'folder', name: 'Dossier de cet ordinateur', text: 'Pour envoyer le site vous-même.' },
];

const external = (href: string, label: string) => <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>;

const describe = (progress: Progress) => {
  if ('step' in progress) return `${progress.step}…`;
  return progress.path ? `${progress.done + 1} sur ${progress.total} : ${progress.path}` : 'Vérification…';
};

export function PublishForm({ publishing, onChange, baseUrl, onBaseUrl, hasName, build }: {
  publishing: Publishing;
  onChange: (next: Publishing) => void;
  baseUrl: string;
  onBaseUrl: (url: string) => void;
  hasName: boolean;
  build: () => Promise<SiteFile[]>;
}) {
  const name = useId();
  const { method, ftp, git, folder } = publishing;
  const target = publishing[method];
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(true);
  const [secret, setSecret] = useState({ kept: false, canKeep: false });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PublishResult>();

  const account = method === 'ftp' ? `${ftp.host} ${ftp.user}` : git.repository;
  const refreshSecret = () => window.desktop.site.hasSecret(method, target).then(setSecret, () => {});
  useEffect(() => {
    let current = true;
    window.desktop.site.hasSecret(method, target).then((next) => { if (current) setSecret(next); }, () => {});
    return () => { current = false; };
    // Only the account decides which password is used.
  }, [method, account]);
  useEffect(() => window.desktop.site.onProgress((progress) => setStatus(describe(progress))), []);

  const change = (next: Partial<Publishing>) => {
    setResult(undefined);
    onChange({ ...publishing, ...next });
  };
  const setFtp = (patch: Partial<FtpSettings>) => change({ ftp: { ...ftp, ...patch } });
  const setGit = (patch: Partial<GitSettings>) => change({ git: { ...git, ...patch } });

  const publish = async (options: PublishOptions = {}) => {
    setBusy(true);
    setResult(undefined);
    setStatus('Préparation du site…');
    try {
      const files = await build();
      let answer = await window.desktop.site.publish(method, target, files, { password, keep, ...options });
      if (!answer.ok && answer.code === 'CONFLICT') {
        const names = Array.isArray(answer.details) ? answer.details.slice(0, 5).join(', ') : '';
        if (await window.desktop.confirm(`${answer.message}\n\n${names}\n\nIls seront remplacés par votre site.`, 'Remplacer')) {
          return await publish({ ...options, overwrite: true });
        }
      } else if (!answer.ok && answer.code === 'NO_REPOSITORY' && answer.details === 'can-create') {
        if (await window.desktop.confirm(`${answer.message}\n\nAutoCV peut créer ce dépôt. Il sera public, comme le site.`, 'Créer le dépôt')) {
          return await publish({ ...options, createRepository: true });
        }
      }
      setResult(answer);
      if (answer.ok) {
        setPassword('');
        if (answer.url && !baseUrl.trim()) onBaseUrl(answer.url);
        refreshSecret();
      }
    } catch (error) {
      console.error(error);
      setResult({ ok: false, code: 'UNKNOWN', message: "Le site n'a pas pu être préparé. Rien n'a été envoyé." });
    } finally {
      setBusy(false);
      setStatus('');
    }
  };

  const secretField = (label: string, hint: React.ReactNode) => (
    <>
      <Field
        label={label}
        type="password"
        wide
        placeholder={secret.kept ? 'Enregistré' : undefined}
        hint={hint}
        value={password}
        onChange={(value) => { setResult(undefined); setPassword(value); }}
      />
      <div className="wide">
        {secret.canKeep ? (
          <label className="check">
            <input type="checkbox" checked={keep} onChange={(event) => setKeep(event.target.checked)} />
            Le retenir, chiffré, sur cet ordinateur
          </label>
        ) : <p className="hint">Il ne sera pas retenu : cet ordinateur n'a pas de coffre où le protéger.</p>}
        {secret.kept && (
          <button type="button" onClick={async () => { await window.desktop.site.forgetSecret(method, target); refreshSecret(); }}>
            Oublier celui qui est enregistré
          </button>
        )}
      </div>
    </>
  );

  const isGitHub = /github\.com/i.test(git.repository) || !git.repository.trim();
  const isReady = hasName && {
    ftp: ftp.host.trim() && ftp.user.trim() && (password || secret.kept),
    git: git.repository.trim() && (password || secret.kept),
    folder: folder.folder,
  }[method];

  return (
    <form onSubmit={(event) => { event.preventDefault(); if (isReady && !busy) publish(); }}>
      <fieldset disabled={busy}>
        <legend>Où mettre le site</legend>
        {METHODS.map(({ id, name: title, text }) => (
          <label className="check" key={id}>
            <input type="radio" name={name} checked={method === id} onChange={() => { setPassword(''); change({ method: id }); }} />
            <span><strong>{title}</strong><span className="hint">{text}</span></span>
          </label>
        ))}
      </fieldset>

      <fieldset disabled={busy}>
        <legend>Réglages</legend>
        <div className="fields">
          {method === 'git' && (
            <>
              <Field label="Adresse du dépôt" wide placeholder="https://github.com/nom/mon-site" value={git.repository} onChange={(repository) => setGit({ repository })} />
              {secretField("Jeton d'accès", isGitHub ? (
                <>
                  Un jeton remplace votre mot de passe. {external('https://github.com/settings/personal-access-tokens/new', 'Créez-le sur GitHub')} avec
                  les droits d'écriture « Contents », « Pages » et « Administration ». Pour qu'AutoCV crée aussi le dépôt, donnez-lui accès à tous vos dépôts.
                </>
              ) : "Un jeton remplace votre mot de passe. Créez-le dans les réglages de votre compte, avec le droit d'écrire dans le dépôt.")}
              <Field label="Branche" placeholder={isGitHub ? 'gh-pages' : 'pages'} hint="Vide : la branche habituelle." value={git.branch} onChange={(branch) => setGit({ branch })} />
              <Field label="Dossier" hint="Vide : la racine du site." value={git.folder} onChange={(value) => setGit({ folder: value })} />
            </>
          )}
          {method === 'ftp' && (
            <>
              <Field label="Serveur" placeholder="ftp.mon-hebergeur.fr" value={ftp.host} onChange={(host) => setFtp({ host })} />
              <Field label="Identifiant" value={ftp.user} onChange={(user) => setFtp({ user })} />
              {secretField('Mot de passe', undefined)}
              <Field label="Dossier" wide placeholder="www/cv" hint="Le dossier qui recevra le site. Il est créé s'il n'existe pas." value={ftp.folder} onChange={(value) => setFtp({ folder: value })} />
              <Select
                label="Connexion"
                value={ftp.secure}
                options={[
                  { value: 'explicit', label: 'Chiffrée (recommandée)' },
                  { value: 'implicit', label: 'Chiffrée, ancien mode (port 990)' },
                  { value: 'none', label: 'Non chiffrée' },
                ]}
                onChange={(secure) => setFtp({ secure: secure as FtpSettings['secure'] })}
              />
              <Field label="Port" placeholder={ftp.secure === 'implicit' ? '990' : '21'} value={ftp.port} onChange={(port) => setFtp({ port })} />
              {ftp.secure === 'none' && (
                <p className="hint error wide">Votre mot de passe circulera en clair. Ne choisissez ce mode que si votre hébergeur n'en propose pas d'autre.</p>
              )}
            </>
          )}
          {method === 'folder' && (
            <div className="wide">
              <button type="button" onClick={async () => {
                const chosen = await window.desktop.site.chooseFolder();
                if (chosen) change({ folder: { folder: chosen } });
              }}>Choisir un dossier</button>
              <p className="hint">{folder.folder || 'Aucun dossier choisi.'}</p>
            </div>
          )}
          <Field
            label="Adresse publique du site"
            wide
            placeholder="https://mon-site.fr"
            hint="Facultatif. Améliore le référencement et l'aperçu quand on partage un lien."
            error={baseUrl.trim() && !webUrl(baseUrl) ? "Cette adresse n'est pas valable." : undefined}
            value={baseUrl}
            onChange={onBaseUrl}
          />
        </div>
      </fieldset>

      <button type="submit" className="primary" disabled={!isReady || busy}>
        {method === 'folder' ? 'Écrire le site dans ce dossier' : 'Mettre le site en ligne'}
      </button>
      {!hasName && <p className="hint">Indiquez d'abord votre nom dans « Carrière ».</p>}
      <div role="status">
        {busy && <p className="note">{status}</p>}
        {result?.ok && (
          <div className="match">
            <p>
              <strong>{method === 'folder' ? 'Le site est dans le dossier choisi.' : 'Le site est envoyé.'}</strong>{' '}
              {result.uploaded + result.deleted ? `Fichiers envoyés : ${result.uploaded}, supprimés : ${result.deleted}.` : 'Rien n’avait changé.'}
            </p>
            {result.url && <p>{external(result.url, result.url)}</p>}
            {result.notes.map((note) => <p key={note.text}>{note.text} {note.url && external(note.url, 'Ouvrir la page')}</p>)}
          </div>
        )}
      </div>
      {result && !result.ok && <p className="error" role="alert">{result.message}</p>}
    </form>
  );
}
