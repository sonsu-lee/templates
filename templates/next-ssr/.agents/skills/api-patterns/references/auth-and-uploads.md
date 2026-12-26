# Auth, ownership, uploads, and structured logging

## Authentication and ownership

Check authentication in `http/` middleware and enforce ownership in repository `where` clauses. Return `null` (not 401) from the current-session endpoint when signed out. Create `SessionsService` in `domain/`, and add `UNAUTHORIZED` (401) to `src/server/errors.ts` and `http/errors.ts` if missing.

```ts
// src/server/http/require-user.ts
import { getCookie } from 'hono/cookie';
import { defineMiddleware } from 'hono/handler';

/** Lets signed-in users through and sets `c.var.userId`. */
export function requireUser(sessions: SessionsService) {
  return defineMiddleware<{ Variables: { userId: string } }>(async (c, next) => {
    const userId = await sessions.findUserId(getCookie(c, 'session'));
    if (userId === undefined) {
      throw new AppError('UNAUTHORIZED', 'Sign in first.');
    }
    c.set('userId', userId);
    await next();
  });
}
```

```ts
// src/server/http/routes/notes.ts
return new Hono()
  .use(requireUser(sessions))
  .get('/', async (c) => c.json(await notes.list(c.var.userId)));
```

- Pass `userId` through the service into every repository `where` clause instead of checking ownership in routes.
- Return `NOT_FOUND` (not 403) when reading or updating another user's item so existence is not leaked.
- Return success and delete nothing when deleting another user's item, matching a missing item.
- Include `ownerId` in unique constraints (`unique().on(table.ownerId, table.title)`), update constraint-name error checks accordingly (`notes_owner_id_title_unique`), and keep the owner filter when re-reading a row by ID.
- Add `.use(csrf())` right after `.basePath('/api')` in `app.ts` for cookie auth to block cross-site form uploads and bodyless POSTs.
- In tests, verify cross-user reads/updates return `NOT_FOUND`, cross-user deletes leave the row intact, and form or bodyless requests send `Sec-Fetch-Site: same-origin` once `csrf()` is enabled.

## File uploads

Exclude the upload path from the global limits in `app.ts` (using `except` from `hono/combine`): 1 MB per body, and 10 seconds per request, which a file on a slow connection can exceed. Apply a dedicated `bodyLimit` on the upload route; a route cannot raise an earlier limit.

```ts
// app.ts
.use(except('/api/files', timeout(MAX_REQUEST_MS), bodyLimit({ maxSize: MAX_BODY_BYTES })))

// routes/files.ts
.post(
  '/',
  bodyLimit({ maxSize: MAX_FILE_BYTES }),
  validate('form', z.object({ file: z.file('Choose a file.') })),
  async (c) => c.json(await files.save(c.req.valid('form').file), 201),
)
```

Send uploads from `src/queries/` with `request(client.files.$post({ form: { file } }))`.

## Structured logging (`pino`)

Switch to `pino` with `requestId()` (`hono/request-id`) when running multiple servers or querying structured logs; the same ID goes into `X-Request-Id`.

```ts
// src/server/log.ts
import { pino } from 'pino';

/** Writes one line of JSON per event. */
export const log = pino();

// src/server/http/app.ts, right after `.basePath('/api')`
.use(requestId())

// src/server/http/errors.ts, instead of `console.error`
const { method, path } = c.req;
log.error(
  { err: withoutValues(error), method, path, requestId: c.get('requestId') },
  'request failed',
);
```
