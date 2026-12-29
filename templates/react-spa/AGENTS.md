# my-app

<!-- Say in one or two sentences what this project is and who it is for. -->

## Structure

The browser draws the screens. The API is built with Hono and runs under `/api`. One process handles both, Vite in development and a Hono server in production.

| Folder | What it does | Imports from | Skill |
| --- | --- | --- | --- |
| `src/routes/` | Connects addresses to screens and starts reading the data they need (TanStack Router) | `screens`, `queries` | `page-patterns` |
| `src/screens/` | Puts features, flows, and data together into one screen | `features`, `machines`, `queries` | `machine-patterns`, `query-patterns` |
| `src/features/` | Draws the values it gets and reports events (react-aria, StyleX) | | `ui-patterns` |
| `src/machines/` | Defines the flows of a screen (XState) | | `machine-patterns` |
| `src/queries/` | Reads and saves server data (TanStack Query) | `api` | `query-patterns` |
| `src/api/` | Calls the API (Hono RPC) | the types of `server` | `api-patterns` |
| `src/server/` | The API and the database. Does not know the screens | | `api-patterns`, `db-patterns` |
| `src/shared/` | Schemas and types that the screens and the server share | | `api-patterns` |

The skills are in `.agents/skills/<name>/SKILL.md`. Before you build something that the `notes` example does not show, read the skill of that folder. Build a feature that spans several folders in the order of the `add-feature` skill. When a change to the code makes a skill wrong, fix the skill too.

Every folder may import from `shared`. The linter checks which folder imports from which. When it reports an error, move the code to the right folder instead of turning the rule off.

The app in the browser starts in `src/main.tsx`, and the production server in `src/server/main.ts`. `src/routeTree.gen.ts` is generated from `src/routes/`. Do not edit it.

## Screens

- Keep data from the server only in Query. A machine holds only what the user typed, the selected ID, and the error message.
- Define values that belong in the address, such as filters, tabs, and page numbers, as a zod schema in the `validateSearch` of the route.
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
| `main.ts` | Runs the production server. Serves the API and the built screens |

- A route always goes through a service, even for a simple read. It never calls a repository directly.
- Report a failure by throwing an `AppError` with an error code. Only `http/errors.ts` turns it into an HTTP status. That file also logs the unexpected errors of a request, so do not log them anywhere else.
- A repository does not throw business errors. When it finds nothing it returns `undefined`, and the service decides what that means.
- Read environment variables only in `config.ts`.

## Names and tests

- Write file names in kebab-case. In `src/routes/`, the file name becomes the address.
- Start the names of service and repository functions with what they do: `list`, `findById` (`undefined` when there is none), `create`.
- Put a test next to its source as `*.test.ts`.

## While you work

- The linter rejects ternaries, a number or `string | undefined` used as a condition, and hooks such as `useState` and `useEffect`.
- Add `.catch()`, not `void`, to a promise that you do not wait for.
- Write commit messages as Conventional Commits and name branches `feat/<what-it-does>` or `bugfix/<what-it-does>`. The hooks and CI check both.
- When the same mistake happens a second time, suggest a test or a lint rule that catches it. When neither can, suggest a rule for the matching skill, or for this file if it applies everywhere.
- Finish with a passing `pnpm check`.

## Writing

- Write everything in English: documents, the text on the screen, comments, and commit messages.
- Keep documents short. Say what to do first, then give the reason in one sentence.
- Use a comment for a reason that the code does not show. Write `/** */` before a declaration and `//` between lines of code.
