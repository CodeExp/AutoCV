import { useEffect, useRef } from 'react';
import type { InstalledPlugin, PluginHost, View } from './api';

const VIEWS: View['name'][] = ['career', 'targets', 'themes'];

/** The only functions that a message from an installed plugin can reach. */
const methods: Record<string, (host: PluginHost, args: unknown[]) => unknown> = {
  'storage.load': (host) => host.storage.load(),
  'storage.save': (host, [value]) => host.storage.save(value),
  getResume: (host) => host.getResume(),
  getTargets: (host) => host.getTargets(),
  openView: (host, [view]) => {
    const { name, targetId } = (view ?? {}) as { name: View['name']; targetId?: unknown };
    if (!VIEWS.includes(name)) throw new Error('Unknown view');
    host.openView(name === 'targets' && typeof targetId === 'string' ? { name, targetId } : { name });
  },
};

/**
 * An installed plugin runs here, away from the application: the sandbox gives its page no access
 * to AutoCV, to files or to other plugins, and electron/main.cjs limits its network.
 */
export function PluginFrame({ plugin, host }: { plugin: InstalledPlugin; host: PluginHost }) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const send = (message: object) => frameRef.current?.contentWindow?.postMessage(message, '*');
    const receive = async ({ source, data }: MessageEvent) => {
      if (!source || source !== frameRef.current?.contentWindow || data?.autocv !== 'call') return;
      const { id, method, args } = data;
      try {
        if (!Object.hasOwn(methods, method)) throw new Error(`Unknown function "${method}"`);
        send({ autocv: 'result', id, value: await methods[method](host, Array.isArray(args) ? args : []) });
      } catch (error) {
        send({ autocv: 'result', id, error: error instanceof Error ? error.message : 'Error' });
      }
    };
    window.addEventListener('message', receive);
    const stops = [
      host.on('change', () => send({ autocv: 'event', event: 'change' })),
      host.on('export', (detail) => send({ autocv: 'event', event: 'export', detail })),
    ];
    return () => {
      window.removeEventListener('message', receive);
      stops.forEach((stop) => stop());
    };
  }, [host]);

  return (
    <iframe
      ref={frameRef}
      className="plugin-frame"
      title={plugin.name}
      sandbox="allow-scripts allow-forms"
      src={`autocv-plugin://${plugin.id}/${plugin.page}`}
    />
  );
}
