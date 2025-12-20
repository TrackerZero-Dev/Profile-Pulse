
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve('.'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        pulse: resolve('pulse.html'),
        markdown: resolve('markdown.html'),
        wrapped: resolve('wrapped.html'),
        settings: resolve('settings.html'),
        privacy: resolve('privacy.html'),
        terms: resolve('terms.html'),
      },
    },
  },
});
