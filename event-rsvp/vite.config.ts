import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodeRequire = createRequire(import.meta.url);

// Mount the Express API router on Vite's own Connect middleware stack so
// /api is served on the same port as the React preview — no second server,
// no proxy, and no dependency on a built dist directory.
function expressApiPlugin(): Plugin {
  return {
    name: 'express-api-middleware',
    configureServer(server: ViteDevServer) {
      const { api } = nodeRequire('./server/api.cjs') as {
        api: import('express').Express;
      };

      // Connect strips the /api mount prefix before handing off the request.
      // The mounted Express app decorates the raw response with res.json(),
      // res.status(), and the other helpers used by the API routes.
      server.middlewares.use('/api', api);
    },
  };
}

export default defineConfig({
  plugins: [react(), expressApiPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
