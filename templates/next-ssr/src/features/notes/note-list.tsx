import * as stylex from '@stylexjs/stylex';

import type { Note } from '@/shared/notes';

const styles = stylex.create({
  list: { display: 'grid', gap: 8, margin: 0, padding: 0, listStyle: 'none' },
  item: {
    padding: 16,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'lightgray',
    borderRadius: 8,
    // A long address would make the page wider than the screen of a phone.
    overflowWrap: 'anywhere',
  },
});

export function NoteList({ notes }: { notes: readonly Note[] }) {
  if (notes.length === 0) {
    return <p>No notes yet.</p>;
  }
  return (
    <ul {...stylex.props(styles.list)}>
      {notes.map((note) => (
        <li key={note.id} {...stylex.props(styles.item)}>
          {note.title}
        </li>
      ))}
    </ul>
  );
}
