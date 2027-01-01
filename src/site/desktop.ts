import type { SiteFile } from './build';

export interface FtpSettings { host: string; port: string; user: string; folder: string; secure: 'explicit' | 'implicit' | 'none' }
export interface GitSettings { repository: string; branch: string; folder: string }
export interface FolderSettings { folder: string }

/** Where the site goes. Passwords are never part of it. */
export interface Publishing {
  method: 'ftp' | 'git' | 'folder';
  ftp: FtpSettings;
  git: GitSettings;
  folder: FolderSettings;
}

export const defaultPublishing = (): Publishing => ({
  method: 'git',
  ftp: { host: '', port: '', user: '', folder: '', secure: 'explicit' },
  git: { repository: '', branch: '', folder: '' },
  folder: { folder: '' },
});

export function readPublishing(value: unknown): Publishing {
  const source = (value ?? {}) as Record<string, unknown>;
  const base = defaultPublishing();
  const read = <T extends object>(initial: T, item: unknown): T => {
    const from = (item ?? {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(initial).map(([key, text]) =>
      [key, typeof from[key] === 'string' ? from[key] : text])) as T;
  };
  return {
    method: source.method === 'ftp' || source.method === 'folder' ? source.method : 'git',
    ftp: read(base.ftp, source.ftp), git: read(base.git, source.git), folder: read(base.folder, source.folder),
  };
}

export interface PublishOptions { password?: string; keep?: boolean; overwrite?: boolean; createRepository?: boolean }

export type PublishResult =
  | { ok: true; uploaded: number; deleted: number; url?: string; folder?: string; notes: { text: string; url?: string }[] }
  | { ok: false; code: string; message: string; details?: unknown };

export type Progress = { step: string } | { done: number; total: number; path: string };

/** Provided by electron/preload.cjs as `window.desktop.site`. */
export interface SiteDesktop {
  /** `backup` is the path where an unreadable file was kept. */
  load(): Promise<{ value: unknown; backup?: string }>;
  save(value: unknown): Promise<void>;
  /** Replaces what the preview frame shows. */
  preview(files: SiteFile[]): Promise<void>;
  chooseFolder(): Promise<string | null>;
  hasSecret(method: string, settings: object): Promise<{ kept: boolean; canKeep: boolean }>;
  forgetSecret(method: string, settings: object): Promise<void>;
  publish(method: string, settings: object, files: SiteFile[], options: PublishOptions): Promise<PublishResult>;
  /** Returns a function that stops listening. */
  onProgress(listener: (progress: Progress) => void): () => void;
}
