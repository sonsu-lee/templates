import { z } from 'zod';

export const NOTE_TITLE_MAX = 80;

/** What a client sends to create a note. The messages are shown to the user. */
export const createNoteSchema = z.object({
  /** Made by the client for each draft, so a request that is sent twice creates one note. */
  id: z.uuid(),
  title: z
    .string('Enter a title.')
    .trim()
    .min(1, 'Enter a title.')
    .max(NOTE_TITLE_MAX, `A title can have up to ${NOTE_TITLE_MAX} characters.`),
});

export type CreateNote = z.infer<typeof createNoteSchema>;

/** The part of a note that the user fills in. */
export type NoteDraft = Omit<CreateNote, 'id'>;

/** A note as the API returns it. */
export interface Note {
  id: string;
  title: string;
  createdAt: string;
}
