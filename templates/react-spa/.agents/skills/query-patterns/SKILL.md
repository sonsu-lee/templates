---
name: query-patterns
description: Fetch and mutate server data with TanStack Query. Use when defining query keys, infinite or paginated lists, conditional skipToken queries, error/404 UI states, cache invalidation, or pending mutation UI.
---

# Query patterns

Base example: `src/queries/notes.ts`. Apply these rules for cases the example does not cover.

## Choosing a query factory

| Use case | Factory / option | Key detail |
| --- | --- | --- |
| Single item or numbered pages | `queryOptions()` | Put page number in key and `String(page)` in request; add `placeholderData: keepPreviousData` |
| Load-more / cursor list | `infiniteQueryOptions()` | Flatten with `data.pages.flatMap((page) => page.items)`; prefetch with `queryClient.infiniteQuery()` |
| Dependent / optional input | `queryOptions()` + `skipToken` | Render loading via `isLoading` (not `isPending`, which stays true while disabled) |

## Queries

- Share a root key prefix across related queries so one invalidation refreshes all of them.

```ts
/** Every key about notes starts with this. */
const notesKey = ['notes'];

queryKey: [...notesKey, 'list', filter];
queryKey: [...notesKey, 'detail', id];
```

- Return `queryOptions()` from a factory function and call the same factory in both prefetching and screens.
- Make filter/ID arguments required; default arguments hide missing params and split cache keys.
- Wrap every `client` call in `request()` inside `queryFn` so non-2xx responses reject as `ApiError`.
- Validate route IDs before calling the Hono client (`page-patterns`); `param` values are not URL-encoded, so `../session` calls a different route.
- Debounce fresh non-empty searches by 300ms (abort-aware) so Korean/Japanese IME composition does not thrash requests, and dim stale lists with `isPlaceholderData` when reads are slow.

```ts
export function notesQuery(search: string) {
  return infiniteQueryOptions({
    queryKey: [...notesKey, 'list', search],
    queryFn: async ({ client: cache, queryKey, pageParam, signal }) => {
      if (search !== '' && cache.getQueryData(queryKey) === undefined) {
        // A pause in the typing. The next letter gives this search up before it is sent.
        await new Promise((resolve) => {
          setTimeout(resolve, 300);
        });
        signal.throwIfAborted();
      }
      return request(client.notes.$get({ query: { search, ...pageParam } }, { init: { signal } }));
    },
    initialPageParam: {},
    getNextPageParam: ({ items, hasMore }) => {
      const last = items.at(-1);
      if (!hasMore || last === undefined) {
        return undefined;
      }
      return { beforeTime: last.createdAt, beforeId: last.id };
    },
    placeholderData: keepPreviousData,
  });
}
```

```ts
export function noteQuery(id: string | undefined) {
  let queryFn: SkipToken | (() => Promise<Note>) = skipToken;
  if (id !== undefined) {
    queryFn = async () => request(client.notes[':id'].$get({ param: { id } }));
  }
  return queryOptions({ queryKey: [...notesKey, 'detail', id], queryFn });
}
```

## Rendering states

- Render loading, error, and data independently (like `home-screen.tsx`) so a failed background refetch does not hide existing `data`.
- On 404, hide stale `data` and show only the error; expose a helper in `src/queries/` returning `error instanceof ApiError && error.status === 404` because screens cannot import `ApiError`.
- Derive selected items and totals from `data` during render instead of duplicating them in state.

## Mutations and cache invalidation

- Cancel only inactive or dataless in-flight queries before invalidating; omitting `predicate` cancels an earlier save's refetch during rapid sequential saves and briefly reverts the UI.

```ts
/** `invalidateQueries()` itself replaces a read that is on the screen and has data. */
function mustCancel(query: Query): boolean {
  return query.state.data === undefined || !query.isActive();
}
```

```ts
onSuccess: async () => {
  await queryClient.cancelQueries({ queryKey: notesKey, predicate: mustCancel });
  await queryClient.invalidateQueries({ queryKey: notesKey });
},
```

- Fire-and-forget the same cancel + invalidate in `onError` (without awaiting, so offline errors appear immediately) to refresh stale lists after conflicts.
- Invalidate lists with `refetchType: 'all'` after editing or deleting on a detail screen so navigating back shows fresh data immediately; invalidate a deleted detail query with `refetchType: 'none'` to avoid an immediate 404 refetch.

```ts
// after a note was removed
const lists = { queryKey: [...notesKey, 'list'] };
await queryClient.cancelQueries({ ...lists, predicate: mustCancel });
await queryClient.invalidateQueries({ ...lists, refetchType: 'all' });
// The next visit reads the note again and finds that it is gone.
await queryClient.invalidateQueries({ queryKey: noteQuery(id).queryKey, refetchType: 'none' });
```

- Pass `mutateAsync` (not `mutate`) into XState machines so errors propagate and the flow waits for completion.
- Render `variables` while `isPending` for immediate feedback instead of mutating the cache directly; give each row component in `src/screens/` its own mutation hook when multiple rows can mutate concurrently.
