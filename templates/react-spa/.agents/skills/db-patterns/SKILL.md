---
name: db-patterns
description: Design PostgreSQL tables and Drizzle queries. Use when editing schema.ts or repository queries for foreign keys, unique conflicts, optimistic locking, transactions, or cursor pagination; load references/migrations.md when generating, deploying, or recovering migrations.
---

# Database patterns

Base example: `src/server/infra/db/schema.ts` and `src/server/infra/db/notes-repository.ts`. Apply these rules for cases the example does not cover.

Read [references/migrations.md](references/migrations.md) when generating migrations, rolling out breaking schema changes, or fixing migration conflicts.

## Schema

```ts
export const comments = pgTable(
  'comments',
  {
    id: uuid('id').primaryKey(),
    noteId: uuid('note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['memo', 'todo'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
  },
  (table) => [
    index('comments_note_id_index').on(table.noteId),
    check('comments_kind_check', sql`${table.kind} in ('memo', 'todo')`),
  ],
);
```

- Index every foreign key explicitly (PostgreSQL does not) and specify `onDelete` so deleting referenced rows does not fail with 500.
- Pair `enum` with a SQL `check` constraint; `enum` only narrows TypeScript types.
- Use `precision: 3` on timestamps to match JavaScript `Date` millisecond precision and prevent cursor-pagination skips.

## Queries

- **Enforce uniqueness in PostgreSQL**, not by pre-checking with `SELECT`, which races under concurrency.
- **Inspect `error.cause` on unique violations**: Drizzle wraps `pg` errors in `DrizzleQueryError`, so `error.code` is undefined. Return a sentinel value from the repository and throw `AppError` in the service.

```ts
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';

/** Whether the database refused a query because of this constraint. */
export function violates(error: unknown, constraint: string): boolean {
  return (
    error instanceof DrizzleQueryError &&
    error.cause instanceof DatabaseError &&
    error.cause.constraint === constraint
  );
}
```

```ts
} catch (error) {
  if (violates(error, 'notes_title_unique')) {
    return 'title-taken';
  }
  throw error;
}
```

- **Guard mutable content with optimistic locking (`version`)**: Add `version: integer('version').notNull().default(1)`, include `version: z.number().int()` in the request schema, and filter updates by `(id, version)`. Add `OUTDATED` (409) to `src/server/errors.ts` and `http/errors.ts` separate from `CONFLICT` so screens handle stale edits differently (`machine-patterns`). Omit versioning on idempotent toggles such as marking an item done so rapid double clicks are not rejected.

```ts
// repository
const [note] = await db
  .update(notes)
  .set({ ...changes, version: version + 1 })
  .where(and(eq(notes.id, id), eq(notes.version, version)))
  .returning();
return note;
```

```ts
// service
const note = await repository.update(id, input);
if (note === 'title-taken') {
  throw new AppError('CONFLICT', 'A note with this title already exists.');
}
if (note !== undefined) {
  return note;
}
const current = await get(id); // Throws NOT_FOUND.
// The same request may arrive twice. The second time, the note already has every value it brings.
if (current.title === input.title) {
  return current;
}
throw new AppError('OUTDATED', 'This note was changed elsewhere first.');
```

- **Keep transactions inside one repository method** and execute every query on `tx`, never `db` (which runs on another connection outside rollback).

```ts
await db.transaction(async (tx) => {
  await tx.insert(notes).values(note);
  await tx.insert(comments).values(comment);
});
```

- **Paginate unbounded lists with `(createdAt, id)` keyset cursors**: Add `index('notes_created_at_id_index').on(table.createdAt, table.id)`, compare as a tuple (never `OR`, which scans discarded rows), validate `beforeTime` with `z.iso.datetime()`, fetch `limit + 1`, and return `limit` rows plus `hasMore`.

```ts
db.select()
  .from(notes)
  .where(sql`(${notes.createdAt}, ${notes.id}) < (${beforeTime}, ${beforeId})`)
  .orderBy(desc(notes.createdAt), desc(notes.id))
  .limit(limit + 1); // One row more than asked for means that there is more.
```

- **Escape `\`, `%`, and `_` in `ilike` patterns** so `%` does not match every row.

```ts
ilike(notes.title, `%${search.replaceAll(/[\\%_]/g, String.raw`\$&`)}%`);
```

- **Use Drizzle helpers (`count()`, `max()`) or `.mapWith(notes.createdAt)` instead of `sql<T>`** for typed values; `` sql<number>`count(*)` `` and `` sql<Date>`max(…)` `` return raw strings at runtime.

## Verification

Exercise changed queries against PostgreSQL via `pnpm dev`; unit tests use an in-memory repository and do not execute SQL.
