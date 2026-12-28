# my-app

<!-- Say in one or two sentences what this app does. -->

## Run it

You need pnpm 12 and Docker.

```sh
pnpm install
pnpm db:up       # starts PostgreSQL
pnpm db:migrate  # creates the tables
pnpm dev         # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Checks the format, the lint rules, and the types, then runs the tests |
| `pnpm format` | Formats the files |
| `pnpm db:generate --name add_<column>` | Creates a migration from your changes in `src/server/infra/db/schema.ts` |
| `pnpm db:down` | Stops PostgreSQL. The data stays |

The settings for development are in `.env.development`. Put values that are only for your computer in `.env.development.local`.

When `pnpm db:up` says that the port is already allocated, run `pnpm db:down` in the other project, or change `127.0.0.1:5432` in `docker-compose.yml` and `.env.development`. Every new project starts with the same port.

`pnpm install` also sets up the Git hooks. A commit checks the format and the message ([Conventional Commits](https://www.conventionalcommits.org/)). A push checks the name of the branch, such as `feat/note-search`. The checks are in `.husky/`.

To get pull requests for new versions, install the [Renovate app](https://github.com/apps/renovate) on the repository. The settings are in `renovate.json`. You merge the pull requests yourself.

## Deploy

One Node.js server serves the screens and the API. It needs the environment variable `DATABASE_URL` and does not start without it. `PORT` sets the port, which is 3000 by default.

```sh
pnpm build       # works without a database
pnpm db:migrate  # run it once, before the new version starts
pnpm start
```

Check the address of the database that `db:migrate` prints first. Without `DATABASE_URL` it changes the database for development.

`/api/health` tells whether the server is up.

Serve the app over HTTPS. `crypto.randomUUID()`, which creates the ID for a save, works only on HTTPS and `localhost`.

## Structure

[AGENTS.md](AGENTS.md) describes the folders and the rules. Build new features like the `notes` example. The [add-feature skill](.agents/skills/add-feature/SKILL.md) has the order, and the other skills in [`.agents/skills/`](.agents/skills) have patterns for what the example does not show.

When you no longer need the example, delete the files with `note` in their name and the code that `git grep -i --untracked note` finds. In `drizzle/`, empty the `entries` of `meta/_journal.json` and delete the other files. The skills use the files of `notes` as examples. After your first feature, replace the paths in the skills with the files of that feature.
