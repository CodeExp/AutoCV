export {};

declare global {
  interface Window {
    /** Provided by electron/preload.cjs. */
    desktop: {
      exportFile(format: 'html' | 'pdf', fileName: string, html: string): Promise<string | null>;
      confirm(message: string, action: string): Promise<boolean>;
    };
  }
}
