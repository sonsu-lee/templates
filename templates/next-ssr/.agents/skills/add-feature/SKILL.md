---
name: add-feature
description: Step-by-step order for adding or reworking a full-stack feature from shared schemas and DB to Next.js UI. Use when creating a new table, API endpoint, screen, or save flow. Skip for small single-file edits or bugfixes.
---

# Add a feature

Follow the `notes` files as the reference structure at each step. Read the linked skill before implementing anything the `notes` example does not show, and skip steps that do not apply (read-only screens skip step 5).

1. **Shared contract**: Define Zod request schemas and response types in `src/shared/<feature>.ts`.
2. **Database** (`db-patterns`): Add the table in `src/server/infra/db/schema.ts`, run `pnpm db:generate --name create_<table>` (always pass `--name` to avoid random filenames) and `pnpm db:migrate`, then add queries in `src/server/infra/db/<feature>-repository.ts`.
3. **API** (`api-patterns`): Add business rules in `src/server/domain/<feature>/<feature>-service.ts` and routes in `src/server/http/routes/<feature>.ts`. Chain `.route()` in `src/server/http/app.ts` and wire dependencies in `src/server/index.ts`.
4. **Queries** (`query-patterns`): Add `queryOptions` factories and mutation hooks in `src/queries/<feature>.ts`.
5. **Flow machine** (`machine-patterns`): Create `src/machines/<flow>-machine.ts` only for ordered flows (such as open, save, fail); omit it for one-click mutations. Name save actors abstractly (such as `save`) and supply the mutation from the screen.
6. **UI and screen** (`ui-patterns`): Put presentational components (props + callbacks only) in `src/features/<feature>/`, and connect queries and machines in `src/screens/`.
7. **Page** (`page-patterns`): Create `page.tsx` in `src/app/`, prefetch initial data with `serverClient()`, and wrap the prefetching component in `<Suspense>`.
8. **Tests**: Test service rules and HTTP errors with an in-memory repository (like `src/server/http/routes/notes.test.ts`), and test screen flows with XState machine tests.
9. **Verification**: Pass `pnpm check` and `pnpm build`, then exercise save, failure, reload, and back navigation in `pnpm dev`.
