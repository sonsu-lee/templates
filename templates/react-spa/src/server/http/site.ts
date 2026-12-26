import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { compress } from 'hono/compress';

import type { AppType } from './app';

/** The API, and the screens that `vite build` wrote to `root`. */
export function createSite(api: Pick<AppType, 'fetch'>, root: string) {
  const send = (cacheControl: string, options: { path?: string } = {}) =>
    serveStatic({
      root,
      ...options,
      onFound: (_path, c) => {
        c.header('Cache-Control', cacheControl);
      },
    });

  return (
    new Hono()
      .use(compress())
      .all('/api/*', async (c) => api.fetch(c.req.raw))
      // The name of a file here changes with its content.
      .use('/assets/*', send('public, max-age=31536000, immutable'))
      // A file of an older build. Without this, a page would arrive in its place.
      .all('/assets/*', (c) => c.notFound())
      // The browser asks again every time, so it gets the new page after a deployment.
      .use(send('no-cache'))
      // Any other address is a screen. The router in the browser picks it.
      .get('*', send('no-cache', { path: 'index.html' }))
  );
}
