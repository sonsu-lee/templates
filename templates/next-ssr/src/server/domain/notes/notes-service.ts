import type { CreateNote } from '@/shared/notes';

import { AppError } from '../../errors';
import type { NotesRepository } from '../../infra/db/notes-repository';

export function createNotesService(repository: NotesRepository) {
  return {
    list: async () => repository.list(),

    create: async (input: CreateNote) => {
      const note = await repository.insert(input);
      if (note === undefined) {
        throw new AppError('CONFLICT', 'A note with this title already exists.');
      }
      return note;
    },
  };
}

export type NotesService = ReturnType<typeof createNotesService>;
