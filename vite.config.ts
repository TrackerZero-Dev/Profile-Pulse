
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

const vercelRewritesPlugin = () => ({
  name: 'vercel-rewrites',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      try {
        const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        const pathname = urlObj.pathname.replace(/\/$/, '');
        
        if (pathname === '/pulse') req.url = '/pulse.html' + urlObj.search;
        else if (pathname === '/markdown') req.url = '/markdown.html' + urlObj.search;
        else if (pathname === '/wrapped') req.url = '/wrapped.html' + urlObj.search;
        else if (pathname === '/settings') req.url = '/settings.html' + urlObj.search;
        else if (pathname === '/privacy') req.url = '/privacy.html' + urlObj.search;
        else if (pathname === '/terms') req.url = '/terms.html' + urlObj.search;
      } catch (e) {}
      next();
    });
  }
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), vercelRewritesPlugin()],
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
