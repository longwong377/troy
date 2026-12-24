import { defineConfig } from 'vite';

// Relative base: the build must run from any folder (GitHub Pages, an artifact, a zip on disk behind any static server).
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    modulePreload: false,
  },
  server: { hmr: false, host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
