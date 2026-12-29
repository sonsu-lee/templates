# my-app

<!-- Say in one or two sentences what this project is and who it is for. -->

## Structure

A static site built with Astro. The build turns every page into HTML. There is no server and no database.

| Path | What it is for | Skill |
| --- | --- | --- |
| `src/content/posts/` | The posts (Markdown) | `content-patterns` |
| `src/content.config.ts` | Defines and checks the fields at the top of a post | `content-patterns` |
| `src/pages/` | The pages and the RSS feed. The file name becomes the address | `page-patterns` |
| `src/layouts/` | The frame that the pages share | `page-patterns` |
| `src/components/` | Pieces that several pages share. Create it when you need it | `page-patterns` |
| `src/assets/` | Images for posts and pages. Create it when you need it | `content-patterns` |
| `src/lib/` | Functions that several pages share | |
| `src/styles/` | CSS for every page | |
| `src/site.ts` | The address, title, and description of the site | |

The skills are in `.agents/skills/<name>/SKILL.md`. Before you change a file, read the skill of its path. When a change to the code makes a skill wrong, fix the skill too.

- Read the list of posts with `listPosts()` from `src/lib/posts.ts`, not with `getCollection()`. That keeps the pages and the RSS feed in the same order.
- Write styles in the `<style>` of each file. `global.css` holds only what every page needs.
- Write code for the browser in a `.ts` file and load it with `<script src>`. Add a UI framework such as React only when that is not enough.

## Names

- Write the names of component and layout files in PascalCase, and all others in kebab-case.

## While you work

- ESLint checks `.astro` files, Stylelint checks CSS, and Oxlint checks the rest.
- Stay on TypeScript 6. `astro check` and typescript-eslint do not support 7 yet.
- In `.ts` files, the linter rejects ternaries and a number or `string | undefined` used as a condition.
- Stop the server of `pnpm dev` with `pnpm exec astro dev stop`, and that of `pnpm preview` with `pnpm exec astro preview stop`. When a coding agent starts one, it keeps running in the background.
- Write commit messages as Conventional Commits and name branches `feat/<what-it-does>` or `bugfix/<what-it-does>`. The hooks and CI check both.
- When the same mistake happens a second time, suggest a test or a lint rule that catches it. When neither can, suggest a rule for the matching skill, or for this file if it applies everywhere.
- Finish with a passing `pnpm check`.

## Writing

- Write everything in English: documents, the text on the screen, comments, and commit messages.
- Keep documents short. Say what to do first, then give the reason in one sentence.
- Use a comment for a reason that the code does not show. Write `/** */` before a declaration and `//` between lines of code.
