# URL search parameters and sign-in

## URL search parameters

Store filters, tabs, and page numbers in the URL. Read `searchParams` inside `<Suspense>` on the server, parse them with Zod `.default().catch()` fallbacks, and read them with `useSearchParams()` in screens.

```ts
// src/shared/notes.ts
export const searchSchema = z.object({ search: z.string().default('').catch('') });
```

```tsx
// src/app/page.tsx
const { search } = searchSchema.parse(await searchParams);
```

Update search params via `window.history` (avoiding server round-trips):

| Input type | History API | Reason |
| --- | --- | --- |
| Typed text (search box) | `window.history.replaceState()` | Avoids pushing a history entry per keystroke |
| Discrete selection (tab, tag, page) | `window.history.pushState()` | Lets Back undo the selection |

- Bridge text input lag with `useOptimistic()` instead of binding directly to `useSearchParams()` (direct binding breaks Korean/Japanese IME composition and drops fast keystrokes); write `window.history.replaceState()` immediately so delayed writes cannot cancel link clicks, and let `query-patterns` debounce fetching.

```tsx
// src/screens/home-search.tsx
export function HomeSearch() {
  const search = useSearchParams().get('search') ?? '';
  const [text, setText] = useOptimistic(search);
  return (
    <NoteSearch
      text={text}
      onChange={(changed) => {
        startTransition(() => {
          setText(changed);
          const url = new URL(window.location.href);
          url.searchParams.set('search', changed);
          window.history.replaceState(null, '', url);
        });
      }}
    />
  );
}
```

## Sign-in and caching

- Enforce auth and ownership in `src/server` (`api-patterns`); use `proxy.ts` only for early redirects (`serverClient()` bypasses `proxy.ts`).
- Forward any additional request headers in `src/api/server-client.ts` (it forwards only `cookie` by default).
- Use `window.location.replace()` after sign-in or sign-out instead of `router` so cached hidden screens from the previous user cannot reappear on Back.
- Add `Cache-Control: no-store` via `headers` in `next.config.ts` on all paths except `/_next/` once sign-in exists.
- Validate return URLs (`from`) against the current origin to prevent open redirects and `javascript:` URLs.

```ts
// src/screens/login-screen.tsx
/** Where to go after signing in. Anyone can write `from`, so it must not lead to another site. */
function readFrom(): string {
  const { origin, searchParams } = new URL(window.location.href);
  const from = URL.parse(searchParams.get('from') ?? '/', origin)?.href ?? '';
  if (!from.startsWith(`${origin}/`)) {
    return '/';
  }
  return from;
}
```
