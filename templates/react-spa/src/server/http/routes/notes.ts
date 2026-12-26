import { Hono } from 'hono';

import { createNoteSchema } from '@/shared/notes';

import type { NotesService } from '../../domain/notes/notes-service';
import { validate } from '../validate';

export function notesRoutes(notes: NotesService) {
  return new Hono()
    .get('/', async (c) => c.json(await notes.list()))
    .post('/', validate('json', createNoteSchema), async (c) => {
      const note = await notes.create(c.req.valid('json'));
      return c.json(note, 201);
    });
}
