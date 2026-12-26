import { randomUUID } from 'node:crypto';

import { Hono } from 'hono';
import { expect, test } from 'vitest';

import { createNotesService } from '../../domain/notes/notes-service';
import type { NotesRepository } from '../../infra/db/notes-repository';
import type { NoteRow } from '../../infra/db/schema';
import { handleError } from '../errors';
import { notesRoutes } from './notes';

/** Keeps notes in memory with the same unique columns as the table. */
function createMemoryRepository(): NotesRepository {
  const rows: NoteRow[] = [];
  return {
    list: async () => rows,
    insert: async (input) => {
      if (!rows.some((row) => row.id === input.id || row.title === input.title)) {
        rows.push({ ...input, createdAt: new Date() });
      }
      return rows.find((row) => row.id === input.id && row.title === input.title);
    },
  };
}

function setUp() {
  const app = new Hono()
    .route('/notes', notesRoutes(createNotesService(createMemoryRepository())))
    .onError(handleError);
  const createNote = async (title: string, id: string = randomUUID()) =>
    app.request('/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, title }),
    });
  const listTitles = async () => {
    const response = await app.request('/notes');
    const notes: NoteRow[] = await response.json();
    return notes.map((note) => note.title);
  };
  return { createNote, listTitles };
}

test('lists a created note', async () => {
  const { createNote, listTitles } = setUp();

  const response = await createNote('  Groceries ');

  expect(response.status).toBe(201);
  expect(await listTitles()).toEqual(['Groceries']);
});

test('creates one note when the same request arrives twice', async () => {
  const { createNote, listTitles } = setUp();
  const id = randomUUID();
  await createNote('Groceries', id);

  const response = await createNote('Groceries', id);

  expect(response.status).toBe(201);
  expect(await listTitles()).toEqual(['Groceries']);
});

test('rejects a title that is already taken', async () => {
  const { createNote } = setUp();
  await createNote('Groceries');

  const response = await createNote('Groceries');

  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({ error: { code: 'CONFLICT' } });
});

test('rejects an empty title', async () => {
  const { createNote } = setUp();

  const response = await createNote('   ');

  expect(response.status).toBe(400);
});
