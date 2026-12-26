import { and, desc, eq } from 'drizzle-orm';

import type { CreateNote } from '@/shared/notes';

import type { Database } from './client';
import { notes, type NoteRow } from './schema';

export function createNotesRepository(db: Database) {
  return {
    list: async (): Promise<NoteRow[]> => db.select().from(notes).orderBy(desc(notes.createdAt)),

    /**
     * Saves a note once, however often its request arrives. Returns `undefined` if another note
     * already has the title or the id.
     */
    insert: async (input: CreateNote): Promise<NoteRow | undefined> => {
      const [created] = await db.insert(notes).values(input).onConflictDoNothing().returning();
      if (created !== undefined) {
        return created;
      }
      const [saved] = await db
        .select()
        .from(notes)
        .where(and(eq(notes.id, input.id), eq(notes.title, input.title)));
      return saved;
    },
  };
}

export type NotesRepository = ReturnType<typeof createNotesRepository>;
