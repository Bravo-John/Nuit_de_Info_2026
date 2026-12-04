// vite.config.js
// base './' : le build fonctionne sur Netlify Drop comme sur GitHub Pages (sous-dossier).
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 700 },
});
