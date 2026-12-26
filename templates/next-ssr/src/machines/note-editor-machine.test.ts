import { expect, test } from 'vitest';
import { createActor, fromPromise, waitFor } from 'xstate';

import type { CreateNote } from '@/shared/notes';

import { noteEditorMachine } from './note-editor-machine';

function start(save: (input: CreateNote) => Promise<unknown>) {
  const machine = noteEditorMachine.provide({
    actors: { save: fromPromise(async ({ input }) => save(input)) },
  });
  const editor = createActor(machine).start();
  editor.send({ type: 'EDITOR.OPEN' });
  editor.send({ type: 'DRAFT.CHANGE', draft: { title: 'Groceries' } });
  return editor;
}

test('saves the draft once and closes', async () => {
  const saved: CreateNote[] = [];
  const editor = start((input) => Promise.resolve(saved.push(input)));

  editor.send({ type: 'DRAFT.SUBMIT' });
  editor.send({ type: 'DRAFT.SUBMIT' });
  await waitFor(editor, (state) => state.matches('closed'));

  expect(saved.map((note) => note.title)).toEqual(['Groceries']);
});

test('keeps the draft and shows the reason when saving fails', async () => {
  const editor = start(() => Promise.reject(new Error('A note with this title already exists.')));

  editor.send({ type: 'DRAFT.SUBMIT' });
  const state = await waitFor(editor, (snapshot) => snapshot.matches('editing'));

  expect(state.context).toMatchObject({
    draft: { title: 'Groceries' },
    error: 'A note with this title already exists.',
  });
});

test('keeps the id until the draft changes', async () => {
  const ids: string[] = [];
  const editor = start((input) => {
    ids.push(input.id);
    return Promise.reject(new Error('Could not save.'));
  });
  const save = async () => {
    editor.send({ type: 'DRAFT.SUBMIT' });
    await waitFor(editor, (state) => state.matches('editing'));
  };

  await save();
  await save();
  editor.send({ type: 'DRAFT.CHANGE', draft: { title: 'Laundry' } });
  await save();

  expect(ids[1]).toBe(ids[0]);
  expect(ids[2]).not.toBe(ids[0]);
});

test('starts empty when opened again', () => {
  const editor = start(() => Promise.resolve());

  editor.send({ type: 'EDITOR.CLOSE' });
  editor.send({ type: 'EDITOR.OPEN' });

  expect(editor.getSnapshot().context.draft).toEqual({ title: '' });
});
