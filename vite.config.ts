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
      // SPA fallback for static hosts without rewrites (GitHub Pages):
      // serve the app shell for deep links so refreshing a route loads
      // the app instead of a 404 page. Cloudflare Pages uses
      // public/_redirects instead; this file is harmless there.
      name: 'spa-404-fallback',
      closeBundle() {
        copyFileSync(path.resolve(__dirname, 'dist/index.html'), path.resolve(__dirname, 'dist/404.html'));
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
