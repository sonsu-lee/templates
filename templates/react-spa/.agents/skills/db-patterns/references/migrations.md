# Zero-downtime migrations

## Workflow

1. Edit `src/server/infra/db/schema.ts`.
2. Run `pnpm db:generate --name <what_it_does>` and inspect the generated SQL.
3. Run `pnpm db:migrate`.

## Splitting breaking changes across deployments

In production, `pnpm db:migrate` runs before the new release starts, so old code keeps running against the migrated tables until rollout finishes. Split breaking schema changes across deployments (skip splitting before the first production launch):

| Change | Deployment 1 | Deployment 2 |
| --- | --- | --- |
| Add column with default | Add `.notNull().default(…)` | None |
| Add required column without default | Add nullable column; new code writes values | Backfill empty rows, then add `.notNull()` |
| Rename column | Add new column; new code writes both | Backfill, allow `NULL` on old column, read/write only new column; drop old column in deployment 3 |
| Delete column | Allow `NULL` on column; deploy code that stops using it | Drop column |

## Pitfalls and recovery

- Create backfill migrations with `pnpm db:generate --custom --name fill_<column>` and decide the backfill value for pre-existing rows before writing SQL.
- Add required columns without defaults as nullable first, backfill, then add `.notNull()` (one-step `NOT NULL` passes on empty dev DBs and fails on populated prod DBs).
- Allow `NULL` on a column before deploying code that stops writing to it so inserts keep succeeding during rollout.
- Rename columns via the two-column rollout table above instead of one step; `db:generate` prompts interactively and silently creates no file with exit code 0 in non-interactive shells.
- Create a new migration to fix an already-applied migration instead of editing the old file (`pnpm db:migrate` errors on edited hashes).
- On `drizzle/` merge conflicts, accept the other branch's `drizzle/` untouched and regenerate your migration with `pnpm db:generate` (migrations timestamped earlier than the last applied one never run).
- Reset a mismatched dev database with `docker compose down -v` (wipes local data), then `pnpm db:up` and `pnpm db:migrate`.
