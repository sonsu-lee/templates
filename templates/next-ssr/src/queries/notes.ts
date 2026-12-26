import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { client, request, type Api } from '@/api/client';
import type { CreateNote } from '@/shared/notes';

/** Every note. A server component passes its own client. */
export function notesQuery(api: Api = client) {
  return queryOptions({
    queryKey: ['notes'],
    queryFn: async ({ signal }) => request(api.notes.$get({}, { init: { signal } })),
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  const readListAgain = async () => {
    const list = { queryKey: notesQuery().queryKey };
    // A list that is still on its way may lack the note. Invalidating only replaces the read of a
    // list that is on the screen and has data.
    await queryClient.cancelQueries({
      ...list,
      predicate: (query) => query.state.data === undefined || !query.isActive(),
    });
    await queryClient.invalidateQueries(list);
  };
  return useMutation({
    mutationFn: async (input: CreateNote) => request(client.notes.$post({ json: input })),
    // The mutation stays pending until the list is up to date.
    onSuccess: readListAgain,
    // The title may belong to a note that the list does not show yet. The user gets the error at once.
    onError: () => {
      readListAgain().catch(() => undefined);
    },
  });
}
