import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { copyFileSync } from 'fs';

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    {
      // GitHub Pages SPA fallback: serve the app shell for deep links so
      // refreshing /dashboard/<route> loads the app instead of a 404 page.
      name: 'spa-404-fallback',
      closeBundle() {
        copyFileSync(path.resolve(__dirname, 'dist/index.html'), path.resolve(__dirname, 'dist/404.html'));
      },
    },
  ],
  base: command === 'build' ? '/dashboard/' : '/',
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
