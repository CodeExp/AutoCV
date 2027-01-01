import { useEffect, useRef, useState } from 'react';
import type { Cv } from './cv';
import { cvTitle, renderCvBody, renderCvHtml } from './exportCv';

export function Preview({ cv }: { cv: Cv }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // The page is loaded once; later edits only replace its body, which keeps the scroll position.
  const [initialHtml] = useState(() => renderCvHtml(cv));
  const [loads, setLoads] = useState(0);

  useEffect(() => {
    const page = frameRef.current?.contentDocument;
    if (!loads || !page) return;
    page.title = cvTitle(cv);
    page.body.innerHTML = renderCvBody(cv);
  }, [cv, loads]);

  return (
    <iframe
      ref={frameRef}
      title="Aperçu du CV"
      // No allow-scripts: nothing typed in the form can run code.
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      srcDoc={initialHtml}
      onLoad={() => setLoads((count) => count + 1)}
    />
  );
}
