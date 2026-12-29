import type { ComponentType } from 'react';
import type { Resume } from '../resume';

export type Permission = 'career:read' | 'targets:read';

/** What a plugin may know of a target. Same names as the job schema of JSON Resume. */
export interface PluginTarget {
  id: string;
  kind: 'ad' | 'search';
  title: string;
  company: string;
  url: string;
  description: string;
}

export interface ExportEvent {
  document: 'cv' | 'letter';
  format: 'pdf' | 'html';
  /** Absent when the whole career was exported. */
  targetId?: string;
}

export type View = { name: 'career' } | { name: 'targets'; targetId?: string } | { name: 'themes' };

/**
 * What the application offers to a plugin, whether it is delivered with AutoCV (a React screen)
 * or installed (a page in an isolated frame, where the same functions are in `window.autocv`).
 */
export interface PluginHost {
  /** One JSON document per plugin, on this computer only. `save` rejects when nothing was written. */
  storage: {
    load(): Promise<unknown>;
    save(value: unknown): Promise<void>;
  };
  /** The whole career. Needs "career:read". */
  getResume(): Promise<Resume>;
  /** Needs "targets:read". */
  getTargets(): Promise<PluginTarget[]>;
  /** "change": the career or the targets changed. Returns a function that stops listening. */
  on(event: 'change', listener: () => void): () => void;
  on(event: 'export', listener: (event: ExportEvent) => void): () => void;
  openView(view: View): void;
}

/** Screen of a plugin delivered with AutoCV. `resume` and `targets` are refreshed when they change. */
export type PluginScreen = ComponentType<{ host: PluginHost; resume: Resume; targets: PluginTarget[] }>;

export interface PluginInfo {
  id: string;
  /** Also the label of the navigation entry. */
  name: string;
  version: string;
  author: string;
  description: string;
}

export interface BuiltInPlugin extends PluginInfo {
  Screen: PluginScreen;
}

/** plugin.json of an installed plugin. `page` is an HTML file of the package. */
export interface InstalledPlugin extends PluginInfo {
  page: string;
  permissions: Permission[];
  /** HTTPS origins that the plugin may contact, such as "https://api.example.com". */
  network: string[];
}
