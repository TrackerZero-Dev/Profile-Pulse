import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        pulse: resolve('pulse.html'),
        google_verification: resolve('google47cca274eccd6cc8.html'),
        robots: resolve('robots.txt'),
        sitemap: resolve('sitemap.xml'),
      },
    },
  },
});