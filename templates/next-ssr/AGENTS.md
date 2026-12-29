# my-app

<!-- Say in one or two sentences what this project is and who it is for. -->

## Structure

One Next.js server handles both the screens and the API. The API is built with Hono and runs under `/api`.

| Folder | What it does | Imports from | Skill |
| --- | --- | --- | --- |
| `src/app/` | Connects addresses to screens and reads their first data on the server | `screens`, `queries`, `api` | `page-patterns` |
| `src/screens/` | Puts features, flows, and data together into one screen | `features`, `machines`, `queries` | `machine-patterns`, `query-patterns` |
| `src/features/` | Draws the values it gets and reports events (react-aria, StyleX) | | `ui-patterns` |
| `src/machines/` | Defines the flows of a screen (XState) | | `machine-patterns` |
| `src/queries/` | Reads and saves server data (TanStack Query) | `api` | `query-patterns`, `page-patterns` |
| `src/api/` | Calls the API (Hono RPC) | `server` | `api-patterns` |
| `src/server/` | The API and the database. Knows neither Next.js nor the screens | | `api-patterns`, `db-patterns` |
| `src/shared/` | Schemas and types that the screens and the server share | | `api-patterns` |

The skills are in `.agents/skills/<name>/SKILL.md`. Before you build something that the `notes` example does not show, read the skill of that folder. Build a feature that spans several folders in the order of the `add-feature` skill. When a change to the code makes a skill wrong, fix the skill too.

Every folder may import from `shared`. In `src/api/`, only `server-client.ts` imports code from `server`. The other files import only its types. The linter checks which folder imports from which. When it reports an error, move the code to the right folder instead of turning the rule off.

## Screens

- Keep data from the server only in Query. A machine holds only what the user typed, the selected ID, and the error message.
- Keep values that belong in the address, such as filters, tabs, and page numbers, in search parameters.
- Write one machine per flow. A screen that only shows data needs none.
- A machine does not know how to save. The screen passes the mutation in as an actor.
- Name events `SUBJECT.ACTION`, such as `EDITOR.OPEN`.
- Put pieces that several features share in `features/common/`.

## Server

Calls only go down, from `http/` to `domain/` to `infra/`.

| Folder | What it does |
| --- | --- |
| `http/` | Checks the request, calls a service, and builds the response. Only this folder uses Hono |
| `domain/` | Services with the business rules. They know neither HTTP nor SQL |
| `infra/db/` | Repositories with the queries. Only this folder uses Drizzle |
| `index.ts` | Puts the repositories, services, and routes together |

- A route always goes through a service, even for a simple read. It never calls a repository directly.
- Report a failure by throwing an `AppError` with an error code. Only `http/errors.ts` turns it into an HTTP status. That file also logs the unexpected errors of a request, so do not log them anywhere else.
- A repository does not throw business errors. When it finds nothing it returns `undefined`, and the service decides what that means.
- Read environment variables only in `config.ts`.

## Names and tests

- Write file names in kebab-case.
- Start the names of service and repository functions with what they do: `list`, `findById` (`undefined` when there is none), `create`.
- Put a test next to its source as `*.test.ts`.

## While you work

- Before you use a feature of Next.js, read about it in `node_modules/next/dist/docs/`, the documentation of the installed version. Next.js changes a lot between versions.
- The linter rejects ternaries, a number or `string | undefined` used as a condition, and hooks such as `useState` and `useEffect`.
- Add `.catch()`, not `void`, to a promise that you do not wait for.
- Write commit messages as Conventional Commits and name branches `feat/<what-it-does>` or `bugfix/<what-it-does>`. The hooks and CI check both.
- When the same mistake happens a second time, suggest a test or a lint rule that catches it. When neither can, suggest a rule for the matching skill, or for this file if it applies everywhere.
- Finish with a passing `pnpm check`. After a change in `src/app/`, `pnpm build` must pass too.

## Writing

- Write everything in English: documents, the text on the screen, comments, and commit messages.
- Keep documents short. Say what to do first, then give the reason in one sentence.
- Use a comment for a reason that the code does not show. Write `/** */` before a declaration and `//` between lines of code.
