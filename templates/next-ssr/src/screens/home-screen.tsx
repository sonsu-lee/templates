'use client';

import * as stylex from '@stylexjs/stylex';
import { useQuery } from '@tanstack/react-query';
import { useMachine } from '@xstate/react';
import { Button } from 'react-aria-components';
import { fromPromise } from 'xstate';

import { classes, controls } from '@/features/common/styles';
import { NoteEditor } from '@/features/notes/note-editor';
import { NoteList } from '@/features/notes/note-list';
import { noteEditorMachine } from '@/machines/note-editor-machine';
import { notesQuery, useCreateNote } from '@/queries/notes';

const styles = stylex.create({
  page: { maxWidth: 640, marginInline: 'auto', padding: 24 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
});

export function HomeScreen() {
  const notes = useQuery(notesQuery());
  const { mutateAsync: createNote } = useCreateNote();
  const [editor, send] = useMachine(
    noteEditorMachine.provide({
      actors: { save: fromPromise(async ({ input }) => createNote(input)) },
    }),
  );

  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.header)}>
        <h1>Notes</h1>
        <Button
          onPress={() => {
            send({ type: 'EDITOR.OPEN' });
          }}
          className={classes(controls.button)}
        >
          New note
        </Button>
      </header>

      {notes.isPending && <p>Loading…</p>}
      {notes.isError && <p role="alert">{notes.error.message}</p>}
      {notes.data !== undefined && <NoteList notes={notes.data} />}

      <NoteEditor
        isOpen={!editor.matches('closed')}
        isSaving={editor.matches('saving')}
        draft={editor.context.draft}
        error={editor.context.error}
        onChange={(draft) => {
          send({ type: 'DRAFT.CHANGE', draft });
        }}
        onSubmit={() => {
          send({ type: 'DRAFT.SUBMIT' });
        }}
        onClose={() => {
          send({ type: 'EDITOR.CLOSE' });
        }}
      />
    </main>
  );
}
