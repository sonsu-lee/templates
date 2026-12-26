import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { timeout } from 'hono/timeout';

import type { NotesService } from '../domain/notes/notes-service';
import { handleError, handleNotFound } from './errors';
import { notesRoutes } from './routes/notes';

const MAX_BODY_BYTES = 1024 * 1024;
/** Without this limit, a request waits for as long as the database does not answer. */
const MAX_REQUEST_MS = 10_000;

interface Services {
  notes: NotesService;
}

// Register routes in this one chain. Each call adds its types, and AppType carries them to the
// client in src/api.
export function createApp({ notes }: Services) {
  return new Hono()
    .basePath('/api')
    .use(timeout(MAX_REQUEST_MS))
    .use(bodyLimit({ maxSize: MAX_BODY_BYTES }))
    .get('/health', (c) => c.json({ ok: true }))
    .route('/notes', notesRoutes(notes))
    .notFound(handleNotFound)
    .onError(handleError);
}

export type AppType = ReturnType<typeof createApp>;
