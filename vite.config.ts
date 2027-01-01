import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs, because Electron loads the build from disk.
  base: './',
  plugins: [react()],
  // Vitest empties CSS files by default, but the HTML export embeds one.
  test: { css: true },
});
