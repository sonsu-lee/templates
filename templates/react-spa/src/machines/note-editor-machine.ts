import { assign, fromPromise, setup } from 'xstate';

import type { CreateNote, NoteDraft } from '@/shared/notes';

interface NoteEditorContext {
  /**
   * Belongs to the draft and not to one attempt to save it. When an answer gets lost and the user
   * saves again, the server recognizes the note that it already has.
   */
  id: string;
  draft: NoteDraft;
  error: string;
}

type NoteEditorEvent =
  | { type: 'EDITOR.OPEN' }
  | { type: 'EDITOR.CLOSE' }
  | { type: 'DRAFT.CHANGE'; draft: NoteDraft }
  | { type: 'DRAFT.SUBMIT' };

const types: { context?: NoteEditorContext; events?: NoteEditorEvent } = {};

function startDraft(draft: NoteDraft) {
  return { id: crypto.randomUUID(), draft };
}

function toMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Could not save.';
}

/** Closes after a note is saved, and stays open with the draft and the reason when it is not. */
export const noteEditorMachine = setup({
  types,
  actors: {
    // The screen provides the mutation, so the machine does not know how a note is saved.
    save: fromPromise<unknown, CreateNote>(() =>
      Promise.reject(new Error('Provide the `save` actor.')),
    ),
  },
}).createMachine({
  id: 'noteEditor',
  initial: 'closed',
  context: { id: '', draft: { title: '' }, error: '' },
  states: {
    closed: {
      on: {
        'EDITOR.OPEN': {
          target: 'editing',
          actions: assign(() => ({ ...startDraft({ title: '' }), error: '' })),
        },
      },
    },
    editing: {
      on: {
        'DRAFT.CHANGE': { actions: assign(({ event }) => startDraft(event.draft)) },
        'DRAFT.SUBMIT': { target: 'saving', actions: assign({ error: '' }) },
        'EDITOR.CLOSE': 'closed',
      },
    },
    saving: {
      invoke: {
        src: 'save',
        input: ({ context }) => ({ id: context.id, ...context.draft }),
        onDone: 'closed',
        onError: {
          target: 'editing',
          actions: assign({ error: ({ event }) => toMessage(event.error) }),
        },
      },
    },
  },
});
