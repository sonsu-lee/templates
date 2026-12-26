---
name: page-patterns
description: Build Astro pages, layouts, and components. Use when adding tag or paginated routes, Markdown styles, SEO/OG metadata, or RSS; load references/scripts-and-subpaths.md for browser scripts, UI frameworks, or subpath base URLs.
---

# Page patterns

Base example: `src/pages/index.astro` and `src/pages/posts/[...id].astro`. Apply these rules for cases the example does not cover.

Read [references/scripts-and-subpaths.md](references/scripts-and-subpaths.md) when adding client-side scripts, evaluating a UI framework, or deploying under a subpath (`base`).

## Static routing and pagination

- Generate one static page per filter value or filter in the browser; `Astro.url.searchParams` is always empty at build time.
- Name paginated routes `[...page].astro` so page 1 has no trailing number. Use `page.data`, `page.url.prev`, and `page.url.next`.

```astro
---
// src/pages/tags/[tag]/[...page].astro
import type { GetStaticPathsOptions, Page } from 'astro';

import { listPosts, type Post } from '@/lib/posts';

export async function getStaticPaths({ paginate }: GetStaticPathsOptions) {
  const posts = await listPosts();
  const tags = new Set(posts.flatMap((post) => post.data.tags));
  return [...tags].flatMap((tag) =>
    paginate(
      posts.filter((post) => post.data.tags.includes(tag)),
      { params: { tag }, pageSize: 10 },
    ),
  );
}

interface Props {
  page: Page<Post>;
}

const { tag } = Astro.params;
const { page } = Astro.props;
---
```

- Ask before adding a server adapter; switch to a server template instead when a feature needs per-request behavior (auth, mutations, search API).

## Markup and styles

- Insert `{' '}` between inline elements on separate lines when a space is required; line breaks do not emit whitespace.

```astro
<a href={postPath(post)}>{post.data.title}</a>{' '}
<time datetime={post.data.date.toISOString()}>{formatDate(post.data.date)}</time>
```

- Keep CSS scoped to each file's `<style>` so rules never leak across pages. Style rendered Markdown with `:global()` scoped under a container selector (`article :global(h2)`).

```astro
<style>
  article :global(h2) {
    margin-block-start: 48px;
  }
</style>
```

- Pass only repository-owned content to `set:html`; Astro does not escape it.

## SEO and RSS

- Pass `title` and `description` to `BaseLayout` on every page.
- Generate `og:image` with `getImage()` (`astro:assets`) and build an absolute `https://` URL; raw asset URLs expose full-size files with camera metadata. Add `ogImage?: URL | undefined` to `BaseLayout` and render `{ogImage && <meta property="og:image" content={ogImage} />}` in `<head>`.

```ts
let ogImage: URL | undefined;
if (post.data.cover !== undefined) {
  const { src } = await getImage({
    src: post.data.cover,
    width: 1200,
    format: 'jpg',
    // One file is enough here.
    layout: 'none',
  });
  ogImage = new URL(src, site.url);
}
```

- Keep RSS items limited to title and description; embedding `post.rendered.html` drops resolved image URLs.

## Verification

Run `pnpm check` and `pnpm build`, then inspect processed images and bundled scripts with `pnpm preview`.
