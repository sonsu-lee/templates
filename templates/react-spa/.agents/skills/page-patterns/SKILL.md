---
name: page-patterns
description: Build TanStack Router routes under src/routes/. Use when adding file routes, loaders, detail pages, titles, links, env vars, or static assets; load references/search-params.md for URL search params and references/auth.md for sign-in guards.
---

# Page patterns

Base example: `src/routes/index.tsx`. Apply these rules for cases the example does not cover.

Follow this skill over the installed `router-query` skill: start queries in `loader` without awaiting and read them in screens with `useQuery` instead of `useSuspenseQuery`.

- Read [references/search-params.md](references/search-params.md) when storing filters, tabs, pagination, or search inputs in the URL.
- Read [references/auth.md](references/auth.md) when adding sign-in routes, auth guards, or logout cache clearing.

## Routes and loaders

Route filenames map to URLs (`src/routes/notes/$noteId.tsx` -> `/notes/<note-id>`).

```tsx
export const Route = createFileRoute('/notes/$noteId')({
  beforeLoad: ({ params }) => {
    if (!noteParamSchema.safeParse({ id: params.noteId }).success) {
      throw notFound();
    }
  },
  loader: ({ context, params }) => {
    context.queryClient.query(noteQuery(params.noteId)).catch(() => undefined);
  },
  component: NoteScreen,
});
```

- Validate path params with Zod in `beforeLoad` and `throw notFound()` on invalid format so `/notes/..%2Fsession` cannot reach `/api/session`.
- Start queries in `loader` without awaiting or returning the promise; awaiting blocks route transitions.
- Keep `loader` and `beforeLoad` side-effect-free (read-only); hovering a link preloads them.
- Read route params in screens via `getRouteApi('/notes/$noteId')`; importing route files directly is blocked by Oxlint.
- Rely on `defaultRemountDeps` in `src/main.tsx` to reset screen state when params change.
- Handle missing items with valid IDs in the screen via `note.error.message` (`query-patterns`), since `loader` does not await the API response.

## Titles

Set static titles in route `head`, and render dynamic data-driven titles with `<title>` in the screen (screen `<title>` wins).

```tsx
head: () => ({ meta: [{ title: 'Settings | my-app' }] }),
```

```tsx
{note.data !== undefined && <title>{`${note.data.title} | my-app`}</title>}
```

## Links and navigation

Wrap React Aria `Link` with `createLink` for type-checked client navigation; plain `<Link href>` reloads the whole page. After deleting an item, navigate with `navigate({ to: '/', replace: true })` so Back skips the deleted URL.

```tsx
// src/features/common/router-link.tsx
import { createLink } from '@tanstack/react-router';
import { Link } from 'react-aria-components';

/** A React Aria link that opens a screen without loading the page again. */
export const RouterLink = createLink(Link);
```

```tsx
<RouterLink to="/notes/$noteId" params={{ noteId: note.id }}>
  {note.title}
</RouterLink>
```

## Environment variables and static assets

- Read secrets only in `src/server/config.ts` and expose per-environment public values via `/api`; `VITE_*` variables are inlined into client bundles at build time.
- Import static images via ES imports (`import logo from './logo.png'`) instead of putting mutable files in `public/assets/` (the server caches `/assets/*` as `immutable` for 1 year).
- Rely on TanStack Router's built-in reload for missing post-deploy chunks instead of adding custom stale-chunk handlers.

## Verification

Run `pnpm check` after route changes; also run `pnpm build` when changing Vite config, static assets, or server entrypoints.
