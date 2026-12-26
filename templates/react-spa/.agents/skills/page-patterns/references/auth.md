# Sign-in, auth guards, and cache clearing

## Protected layout route

Group protected routes under `src/routes/_signed-in/` and check auth in `src/routes/_signed-in.tsx` (leading `_` is omitted from URLs). Create at least one child route inside `src/routes/_signed-in/` alongside `_signed-in.tsx`; an empty pathless route conflicts with `index.tsx` at `/` during `tsr generate`. Include `_signed-in` in `getRouteApi('/_signed-in/settings')`, never in link `to` paths.

```tsx
// src/routes/_signed-in.tsx
export const Route = createFileRoute('/_signed-in')({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.query(sessionQuery());
    if (user === null) {
      throw redirect({ to: '/login', search: { from: location.href } });
    }
  },
});
```

- Return `null` (not 401) from the session endpoint when signed out, and enforce real data authorization in `src/server` (`api-patterns`).

## Safe redirect validation (`from`)

Validate `from` with `URL.parse` against `window.location.origin` (prefix checks miss inputs like `/\t/evil.com`) and require `.min(1)` so `?from=` falls back to `'/'`.

```tsx
// src/routes/login.tsx
const searchSchema = z.object({
  from: z
    .string()
    .min(1)
    .refine((from) =>
      URL.parse(from, window.location.origin)?.href.startsWith(`${window.location.origin}/`),
    )
    .default('/')
    .catch('/'),
});
```

## Sign-in, sign-out, and expiry

- Clear cached user data on sign-in and sign-out with `queryClient.clear()`, then call `navigate({ href: from, replace: true })` (sign-in) or `navigate({ to: '/login', replace: true })` (sign-out).

```ts
// src/queries/session.ts
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => request(client.session.$delete()),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}
```

- Change every `no-cache` in `src/server/http/site.ts` and `site.test.ts` to `no-store` once sign-in exists so Back cannot show the previous user's page.
- Show the API error on a mid-screen 401 instead of auto-reloading (hover preloads can trigger 401 and wipe unsaved drafts), and let the 30s `staleTime` redirect on the next navigation.
