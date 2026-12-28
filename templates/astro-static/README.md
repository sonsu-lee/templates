# my-app

<!-- Say in one or two sentences what this site is about. -->

## Run it

You need pnpm 12.

```sh
pnpm install
pnpm dev   # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Checks the format, the lint rules, and the types |
| `pnpm format` | Formats the files |
| `pnpm build` | Builds the site into `dist/` |
| `pnpm preview` | Shows the built site before you deploy it |

The address, title, and description of the site are in `src/site.ts`. Change the address before you deploy. The RSS feed and the sitemap contain it.

`pnpm install` also sets up the Git hooks. A commit checks the format and the message ([Conventional Commits](https://www.conventionalcommits.org/)). A push checks the name of the branch, such as `feat/tag-pages`. The checks are in `.husky/`.

To get pull requests for new versions, install the [Renovate app](https://github.com/apps/renovate) on the repository. The settings are in `renovate.json`. You merge the pull requests yourself.

## Write a post

Add a Markdown file to `src/content/posts/`. The file name becomes the address, so `first-post.md` opens at `/posts/first-post/`. Put the title, the description, and the date at the top of the file. The build fails when one of them is missing or empty.

## Deploy

Run `pnpm build` and upload `dist/` to a static host. You need no server.

## Structure

[AGENTS.md](AGENTS.md) describes the folders and the rules. The skills in [`.agents/skills/`](.agents/skills) have patterns for what the example does not show, such as drafts, tags, images, and scripts.
