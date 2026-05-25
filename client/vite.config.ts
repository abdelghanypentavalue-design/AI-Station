import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Silences 404s from stale vite-plugin-pwa service workers cached in the browser */
function stalePwaCleanup(): Plugin {
  return {
    name: 'stale-pwa-cleanup',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';
        if (
          url.includes('vite-plugin-pwa') ||
          url.includes('dev-sw.js') ||
          url.includes('workbox-') ||
          url === '/sw.js' ||
          url.startsWith('/sw.js?')
        ) {
          res.statusCode = 204;
          res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, '..'), '');

  return {
    envDir: '..',
    plugins: [react(), stalePwaCleanup()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
        '/socket.io': {
          target: 'http://localhost:3001',
          changeOrigin: true,
          ws: true,
        },
      },
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three', '@react-three/fiber', '@react-three/drei'],
            motion: ['framer-motion', 'gsap'],
          },
        },
      },
    },
  };
});
