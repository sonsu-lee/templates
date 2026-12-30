# templates

Templates for new projects, and the CLI that copies them.

## Create a project

On macOS or Linux with Node.js 22 or later, pnpm 12, and Git:

```sh
pnpm create @sonsu-lee/templates
```

It asks for the folder and the template. To skip the questions, answer them in the command:

```sh
pnpm create @sonsu-lee/templates my-app --template react-spa
```

Without a terminal, such as in CI, it asks nothing. The folder is then required, and the template is the default one unless you name another.

The name of the folder becomes the name of the project. The CLI copies the files and runs `git init` and `pnpm install`. When Git or pnpm is missing, it stops before it creates the folder. Run the commands it prints, and the app starts. A template with a database also needs Docker for development.

### From an AI app

An app that supports [MCP](https://modelcontextprotocol.io) can choose the template and create the project. Ask it for "a blog in ~/dev" or "an internal tool with a login". Add this server to the app. The format of the settings can differ between apps.

```json
{
  "mcpServers": {
    "templates": {
      "command": "npx",
      "args": ["-y", "--package=@sonsu-lee/create-templates@latest", "templates", "mcp"]
    }
  }
}
```

If the app does not find `npx`, use the path that `which npx` prints. Then also add `"env": { "PATH": "..." }` to the server with what `echo $PATH` prints, because `npx` has to find Node.js.

The server does not run `pnpm install`, because an app can stop waiting before it finishes. The app gets it back with the other commands that start the project.

## Templates

| Template                                   | Good for                                                                | Where the screens are drawn      | In production      | Database                                |
| ------------------------------------------ | ----------------------------------------------------------------------- | -------------------------------- | ------------------ | --------------------------------------- |
| [`next-ssr`](templates/next-ssr) (default) | Web apps where search engines or the first screen matter                | On the server, for every request | One Next.js server | PostgreSQL, with Docker for development |
| [`react-spa`](templates/react-spa)         | Web apps that people use after they sign in, such as internal tools     | In the browser                   | One Hono server    | PostgreSQL, with Docker for development |
| [`astro-static`](templates/astro-static)   | Sites that people read, such as blogs, landing pages, and documentation | During the build                 | Static files       | None, and no Docker                     |

`next-ssr` and `react-spa` differ in routing and in how the server runs. The rest is almost the same code.

| Area              | Choice                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Screens           | react-aria, StyleX                                                                                |
| State of a screen | XState, TanStack Query                                                                            |
| API               | Hono RPC, zod                                                                                     |
| Database          | PostgreSQL, Drizzle                                                                               |
| Checks            | [`@sonsu-lee/oxlint-config`](https://github.com/sonsu-lee/style-guide), oxfmt, TypeScript, Vitest |

`react-spa` uses TanStack Router for two reasons. The type check catches a wrong address, path parameter, or search parameter in a link, and zod checks the search parameters that come in with an address.

`astro-static` turns Markdown posts into a list, a page per post, a sitemap, and an RSS feed. It has no database, no API, and no React. It also uses the ESLint and Stylelint configs of style-guide, because Oxlint cannot read `.astro` files.

The `AGENTS.md` of each template describes its folders, and `.agents/skills/` has the patterns for each area. The skills follow the [Agent Skills](https://agentskills.io) format. `AGENTS.md` says which skill to read for which folder.

| Skill              | What it covers                                                         | Templates               |
| ------------------ | ---------------------------------------------------------------------- | ----------------------- |
| `add-feature`      | The order in which to build a feature, from the screen to the database | `next-ssr`, `react-spa` |
| `page-patterns`    | Pages, addresses, and navigation                                       | All (each has its own)  |
| `ui-patterns`      | Components, styles, and forms                                          | `next-ssr`, `react-spa` |
| `machine-patterns` | The flows and the state of a screen                                    | `next-ssr`, `react-spa` |
| `query-patterns`   | Reading and saving data                                                | `next-ssr`, `react-spa` |
| `api-patterns`     | Routes, validation, sign-in and ownership, and logs                    | `next-ssr`, `react-spa` |
| `db-patterns`      | Tables, queries, and migrations                                        | `next-ssr`, `react-spa` |
| `content-patterns` | Posts and their fields                                                 | `astro-static`          |

## Change a template

A template is a project that runs as it is. Go to its folder, and change and check it like any other project.

```sh
cd templates/next-ssr
pnpm install
pnpm check
```

- Keep files with the same path identical in every template. When you change one, copy it to the others. `cargo test` fails when they differ. List a file that has to differ in `MAY_DIFFER` in `src/template.rs`.
- Run `git add` for a new file, then try it with `cargo run -- create ../my-app`. The CLI contains only files that Git tracks.
- The text `my-app` becomes the name of the project in every file. This includes the name of the database for development.
- Write skills about what the linter, the type check, and the build do not catch. Include only code that you have run.
- Write documents and comments the way the `AGENTS.md` of the templates says. All templates have to read as if one person wrote them.
- A new project starts with the versions in the `pnpm-lock.yaml` of its template. Update versions in the template.
- Renovate opens the pull requests for new versions, 3 days after their release. It merges them once all checks pass, except for major versions, versions before 1.0, security fixes, and actions whose tag moved to another commit. The rules come from [`sonsu-lee/.github`](https://github.com/sonsu-lee/.github#renovate-settings), and `renovate.json` adds the ones for this repository. The `renovate.json` in each template is for new projects.
- Update `oxlint` and `oxlint-tsgolint` together. When their versions do not match, the linter can stop without a result.

## Add a template

Add one when the kind of project or the place where it runs differs from the existing templates, and you are about to set it up for the second time. When only a library differs, change it in the new project instead.

Create a folder in `templates/`. Its name becomes a value of the `--template` option. Name it `<main technology>-<how the screens are drawn>`. Then the name alone tells what you get, and another kind of project with the same technology does not clash with it. Copy the shared files from an existing template. Describe the template in `TEMPLATES` in `src/template.rs` and in the table above. `cargo test` fails when a template has no description or the two differ. In `.github/workflows/`, add the name to `matrix` in `ci.yml` and `audit.yml`, and adjust the steps in `ci.yml` that depend on the template.

`DEFAULT` in `src/template.rs` is the template you get when you name none. Set it to the one you use most.

## Release

The CLI contains the templates, so a changed template reaches new projects only with a new version.

1. Raise `version` in `Cargo.toml` and run `cargo check` to update `Cargo.lock`.
2. Open a pull request with both. Describe the changes for users in a `## Release notes` section. The text up to the next `##` heading becomes the GitHub Release.
3. Merge it. The `Main` workflow (`publish.yml`) runs the checks and builds the package, then waits for approval.
4. Open the run in GitHub Actions. Its summary has the version and the release notes, and the `package` artifact is the file that will be published. Then approve the `npm` deployment. The workflow publishes `@sonsu-lee/create-templates` to npm and creates the tag and the GitHub Release.

A version on npm cannot be replaced, so check the release before you approve it. When the workflow fails, run only the failed jobs again.

The workflow needs no token, because the package names `publish.yml` and the `npm` environment as its [trusted publisher](https://docs.npmjs.com/trusted-publishers). To rename the file or move the repository, replace that setting right before a release, because it expires if nothing is published within 2 days:

```sh
npm trust list @sonsu-lee/create-templates
npm trust revoke @sonsu-lee/create-templates --id <id>
npm trust github @sonsu-lee/create-templates --repo sonsu-lee/templates --file publish.yml --env npm --allow-publish
```

## License

[MIT](LICENSE)
