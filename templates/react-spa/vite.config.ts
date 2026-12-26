import { getRequestListener } from '@hono/node-server';
import stylex from '@stylexjs/unplugin/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, isRunnableDevEnvironment, loadEnv, type Plugin } from 'vite';

type Server = typeof import('./src/server');

/** Answers /api with the code in src/server, so development needs only this one process. */
function api(): Plugin {
  return {
    name: 'api',
    configureServer({ config, environments: { ssr }, middlewares }) {
      if (!isRunnableDevEnvironment(ssr)) {
        throw new Error('src/server needs an environment that runs in this process.');
      }
      // The same .env files that Vite reads. Variables that are already set win.
      const env = loadEnv(config.mode, config.root, '');
      let loaded: { server: Server; api: ReturnType<Server['createApi']> } | undefined;

      const loadApi = async () => {
        // After an edit this is a new module, and the API is created again.
        const server = await ssr.runner.import<Server>('/src/server/index.ts');
        if (loaded?.server !== server) {
          loaded = { server, api: server.createApi(env) };
        }
        return loaded.api;
      };

      middlewares.use((request, response, next) => {
        if (request.url?.startsWith('/api/') !== true) {
          next();
          return;
        }
        loadApi()
          .then(async ({ fetch }) => getRequestListener(fetch)(request, response))
          .catch(next);
      });
    },
  };
}

export default defineConfig({
  // oxlint-disable-next-line typescript/no-unsafe-assignment -- StyleX types its plugin as any.
  plugins: [
    tanstackRouter({ autoCodeSplitting: true }),
    stylex({
      // For design tokens: lets a `*.stylex.ts` file be imported with `@/`.
      aliases: { '@/*': [`${import.meta.dirname}/src/*`] },
      useCSSLayers: true,
    }),
    react(),
    api(),
  ],
  resolve: { tsconfigPaths: true },
  server: { port: 3000 },
  // Libraries mark components with 'use client' for Next.js. It does nothing here.
  build: { rolldownOptions: { checks: { moduleLevelDirective: false } } },
});
