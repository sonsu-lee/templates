import { readConfig } from './config';
import { createNotesService } from './domain/notes/notes-service';
import { createApp, type AppType } from './http/app';
import { openDatabase } from './infra/db/client';
import { createNotesRepository } from './infra/db/notes-repository';

/** Puts the API together with its database. `env` holds the environment variables. */
export function createApi(env: Record<string, string | undefined>): AppType {
  const db = openDatabase(readConfig(env).DATABASE_URL);
  return createApp({
    notes: createNotesService(createNotesRepository(db)),
  });
}
