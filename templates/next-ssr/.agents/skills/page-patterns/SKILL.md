---
name: page-patterns
description: Build Next.js App Router pages under src/app/. Use when prefetching on the server, handling detail routes, 404s, metadata, navigation, or error boundaries; load references/search-and-auth.md for URL search params, sign-in, or caching headers.
---

# Page patterns

Base example: `src/app/page.tsx`. Apply these rules for cases the example does not cover.

Read [references/search-and-auth.md](references/search-and-auth.md) when adding URL search parameters, sign-in redirects, or auth cache headers.

## Server prefetching

- Accept `api: Api = client` as the last argument of every query factory (including examples in `query-patterns`), and pass `await serverClient()` from pages; omitting it causes no type error but renders empty data.
- Guard browser-only delays (such as search debounce) with a separate `if (typeof window !== 'undefined')` check or a named boolean rather than a 3-way inline `&&` (Oxlint warns on 3 unnamed conditions).
- Await all prefetches before `dehydrate()`, running independent queries in parallel.

```tsx
const api = await serverClient();
await Promise.all([
  queryClient.query(notesQuery(api)).catch(() => undefined),
  queryClient.query(tagsQuery(api)).catch(() => undefined),
]);
```

- Read data in screens with `useQuery` instead of `useSuspenseQuery` (which replaces the entire screen with `error.tsx` on initial failure).
- Keep all data caching in TanStack Query and all mutations in `/api` instead of `'use cache'` or Server Actions so caches never diverge.

## Detail pages and metadata

Validate route `params` with Zod, call `notFound()` on invalid IDs or API 404s (ignoring all errors lets missing URLs render as 200 indexable pages), and deduplicate server reads between `generateMetadata` and the page body with React `cache()`.

```tsx
const readNote = cache(async (id: string) => {
  const queryClient = createQueryClient();
  await queryClient.query(noteQuery(id, await serverClient())).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
  });
  return queryClient;
});

async function readId(params: Promise<{ id: string }>): Promise<string> {
  const parsed = noteParamSchema.safeParse(await params);
  if (!parsed.success) {
    notFound();
  }
  return parsed.data.id;
}

export async function generateMetadata({ params }: PageProps<'/notes/[id]'>): Promise<Metadata> {
  const id = await readId(params);
  const queryClient = await readNote(id);
  const note = queryClient.getQueryData(noteQuery(id).queryKey);
  if (note === undefined) {
    // Keeps the title of the layout. `title: undefined` would leave the tab without one.
    return {};
  }
  return { title: note.title };
}

async function Note({ params }: Pick<PageProps<'/notes/[id]'>, 'params'>) {
  const id = await readId(params);
  return (
    <HydrationBoundary state={dehydrate(await readNote(id))}>
      <NoteScreen id={id} />
    </HydrationBoundary>
  );
}
```

- Read `params` inside `<Suspense>`. Because streaming starts before `notFound()`, the HTTP status stays 200 and Next.js adds `noindex`.
- Calling `router.refresh()` updates a server-generated tab title immediately after a rename, but redraws the list and resets scroll on Back; skip it unless instant title sync is required.

## Navigation

- Use `next/link` for internal links; React Aria `<Link href>` triggers full page reloads.
- Navigate imperatively with `useRouter().push()`, and use `replace()` after deleting an item so Back skips the deleted URL.
- Add `key={useRouter().bfcacheId}` on subtrees that must reset on fresh link visits while preserving state on Back (Next.js hides up to two visited screens in memory).
- Ensure mutations are idempotent (`db-patterns`) because leaving and returning mid-save can re-dispatch the save.

## Error boundaries

- Place `error.tsx` in a route folder to isolate errors to that subtree (`src/app/error.tsx` covers pages; `src/app/global-error.tsx` covers the root layout).
- Call `retry` instead of `reset` (`reset` does not refetch data).
- Show a generic user-facing message instead of server `error.message` (Next.js strips server messages in production).
- Export `onRequestError` from `src/instrumentation.ts` to forward server render errors to an error tracker.

## Verification

Run both `pnpm check` and `pnpm build` after any change in `src/app/`; `pnpm check` does not catch a missing `<Suspense>`.
