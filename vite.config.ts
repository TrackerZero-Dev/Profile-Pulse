
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'path';

const vercelRewritesPlugin = () => ({
  name: 'vercel-rewrites',
  configureServer(server: any) {
    server.middlewares.use(async (req: any, res: any, next: any) => {
      try {
        const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        const pathname = urlObj.pathname.replace(/\/$/, '');
        
        if (pathname === '/api/pulse') {
          // Dynamically import the api/pulse.ts handler
          // We need to use tsx or esbuild to run it, but since we are in Vite, we can use server.ssrLoadModule
          try {
            const module = await server.ssrLoadModule('/api/pulse.ts');
            
            // Convert Node.js req to Web Request
            const protocol = req.headers['x-forwarded-proto'] || 'http';
            const fullUrl = new URL(req.url, `${protocol}://${req.headers.host}`);
            
            const chunks = [];
            for await (const chunk of req) {
              chunks.push(chunk);
            }
            const body = chunks.length > 0 ? Buffer.concat(chunks) : null;
            
            const webReq = new Request(fullUrl.href, {
              method: req.method,
              headers: req.headers as HeadersInit,
              body: (req.method !== 'GET' && req.method !== 'HEAD') ? body : null,
            });
            
            const webRes = await module.default(webReq);
            
            res.statusCode = webRes.status;
            webRes.headers.forEach((value: string, key: string) => {
              res.setHeader(key, value);
            });
            
            if (webRes.body) {
              const reader = webRes.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                res.write(value);
              }
              res.end();
            } else {
              res.end();
            }
            return;
          } catch (err) {
            console.error('Error executing /api/pulse:', err);
            res.statusCode = 500;
            res.end('Internal Server Error');
            return;
          }
        }
      } catch (e) {}
      next();
    });
  }
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(), 
    vercelRewritesPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'masked-icon.svg'],
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
      },
      manifest: {
        name: 'Profile Pulse',
        short_name: 'ProfilePulse',
        description: 'The ultimate tool for Anilist profile customization.',
        theme_color: '#0b1622',
        background_color: '#0b1622',
        display: 'standalone',
        icons: [
          {
            src: 'favicon.svg',
            sizes: '192x192',
            type: 'image/svg+xml'
          },
          {
            src: 'favicon.svg',
            sizes: '512x512',
            type: 'image/svg+xml'
          }
        ]
      }
    })
  ],
  define: {
    ...(process.env.VITE_SUPABASE_URL ? { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(process.env.VITE_SUPABASE_URL) } : {}),
    ...(process.env.SUPABASE_URL ? { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(process.env.SUPABASE_URL) } : {}),
    ...(process.env.VITE_SUPABASE_ANON_KEY ? { 'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(process.env.VITE_SUPABASE_ANON_KEY) } : {}),
    ...(process.env.SUPABASE_ANON_KEY ? { 'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(process.env.SUPABASE_ANON_KEY) } : {}),
  },
  server: {
    proxy: {
      '/api/anilist': {
        target: 'https://graphql.anilist.co',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/anilist/, '')
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve('.'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
      },
    },
  },
});
