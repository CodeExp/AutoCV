import type { Career, Target } from '../career';
import { toResume } from '../resume';
import type { ExportEvent, Permission, PluginHost, PluginTarget, View } from './api';

type Events = { change: () => void; export: (event: ExportEvent) => void };

/** Tells the open plugins what happens in the application. */
export class PluginEvents {
  private listeners: { [E in keyof Events]: Set<Events[E]> } = { change: new Set(), export: new Set() };

  on<E extends keyof Events>(event: E, listener: Events[E]): () => void {
    this.listeners[event].add(listener);
    return () => void this.listeners[event].delete(listener);
  }
  changed() {
    this.listeners.change.forEach((listener) => listener());
  }
  exported(event: ExportEvent) {
    this.listeners.export.forEach((listener) => listener(event));
  }
}

export const toPluginTarget = ({ id, kind, title, company, url, description }: Target): PluginTarget =>
  ({ id, kind, title, company, url, description });

export function createHost({ dataKey, permissions, events, read, openView }: {
  /** Names the plugin's data file: "built-in-<id>" or "installed-<id>". */
  dataKey: string;
  permissions: Permission[];
  events: PluginEvents;
  read: () => { career: Career; targets: Target[] };
  openView: (view: View) => void;
}): PluginHost {
  const check = (permission: Permission) => {
    if (!permissions.includes(permission)) throw new Error(`This plugin did not ask for "${permission}"`);
  };
  return {
    storage: {
      load: () => window.desktop.loadPluginData(dataKey),
      save: (value) => window.desktop.savePluginData(dataKey, value),
    },
    getResume: async () => {
      check('career:read');
      return toResume(read().career);
    },
    getTargets: async () => {
      check('targets:read');
      return read().targets.map(toPluginTarget);
    },
    on: (event: keyof Events, listener: Events[keyof Events]) => events.on(event, listener as () => void),
    openView,
  };
}
