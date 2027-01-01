import type { InstalledPlugin } from './plugins/api';
import type { SiteDesktop } from './site/desktop';
import type { Theme } from './theme';

type PackageKinds = { theme: Theme; plugin: InstalledPlugin };

declare global {
  interface Window {
    /** Provided by electron/preload.cjs. */
    desktop: {
      exportFile(format: 'html' | 'pdf', fileName: string, html: string): Promise<string | null>;
      renderPdf(html: string): Promise<Uint8Array>;
      confirm(message: string, action: string): Promise<boolean>;
      /** `backup` is the path where an unreadable file was kept. */
      loadWorkspace(): Promise<{ value: unknown; backup?: string }>;
      /** Returns false when nothing was written, for example on a full disk. */
      saveWorkspace(workspace: unknown): boolean;
      listPackages<K extends keyof PackageKinds>(kind: K): Promise<PackageKinds[K][]>;
      /** Asks for a ZIP file. Null when the user cancels. */
      installPackage(kind: keyof PackageKinds): Promise<{ id: string; error?: undefined } | { error: string } | null>;
      removePackage(kind: keyof PackageKinds, id: string): Promise<void>;
      loadPluginData(key: string): Promise<unknown>;
      savePluginData(key: string, value: unknown): Promise<void>;
      site: SiteDesktop;
    };
  }
}
