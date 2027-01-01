import type { Career, Target } from '../career';
import { toResume } from '../resume';
import type { Permission, PluginHost, PluginTarget, View } from './api';

/** Tells the open plugin that the career or the targets changed. */
export class PluginEvents {
  private listeners = new Set<() => void>();

  on(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }
  changed() {
    this.listeners.forEach((listener) => listener());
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
    on: (_event, listener) => events.on(listener),
    openView,
  };
}
