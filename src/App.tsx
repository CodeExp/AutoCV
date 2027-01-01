import { useEffect, useState } from 'react';
import { type Cv, emptyCv } from './cv';
import { CvForm } from './CvForm';
import { cvFileName, renderCvHtml } from './exportCv';
import { Preview } from './Preview';
import { sampleCv } from './sampleCv';
import { loadCv, saveCv } from './storage';

export function App() {
  const [cv, setCv] = useState(loadCv);
  const [saved, setSaved] = useState(true);
  const [exportStatus, setExportStatus] = useState('');

  useEffect(() => setSaved(saveCv(cv)), [cv]);

  const isEmpty = JSON.stringify(cv) === JSON.stringify(emptyCv());
  const replaceCv = async (next: Cv, action: string) => {
    if (isEmpty || (await window.desktop.confirm('Le contenu actuel du CV sera effacé.', action))) setCv(next);
  };
  const exportAs = async (format: 'html' | 'pdf') => {
    setExportStatus('');
    try {
      const path = await window.desktop.exportFile(format, cvFileName(cv), renderCvHtml(cv));
      if (path) setExportStatus(`CV enregistré : ${path}`);
    } catch {
      setExportStatus("L'export a échoué. Si un fichier du même nom est ouvert, fermez-le ou choisissez un autre dossier.");
    }
  };

  return (
    <>
      <header className="toolbar">
        <h1>AutoCV</h1>
        <div className="group">
          <button type="button" onClick={() => replaceCv(sampleCv, "Charger l'exemple")}>Charger l'exemple</button>
          <button type="button" disabled={isEmpty} onClick={() => replaceCv(emptyCv(), 'Tout effacer')}>Tout effacer</button>
        </div>
        <div className="group exports">
          <button type="button" onClick={() => exportAs('html')}>Exporter en HTML</button>
          <button type="button" className="primary" onClick={() => exportAs('pdf')}>Exporter en PDF</button>
        </div>
      </header>
      <main className="workspace">
        <div className="editor">
          <p className="note" role="status">
            {saved
              ? "Votre CV est enregistré sur cet ordinateur et n'est envoyé nulle part."
              : "L'enregistrement automatique a échoué : exportez votre CV avant de fermer l'application."}
          </p>
          <CvForm cv={cv} onChange={setCv} />
        </div>
        <div className="preview">
          <p className="note" role="status">{exportStatus || 'Aperçu'}</p>
          <Preview cv={cv} />
        </div>
      </main>
    </>
  );
}
