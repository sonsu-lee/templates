---
name: api-patterns
description: Implement and test Hono API routes and services. Use when adding or changing endpoints, Zod validation, PATCH or DELETE handlers, error responses, or API tests; load references/auth-and-uploads.md for auth, ownership, uploads, or pino logging.
---

# API patterns

Base example: `src/server/http/routes/notes.ts` and `src/server/domain/notes/notes-service.ts`. Apply these rules for cases the example does not cover.

Read [references/auth-and-uploads.md](references/auth-and-uploads.md) only when adding sign-in, ownership checks, file uploads, or structured `pino` logging.

## Routes and compatibility

- Register all routes in a single method chain; loops or separate statements silently drop Hono RPC types.
- Report business or validation failures by throwing `AppError`; returning `c.json(…, 401)` pollutes the success response type.
- Throw `NOT_FOUND` from the service when an item is missing; `c.json(undefined)` produces 500.
- Return JSON on `DELETE` (such as `c.json({ id })`) because `request()` always parses JSON and treats 204 as an error. Return success when the target is already gone so retries stay idempotent.
- Keep API contract changes additive (add optional fields instead of renaming or removing response fields in one deploy) so browser tabs opened before a deployment do not break.

## Validation

Put Zod schemas in `src/shared/` and apply them with `validate()`. Attach user-facing messages to every constraint the user can fix; omit them on screen-generated values such as page numbers.

- Validate path params too; an invalid UUID reaching PostgreSQL causes 500.
- Coerce query string numbers and booleans; every query value arrives as a string.
- Omit `.default()` from partial update (`PATCH`) schemas; even with `.partial()`, omitted fields receive defaults and overwrite stored values.

```ts
export const noteParamSchema = z.object({ id: z.uuid('This address is not valid.') });

export const listNotesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  // `z.coerce.boolean()` would turn 'false' into true.
  pinned: z.stringbool().optional(),
  // `?tag=a` arrives as a string, and `?tag=a&tag=b` as an array.
  tag: z
    .union([z.string(), z.array(z.string())])
    .default([])
    .transform((value) => [value].flat()),
});

export const updateNoteSchema = createNoteSchema
  .pick({ title: true })
  .extend({ pinned: z.boolean() })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, 'There is nothing to change.');
```

```ts
.patch(
  '/:id',
  validate('param', noteParamSchema),
  validate('json', updateNoteSchema),
  async (c) => c.json(await notes.update(c.req.valid('param').id, c.req.valid('json'))),
)
```

## Logging

- Log to `console` (stdout/stderr) instead of local files so the server runtime handles collection and retention.
- Let `handleError` in `http/errors.ts` log unexpected errors once; let unexpected errors bubble out of services and repositories instead of catching and logging twice.
- Reserve logging for unexpected failures; skip `AppError`, which is an expected client failure already reported in the response.
- Attach `{ cause: error }` when wrapping a caught error (`new Error('…', { cause: error })`) so the original cause stays in logs. Do not wrap a database error: `handleError` removes the query values from the error itself, not from its `cause`.
- Scrub sensitive fields (passwords, cookies, request bodies) from logs. A database error quotes the query values in `params`, `message`, and `detail`, so log one only through `handleError`.

## Verification

Test routes and services with an in-memory repository (like `http/routes/notes.test.ts`):

- Send `Content-Type: application/json` on JSON requests so the validator does not see `{}` and pass for the wrong reason; assert both status and error message.
- Test app-level middleware (`bodyLimit`, `csrf()`) against `createApp()`, not bare route modules.
