import { useEffect, useRef, useState } from 'react';
import { type DocumentPage, pageHtml } from './document';

export function Preview({ page, title }: { page: DocumentPage; title: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // The page is loaded once; later edits only replace its content, which keeps the scroll position.
  const [initialHtml] = useState(() => pageHtml(page));
  const [loads, setLoads] = useState(0);

  useEffect(() => {
    const target = frameRef.current?.contentDocument;
    if (!loads || !target) return;
    target.title = page.title;
    const style = target.querySelector('style');
    if (style && style.textContent !== page.style) style.textContent = page.style;
    if (target.body.innerHTML !== page.body) target.body.innerHTML = page.body;
  }, [page.title, page.style, page.body, loads]);

  return (
    <iframe
      ref={frameRef}
      title={title}
      // No allow-scripts: nothing typed in the form can run code.
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      srcDoc={initialHtml}
      onLoad={() => setLoads((count) => count + 1)}
    />
  );
}
