import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { copyFileSync } from 'fs';

// Base path: '/' by default (Cloudflare Pages custom domain + local dev).
// Set VITE_BASE_PATH=/dashboard/ for the legacy GitHub Pages deployment.
const basePath = process.env.VITE_BASE_PATH || '/';

export default defineConfig(() => ({
  plugins: [
    react(),
    {
      // SPA fallback for the legacy GitHub Pages build only: serve the
      // app shell for deep links so refreshing a route loads the app
      // instead of a 404 page. Cloudflare Pages (root base) must NOT get
      // a 404.html: it would shadow public/_redirects and deep links
      // would return the shell with a 404 status instead of 200.
      name: 'spa-404-fallback',
      closeBundle() {
        if (basePath === '/dashboard/') {
          copyFileSync(path.resolve(__dirname, 'dist/index.html'), path.resolve(__dirname, 'dist/404.html'));
        }
      },
    },
  ],
  base: basePath,
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
    host: true,
  },
}));
