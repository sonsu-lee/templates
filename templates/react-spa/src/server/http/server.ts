import { serve } from '@hono/node-server';
import type { Hono } from 'hono';

/** Listens on the port. When the host stops the process, the requests in progress finish first. */
export function startServer(app: Pick<Hono, 'fetch'>, port: number): void {
  const server = serve({ fetch: app.fetch, port }, (address) => {
    console.log(`http://localhost:${address.port}`);
  });
  process.once('SIGTERM', () => {
    // Open database connections would keep the process running.
    server.close(() => process.exit());
  });
}
